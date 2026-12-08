import "server-only";
import { and, desc, eq, inArray, isNotNull, or, type SQL } from "drizzle-orm";
import type { Difficulty } from "@/features/session/difficulty";
import { getDb } from "@/lib/db/client";
import {
  messages,
  moderationEvents,
  practiceSessions,
  user,
  type NewMessage,
  type NewModerationEvent,
  type NewPracticeSession,
  type PracticeSession,
  type PracticeSessionStatus,
} from "@/lib/db/schema";

/**
 * Who owns sessions. Anonymous visitors are matched by cookie OR IP hash, so clearing the
 * cookie does not unlock another session.
 */
export type SessionOwner =
  { kind: "user"; userId: string } | { kind: "anon"; anonId: string; ipHash: string };

function ownerFilter(owner: SessionOwner): SQL | undefined {
  if (owner.kind === "user") return eq(practiceSessions.userId, owner.userId);
  return or(eq(practiceSessions.anonId, owner.anonId), eq(practiceSessions.ipHash, owner.ipHash));
}

/** Sessions that strictly belong to this identity (no IP match): what the requester may see. */
function strictOwnerFilter(owner: SessionOwner): SQL {
  return owner.kind === "user"
    ? eq(practiceSessions.userId, owner.userId)
    : eq(practiceSessions.anonId, owner.anonId);
}

export async function findSessionOnDate(owner: SessionOwner, localDate: string) {
  const [row] = await getDb()
    .select({ id: practiceSessions.id })
    .from(practiceSessions)
    .where(and(ownerFilter(owner), eq(practiceSessions.localDate, localDate)))
    .limit(1);
  return row ?? null;
}

export async function findLastSessionStart(owner: SessionOwner): Promise<Date | null> {
  const [row] = await getDb()
    .select({ createdAt: practiceSessions.createdAt })
    .from(practiceSessions)
    .where(ownerFilter(owner))
    .orderBy(desc(practiceSessions.createdAt))
    .limit(1);
  return row?.createdAt ?? null;
}

export async function findLatestOwnSession(owner: SessionOwner): Promise<PracticeSession | null> {
  const [row] = await getDb()
    .select()
    .from(practiceSessions)
    .where(strictOwnerFilter(owner))
    .orderBy(desc(practiceSessions.createdAt))
    .limit(1);
  return row ?? null;
}

export async function findSessionById(id: string): Promise<PracticeSession | null> {
  const [row] = await getDb()
    .select()
    .from(practiceSessions)
    .where(eq(practiceSessions.id, id))
    .limit(1);
  return row ?? null;
}

/**
 * Updates the session only if it is still active with the expected counter, so two
 * concurrent messages cannot both take the same turn. Returns false when it lost the race.
 */
export async function updateActiveSession(
  id: string,
  expected: { userTurns: number; rejectedCount: number },
  patch: SessionPatch,
): Promise<boolean> {
  const rows = await getDb()
    .update(practiceSessions)
    .set(patch)
    .where(
      and(
        eq(practiceSessions.id, id),
        eq(practiceSessions.status, "active"),
        eq(practiceSessions.userTurns, expected.userTurns),
        eq(practiceSessions.rejectedCount, expected.rejectedCount),
      ),
    )
    .returning({ id: practiceSessions.id });
  return rows.length > 0;
}

export async function findRecentTopicIds(userId: string, limit: number): Promise<string[]> {
  const rows = await getDb()
    .select({ topicId: practiceSessions.topicId })
    .from(practiceSessions)
    .where(eq(practiceSessions.userId, userId))
    .orderBy(desc(practiceSessions.createdAt))
    .limit(limit);
  return rows.map((row) => row.topicId);
}

export async function insertSession(values: NewPracticeSession): Promise<PracticeSession> {
  const [row] = await getDb().insert(practiceSessions).values(values).returning();
  if (!row) throw new Error("Session insert returned no row");
  return row;
}

export async function deleteSession(id: string): Promise<void> {
  await getDb().delete(practiceSessions).where(eq(practiceSessions.id, id));
}

type SessionPatch = Partial<
  Pick<PracticeSession, "status" | "userTurns" | "rejectedCount" | "completedAt">
>;

export async function updateSession(id: string, patch: SessionPatch): Promise<void> {
  await getDb().update(practiceSessions).set(patch).where(eq(practiceSessions.id, id));
}

export async function insertMessage(values: NewMessage) {
  const [row] = await getDb().insert(messages).values(values).returning();
  if (!row) throw new Error("Message insert returned no row");
  return row;
}

export async function listMessages(sessionId: string) {
  return getDb()
    .select()
    .from(messages)
    .where(eq(messages.sessionId, sessionId))
    .orderBy(messages.createdAt);
}

export async function insertModerationEvent(values: NewModerationEvent): Promise<void> {
  await getDb().insert(moderationEvents).values(values);
}

export async function findUserTimezone(userId: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ timezone: user.timezone })
    .from(user)
    .where(and(eq(user.id, userId), isNotNull(user.timezone)))
    .limit(1);
  return row?.timezone ?? null;
}

export async function updateUserPreferences(
  userId: string,
  values: { preferredLevel: Difficulty; timezone?: string },
): Promise<void> {
  await getDb().update(user).set(values).where(eq(user.id, userId));
}

/** Distinct local dates of the user's sessions in the given statuses, newest first. */
export async function listSessionDates(
  userId: string,
  statuses: readonly PracticeSessionStatus[],
): Promise<string[]> {
  const rows = await getDb()
    .selectDistinct({ localDate: practiceSessions.localDate })
    .from(practiceSessions)
    .where(
      and(eq(practiceSessions.userId, userId), inArray(practiceSessions.status, [...statuses])),
    )
    .orderBy(desc(practiceSessions.localDate));
  return rows.map((row) => row.localDate);
}
