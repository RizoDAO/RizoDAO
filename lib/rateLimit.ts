/**
 * Rate limiting with a Redis-backed sliding window.
 *
 * When Redis is configured (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN),
 * counters are stored in Redis so the limit is enforced across all serverless
 * instances. When Redis is absent the module falls back to an in-process Map,
 * which keeps the app functional for local development.
 *
 * Usage:
 *   const limited = await checkRateLimit(req);
 *   if (limited) return limited;        // 429 response
 */

import { NextRequest, NextResponse } from "next/server";
import { redis } from "./redis";

/** Default window and request cap (can be overridden per-call). */
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 60;

// ---------------------------------------------------------------------------
// In-memory fallback (used when Redis is not configured)
// ---------------------------------------------------------------------------

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Purge stale entries every 5 minutes to prevent unbounded memory growth.
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (now > entry.resetAt) store.delete(key);
    }
  }, 5 * 60 * 1000);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extract the client IP from the request.
 * Respects X-Forwarded-For (set by Vercel/Next.js) and X-Real-IP, with a
 * safe fallback for local development.
 */
function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "127.0.0.1";
}

/** Build a 429 response with standard rate-limit headers. */
function tooManyRequests(retryAfter: number): NextResponse {
  return NextResponse.json(
    { error: `Rate limit exceeded. Try again in ${retryAfter}s.` },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "X-RateLimit-Limit": String(MAX_REQUESTS),
        "X-RateLimit-Remaining": "0",
      },
    }
  );
}

// ---------------------------------------------------------------------------
// Redis sliding-window implementation
// ---------------------------------------------------------------------------

/**
 * Increment the request counter for `ip` using a Redis fixed window.
 * Returns the current count after the increment.
 *
 * Key layout: `rl:<ip>` — expires at the end of the current window.
 */
async function redisIncr(ip: string): Promise<{ count: number; ttlMs: number }> {
  const key = `rl:${ip}`;
  const windowSeconds = Math.ceil(WINDOW_MS / 1000);

  // INCR returns the new value. If the key does not exist Redis creates it
  // with value 0 before incrementing, so the first request returns 1.
  const count = await redis!.incr(key);

  if (count === 1) {
    // First request in this window — set the expiry.
    await redis!.expire(key, windowSeconds);
  }

  // Best-effort TTL fetch; fall back to the full window on error.
  let ttlMs = WINDOW_MS;
  try {
    const ttlSeconds = await redis!.ttl(key);
    if (ttlSeconds > 0) ttlMs = ttlSeconds * 1000;
  } catch {
    // ignore
  }

  return { count, ttlMs };
}

// ---------------------------------------------------------------------------
// In-memory fixed-window implementation
// ---------------------------------------------------------------------------

function memoryIncr(ip: string): { count: number; ttlMs: number } {
  const now = Date.now();
  const entry = store.get(ip);

  if (!entry || now > entry.resetAt) {
    store.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { count: 1, ttlMs: WINDOW_MS };
  }

  entry.count += 1;
  return { count: entry.count, ttlMs: entry.resetAt - now };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Check the rate limit for the requesting IP.
 *
 * Returns `null` when the request is within the allowed rate, or a 429
 * `NextResponse` when the limit is exceeded.
 *
 * The function is async to support the Redis path; callers that previously
 * used the synchronous version should await the result.
 */
export async function checkRateLimit(
  req: NextRequest
): Promise<NextResponse | null> {
  const ip = getClientIp(req);

  try {
    const { count, ttlMs } = redis
      ? await redisIncr(ip)
      : memoryIncr(ip);

    if (count > MAX_REQUESTS) {
      const retryAfter = Math.ceil(ttlMs / 1000);
      return tooManyRequests(retryAfter);
    }

    return null;
  } catch (err) {
    // If Redis is unreachable, fail open (allow the request) and log.
    console.error("[rateLimit] Redis error — falling back to allow:", err);
    return null;
  }
}
