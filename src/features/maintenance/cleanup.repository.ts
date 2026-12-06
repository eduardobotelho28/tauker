import "server-only";
import { and, isNull, lt } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { practiceSessions, rateLimits } from "@/lib/db/schema";

/** Deletes anonymous sessions created before `cutoff`; messages and the rest cascade. */
export async function deleteAnonSessionsBefore(cutoff: Date): Promise<number> {
  const rows = await getDb()
    .delete(practiceSessions)
    .where(and(isNull(practiceSessions.userId), lt(practiceSessions.createdAt, cutoff)))
    .returning({ id: practiceSessions.id });
  return rows.length;
}

export async function deleteRateLimitWindowsBefore(cutoff: Date): Promise<number> {
  const rows = await getDb()
    .delete(rateLimits)
    .where(lt(rateLimits.windowStart, cutoff))
    .returning({ key: rateLimits.key });
  return rows.length;
}
