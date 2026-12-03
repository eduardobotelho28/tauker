import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { rateLimits } from "@/lib/db/schema";
import { jsonError } from "@/lib/http/responses";
import {
  decideRateLimit,
  getWindow,
  retryAfterSeconds,
  type RateLimitResult,
} from "./rate-limit.rules";

type ConsumeInput = { key: string; limit: number; windowSeconds: number; now: Date };

/** Counts one hit for `key` in the current window, atomically, and says if it is allowed. */
export async function consumeRateLimit({
  key,
  limit,
  windowSeconds,
  now,
}: ConsumeInput): Promise<RateLimitResult> {
  const { windowStart, resetAt } = getWindow(now, windowSeconds);
  const [row] = await getDb()
    .insert(rateLimits)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });

  if (!row) throw new Error("Rate limit upsert returned no row");
  return decideRateLimit(row.count, limit, resetAt);
}

export function rateLimitResponse(result: RateLimitResult, now: Date): Response {
  return jsonError("RATE_LIMITED", 429, "Too many requests", {
    "Retry-After": String(retryAfterSeconds(result.resetAt, now)),
  });
}
