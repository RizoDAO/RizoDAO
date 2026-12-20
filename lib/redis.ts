/**
 * Redis client for shared state across serverless instances.
 *
 * Uses the Upstash Redis REST client when UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN are set. Falls back to null so callers can
 * degrade gracefully to the in-memory store when Redis is not configured
 * (e.g. local development without a Redis instance).
 */
import { Redis } from "@upstash/redis";

function createRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    // Redis is not configured — rate limiting falls back to in-memory.
    return null;
  }

  return new Redis({ url, token });
}

/**
 * Shared Redis client. Null when the env vars are absent, which keeps the
 * app functional in local dev without a Redis instance.
 */
export const redis = createRedisClient();
