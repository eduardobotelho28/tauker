import { AI_BUDGET_WINDOW_SECONDS, ANON_RETENTION_HOURS, RATE_LIMITS } from "@/config/limits";

const HOUR_MS = 60 * 60 * 1000;

/** Anonymous sessions created before this instant are deleted. */
export function getAnonSessionCutoff(now: Date, retentionHours = ANON_RETENTION_HOURS): Date {
  return new Date(now.getTime() - retentionHours * HOUR_MS);
}

export function isAnonSessionExpired(
  session: { userId: string | null; createdAt: Date },
  now: Date,
): boolean {
  return session.userId === null && session.createdAt < getAnonSessionCutoff(now);
}

// The longest window any rate limit uses: a window that started before now minus this
// is over for every key.
const LONGEST_WINDOW_SECONDS = Math.max(
  AI_BUDGET_WINDOW_SECONDS,
  ...Object.values(RATE_LIMITS).map((rule) => rule.windowSeconds),
);

/** Rate limit windows that started before this instant are over and can be deleted. */
export function getRateLimitCutoff(now: Date): Date {
  return new Date(now.getTime() - LONGEST_WINDOW_SECONDS * 1000);
}
