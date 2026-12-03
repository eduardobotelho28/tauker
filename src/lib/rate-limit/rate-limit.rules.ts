export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
};

/** Fixed window aligned to the epoch: every caller agrees on the same window boundaries. */
export function getWindow(now: Date, windowSeconds: number): { windowStart: Date; resetAt: Date } {
  const windowMs = windowSeconds * 1000;
  const start = Math.floor(now.getTime() / windowMs) * windowMs;
  return { windowStart: new Date(start), resetAt: new Date(start + windowMs) };
}

/** `count` already includes the current request. */
export function decideRateLimit(count: number, limit: number, resetAt: Date): RateLimitResult {
  return { allowed: count <= limit, remaining: Math.max(0, limit - count), resetAt };
}

export function retryAfterSeconds(resetAt: Date, now: Date): number {
  return Math.max(1, Math.ceil((resetAt.getTime() - now.getTime()) / 1000));
}

// Keys are namespaced by purpose so the same identity can have independent limits.
export const rateLimitKeys = {
  message: (requesterKey: string) => `message:${requesterKey}`,
  sessionStart: (ipHash: string) => `session-start:${ipHash}`,
  evaluation: (sessionId: string) => `evaluation:${sessionId}`,
  /** One global bucket per UTC day. */
  aiBudget: (now: Date) => `ai:global:${now.toISOString().slice(0, 10)}`,
};
