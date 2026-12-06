import "server-only";
import * as repo from "./cleanup.repository";
import { getAnonSessionCutoff, getRateLimitCutoff } from "./cleanup.rules";

export type CleanupResult = { anonSessions: number; rateLimitWindows: number };

/** Removes expired anonymous sessions and finished rate limit windows. Safe to run anytime. */
export async function runCleanup(now: Date): Promise<CleanupResult> {
  const anonSessions = await repo.deleteAnonSessionsBefore(getAnonSessionCutoff(now));
  const rateLimitWindows = await repo.deleteRateLimitWindowsBefore(getRateLimitCutoff(now));
  return { anonSessions, rateLimitWindows };
}
