import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import type { ApiResponse } from "@/types/api";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4MB
const MAX_TEXT_PREVIEW_CHARS = 1_000;

const ALLOWED_MIME_TO_EXTENSIONS: Record<string, readonly string[]> = {
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "text/plain": [".txt"],
};

export interface UploadResponse {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  extractedPreview?: string;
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

function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? "document";
  const cleaned = base
    .replace(/\0/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, ".");
  return cleaned.slice(0, 120) || "document";
}

function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf(".");
  if (lastDot === -1) return "";
  return fileName.slice(lastDot).toLowerCase();
}

export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<UploadResponse>>> {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(ip, 15, 60_000);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: "Too many upload requests. Please wait a moment.",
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

  // Reject oversized payloads BEFORE parsing multipart/form-data
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: "File exceeds the 4MB maximum upload limit.",
        },
        { status: 413 }
      );
    }
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return NextResponse.json(
      { success: false, error: "Please attach a non-empty file." },
      { status: 400 }
    );
  }

  // Strict size check BEFORE reading file bytes into memory
  if (fileEntry.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      {
        success: false,
        error: "File exceeds the 4MB maximum upload limit.",
      },
      { status: 413 }
    );
  }

  // Strict MIME + extension allowlist check BEFORE reading file bytes into memory
  const sanitizedName = sanitizeFileName(fileEntry.name);
  const ext = getFileExtension(sanitizedName);
  const allowedExtensions = ALLOWED_MIME_TO_EXTENSIONS[fileEntry.type];

  if (!allowedExtensions || !allowedExtensions.includes(ext)) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Unsupported file type. Allowed formats: PDF, PNG, JPG/JPEG, and TXT.",
      },
      { status: 415 }
    );
  }

  let extractedPreview: string | undefined;
  if (fileEntry.type === "text/plain") {
    try {
      const textContent = await fileEntry.text();
      extractedPreview = textContent.slice(0, MAX_TEXT_PREVIEW_CHARS).trim();
    } catch {
      return NextResponse.json(
        { success: false, error: "Unable to read text file contents." },
        { status: 400 }
      );
    }
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        fileName: sanitizedName,
        mimeType: fileEntry.type,
        sizeBytes: fileEntry.size,
        ...(extractedPreview ? { extractedPreview } : {}),
      },
    },
    {
      status: 200,
      headers: {
        "X-RateLimit-Remaining": String(rateLimit.remaining),
      },
    }
  );
}
