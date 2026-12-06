import "server-only";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { evaluations, practiceSessions } from "@/lib/db/schema";

/** The user's most recent sessions, newest first, with the overall grade when there is one. */
export async function listUserSessions(userId: string, limit: number) {
  return getDb()
    .select({ session: practiceSessions, overall: evaluations.overall })
    .from(practiceSessions)
    .leftJoin(evaluations, eq(evaluations.sessionId, practiceSessions.id))
    .where(eq(practiceSessions.userId, userId))
    .orderBy(desc(practiceSessions.createdAt))
    .limit(limit);
}
