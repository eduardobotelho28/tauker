import type { Topic } from "@/config/topics";
import {
  INTEREST_TOPIC_CHANCE,
  MAX_REJECTIONS,
  MAX_USER_TURNS,
  MIN_HOURS_BETWEEN_SESSIONS,
} from "@/config/limits";
import type { PracticeSession, PracticeSessionStatus } from "@/lib/db/schema";
import { addDays, getNextLocalMidnight } from "@/lib/time/local-date";
import type { Difficulty } from "./difficulty";

const HOUR_MS = 60 * 60 * 1000;

// --- Topic -------------------------------------------------------------------

type PickTopicInput = {
  topics: readonly Topic[];
  level: Difficulty;
  /** Ids of the user's recent topics, to avoid repeats. */
  excludeIds: readonly string[];
  /** The user's saved interests; empty for anonymous visitors or no choice yet. */
  interestIds?: readonly string[];
  /** Returns a number in [0, 1), like Math.random. */
  random: () => number;
};

function pickOne<T>(items: readonly T[], random: () => number): T | undefined {
  return items[Math.floor(random() * items.length)];
}

/**
 * The server, never the model, picks the topic. Without interests, any topic of the level.
 * With interests, INTEREST_TOPIC_CHANCE of a topic from them, otherwise a generic topic
 * (one tied to no interest); if the chosen pool is empty, the other one is used.
 */
export function pickTopic({
  topics,
  level,
  excludeIds,
  interestIds = [],
  random,
}: PickTopicInput): Topic {
  const forLevel = topics.filter((topic) => topic.levels.includes(level));
  const fresh = forLevel.filter((topic) => !excludeIds.includes(topic.id));
  // Every topic of the level was used recently: repeating beats having nothing to talk about.
  const candidates = fresh.length > 0 ? fresh : forLevel;

  let pool = candidates;
  if (interestIds.length > 0) {
    const liked = candidates.filter(
      (topic) => topic.interest && interestIds.includes(topic.interest),
    );
    const generic = candidates.filter((topic) => !topic.interest);
    const [first, second] = random() < INTEREST_TOPIC_CHANCE ? [liked, generic] : [generic, liked];
    pool = first.length > 0 ? first : second.length > 0 ? second : candidates;
  }

  const topic = pickOne(pool, random);
  if (!topic) throw new Error(`No topics available for level "${level}"`);
  return topic;
}

// --- Starting a session ------------------------------------------------------

type StartCheck =
  | { allowed: true }
  | { allowed: false; reason: "already_today" }
  | { allowed: false; reason: "too_soon"; retryAt: Date };

type CanStartInput = {
  /** The requester's session for the current local day, if any (any status). */
  todaySession: Pick<PracticeSession, "id"> | null;
  /** Start of the requester's most recent session, from any day. */
  lastSessionStartedAt: Date | null;
  now: Date;
};

export function canStartSession({
  todaySession,
  lastSessionStartedAt,
  now,
}: CanStartInput): StartCheck {
  if (todaySession) return { allowed: false, reason: "already_today" };
  if (!lastSessionStartedAt) return { allowed: true };

  // Changing the timezone could make "today" arrive early; the minimum gap closes that loophole.
  const retryAt = new Date(lastSessionStartedAt.getTime() + MIN_HOURS_BETWEEN_SESSIONS * HOUR_MS);
  if (now < retryAt) return { allowed: false, reason: "too_soon", retryAt };
  return { allowed: true };
}

// --- Status --------------------------------------------------------------------

type SessionState = Pick<PracticeSession, "status" | "localDate" | "userTurns" | "rejectedCount">;

/** An active session from a previous local day expires without a grade. */
export function resolveStatus(
  session: Pick<SessionState, "status" | "localDate">,
  today: string,
): PracticeSessionStatus {
  if (session.status === "active" && session.localDate < today) return "expired";
  return session.status;
}

type SendCheck =
  { allowed: true } | { allowed: false; reason: "expired" | "not_active" | "no_turns_left" };

export function canSendMessage(session: SessionState, today: string): SendCheck {
  const status = resolveStatus(session, today);
  if (status === "expired") return { allowed: false, reason: "expired" };
  if (status !== "active") return { allowed: false, reason: "not_active" };
  if (session.userTurns >= MAX_USER_TURNS) return { allowed: false, reason: "no_turns_left" };
  return { allowed: true };
}

// --- Transitions -----------------------------------------------------------------

type AfterUserMessage = {
  userTurns: number;
  /** The AI closes the conversation on this turn and the session goes to evaluation. */
  isFinalTurn: boolean;
  status: Extract<PracticeSessionStatus, "active" | "evaluating">;
};

export function afterUserMessage(session: Pick<SessionState, "userTurns">): AfterUserMessage {
  const userTurns = session.userTurns + 1;
  const isFinalTurn = userTurns >= MAX_USER_TURNS;
  return { userTurns, isFinalTurn, status: isFinalTurn ? "evaluating" : "active" };
}

type AfterRejection = {
  rejectedCount: number;
  status: Extract<PracticeSessionStatus, "active" | "terminated">;
};

/** Rejected messages don't use a turn; too many end the session without a grade. */
export function afterRejection(session: Pick<SessionState, "rejectedCount">): AfterRejection {
  const rejectedCount = session.rejectedCount + 1;
  return { rejectedCount, status: rejectedCount >= MAX_REJECTIONS ? "terminated" : "active" };
}

// --- Availability ----------------------------------------------------------------

type NextAvailableInput = CanStartInput & { timezone: string };

/** When the requester can start the next session; null means right now. */
export function getNextAvailableAt({ timezone, ...input }: NextAvailableInput): Date | null {
  const check = canStartSession(input);
  if (check.allowed) return null;
  if (check.reason === "too_soon") return check.retryAt;

  const midnight = getNextLocalMidnight(input.now, timezone);
  const gapEnd = input.lastSessionStartedAt
    ? new Date(input.lastSessionStartedAt.getTime() + MIN_HOURS_BETWEEN_SESSIONS * HOUR_MS)
    : midnight;
  return midnight > gapEnd ? midnight : gapEnd;
}

// --- Ownership -------------------------------------------------------------------

type Owner = { kind: "user"; userId: string } | { kind: "anon"; anonId: string };

/** Only the identity that created the session may see or change it (never by IP). */
export function isSessionOwner(
  session: Pick<PracticeSession, "userId" | "anonId">,
  requester: Owner,
): boolean {
  return requester.kind === "user"
    ? session.userId === requester.userId
    : session.anonId === requester.anonId;
}

// --- Streak ------------------------------------------------------------------

/** A day counts toward the streak once its conversation reached the end (graded or not yet). */
export const STREAK_STATUSES = [
  "evaluating",
  "completed",
  "evaluation_failed",
] as const satisfies readonly PracticeSessionStatus[];

/**
 * Consecutive days with a finished conversation, ending today or yesterday (today's session
 * may still be ahead, so the streak isn't lost until the day passes).
 * `practicedDates` are distinct `YYYY-MM-DD` dates, newest first.
 */
export function computeStreak(practicedDates: readonly string[], today: string): number {
  const [latest] = practicedDates;
  if (latest !== today && latest !== addDays(today, -1)) return 0;
  let streak = 0;
  let expected = latest;
  for (const date of practicedDates) {
    if (date !== expected) break;
    streak += 1;
    expected = addDays(expected, -1);
  }
  return streak;
}
