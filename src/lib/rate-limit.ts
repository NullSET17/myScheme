export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const requestLog = new Map<string, number[]>();

/**
 * Sliding-window in-memory IP rate limiter.
 * Automatically prunes expired timestamps and empty keys so memory never leaks.
 */
export function checkRateLimit(
  ip: string,
  limit = 15,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  // Prune expired entries across all keys to prevent unbounded memory growth
  for (const [key, timestamps] of requestLog.entries()) {
    const active = timestamps.filter((ts) => ts > windowStart);
    if (active.length === 0) {
      requestLog.delete(key);
    } else {
      requestLog.set(key, active);
    }
  }

  const existing = requestLog.get(ip) ?? [];
  if (existing.length >= limit) {
    const oldestActive = existing[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldestActive + windowMs,
    };
  }

  const updated = [...existing, now];
  requestLog.set(ip, updated);

  return {
    allowed: true,
    remaining: Math.max(0, limit - updated.length),
    resetAt: now + windowMs,
  };
}
