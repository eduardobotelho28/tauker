import { hashIp } from "@/lib/identity/ip-hash";

// Better Auth builds rate limit keys as `<ip>|<path>`; replace the IP part with its hash.
export function hashRateLimitKey(key: string, salt: string): string {
  const separator = key.indexOf("|");
  if (separator === -1) return hashIp(key, salt);
  return `${hashIp(key.slice(0, separator), salt)}${key.slice(separator)}`;
}

export type RateLimitDecision = { allowed: boolean; retryAfter: number | null };

// Fixed window: `windowStart` is when the current window opened, `count` includes this request.
export function decideRateLimit(
  row: { count: number; windowStart: number },
  rule: { window: number; max: number },
  now: number,
): RateLimitDecision {
  if (row.count <= rule.max) return { allowed: true, retryAfter: null };
  const windowEnd = row.windowStart + rule.window * 1000;
  return { allowed: false, retryAfter: Math.max(1, Math.ceil((windowEnd - now) / 1000)) };
}
