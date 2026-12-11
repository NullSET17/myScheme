import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import type { ApiResponse } from "@/types/api";

const FETCH_TIMEOUT_MS = 6_000;
const MAX_RESPONSE_BYTES = 1024 * 1024; // 1MB
const MAX_CONTENT_TEXT_CHARS = 10_000;

const FetchUrlSchema = z.object({
  url: z.string().trim().min(1).max(2048),
});

export interface FetchUrlResponse {
  url: string;
  title?: string;
  contentText: string;
  fetchedAt: string;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "127.0.0.1";
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower === "0.0.0.0" ||
    lower === "[::1]" ||
    lower === "::1" ||
    lower === "[::]" ||
    lower === "::" ||
    lower === "metadata.google.internal" ||
    lower === "169.254.169.254"
  ) {
    return true;
  }
  return false;
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a >= 224) return true; // 224.0.0.0/4 (multicast) & 240.0.0.0/4 (reserved)

  return false;
}

function isBlockedIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === "::1" || lower === "::") return true;

  // IPv4-mapped IPv6 (e.g., ::ffff:127.0.0.1)
  if (lower.startsWith("::ffff:")) {
    const mapped = lower.slice(7);
    if (isIP(mapped) === 4) {
      return isBlockedIpv4(mapped);
    }
  }

  // fc00::/7 (Unique Local Address: fc00..fdff)
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true;

  // fe80::/10 (Link-local: fe80..febf)
  if (/^fe[89ab][0-9a-f]:/i.test(lower)) return true;

  return false;
}

function isBlockedIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return isBlockedIpv4(ip);
  if (version === 6) return isBlockedIpv6(ip);
  return true;
}

function extractTitle(html: string): string | undefined {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = match?.[1]?.replace(/\s+/g, " ").trim();
  return rawTitle ? rawTitle.slice(0, 200) : undefined;
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_CONTENT_TEXT_CHARS);
}

export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<FetchUrlResponse>>> {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(ip, 15, 60_000);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: "Too many requests. Please wait a moment before trying again.",
      },
      {
        status: 429,
        headers: {
          "X-RateLimit-Remaining": String(rateLimit.remaining),
          "X-RateLimit-Reset": String(rateLimit.resetAt),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Malformed JSON payload." },
      { status: 400 }
    );
  }

  const parsed = FetchUrlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid URL.",
      },
      { status: 400 }
    );
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(parsed.data.url);
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid URL format." },
      { status: 400 }
    );
  }

  if (targetUrl.protocol !== "https:") {
    return NextResponse.json(
      { success: false, error: "Only https:// URLs are permitted." },
      { status: 400 }
    );
  }

  if (targetUrl.username || targetUrl.password) {
    return NextResponse.json(
      { success: false, error: "URLs with embedded credentials are not allowed." },
      { status: 400 }
    );
  }

  if (isBlockedHostname(targetUrl.hostname)) {
    return NextResponse.json(
      { success: false, error: "Target host is not permitted." },
      { status: 400 }
    );
  }

  // Resolve DNS and block any private/loopback/link-local IPs before fetching
  try {
    const bareHost = targetUrl.hostname.replace(/^\[|\]$/g, "");
    if (isIP(bareHost) !== 0) {
      if (isBlockedIp(bareHost)) {
        return NextResponse.json(
          { success: false, error: "Target IP address is not permitted." },
          { status: 400 }
        );
      }
    } else {
      const addresses = await lookup(bareHost, { all: true });
      if (!addresses.length || addresses.some((entry) => isBlockedIp(entry.address))) {
        return NextResponse.json(
          { success: false, error: "Target host resolved to a restricted IP." },
          { status: 400 }
        );
      }
    }
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to resolve target hostname." },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(targetUrl.toString(), {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "SchemePulse-Bot/1.0 (+https://schemepulse.app)",
        Accept: "text/html, text/plain, application/xhtml+xml",
      },
    });

    if (response.status >= 300 && response.status < 400) {
      return NextResponse.json(
        {
          success: false,
          error: "Redirects are not followed for security reasons.",
        },
        { status: 400 }
      );
    }

    if (!response.ok || !response.body) {
      return NextResponse.json(
        {
          success: false,
          error: "Unable to fetch the requested scheme page.",
        },
        { status: 502 }
      );
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > MAX_RESPONSE_BYTES) {
          await reader.cancel().catch(() => {});
          break;
        }
        chunks.push(value);
      }
    }

    const merged = new Uint8Array(
      chunks.reduce((acc, c) => acc + c.byteLength, 0)
    );
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const rawHtml = new TextDecoder().decode(merged);
    const title = extractTitle(rawHtml);
    const contentText = htmlToPlainText(rawHtml);

    return NextResponse.json(
      {
        success: true,
        data: {
          url: targetUrl.toString(),
          ...(title ? { title } : {}),
          contentText,
          fetchedAt: new Date().toISOString(),
        },
      },
      {
        status: 200,
        headers: {
          "X-RateLimit-Remaining": String(rateLimit.remaining),
        },
      }
    );
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return NextResponse.json(
        {
          success: false,
          error: "URL fetch timed out after 6 seconds.",
        },
        { status: 504 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch URL.",
      },
      { status: 500 }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
