import "server-only";
import { randomUUID } from "node:crypto";
import {
  CHAT_MAX_OUTPUT_TOKENS,
  CHAT_TEMPERATURE,
  MAX_USER_TURNS,
  RATE_LIMITS,
  RECENT_TOPICS_EXCLUDED,
} from "@/config/limits";
import { TOPICS } from "@/config/topics";
import { AiUnavailableError, generateReply } from "@/lib/ai/generate";
import { buildFallbackOpening, validateAssistantReply } from "@/lib/ai/guard/output";
import { buildChatSystemPrompt, PROMPT_VERSION } from "@/lib/ai/prompts/chat";
import { buildChatMessages } from "@/lib/ai/prompts/messages";
import type { Message, PracticeSession } from "@/lib/db/schema";
import type { Requester } from "@/lib/identity/requester";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import { rateLimitKeys, type RateLimitResult } from "@/lib/rate-limit/rate-limit.rules";
import { getLocalDate } from "@/lib/time/local-date";
import type { Difficulty } from "./difficulty";
import * as repo from "./session.repository";
import { canStartSession, getNextAvailableAt, pickTopic, resolveStatus } from "./session.rules";
import type {
  MessageDto,
  SessionDto,
  StartSessionResponse,
  TodayResponse,
} from "./session.schemas";

function ownerOf(requester: Requester): repo.SessionOwner {
  return requester.kind === "user"
    ? { kind: "user", userId: requester.userId }
    : { kind: "anon", anonId: requester.anonId, ipHash: requester.ipHash };
}

function topicById(topicId: string) {
  const topic = TOPICS.find((candidate) => candidate.id === topicId);
  if (!topic) throw new Error(`Unknown topic "${topicId}"`);
  return topic;
}

export function toSessionDto(session: PracticeSession, status = session.status): SessionDto {
  const topic = topicById(session.topicId);
  return {
    id: session.id,
    level: session.level,
    topic: { id: topic.id, label: topic.labelPt },
    status,
    userTurns: session.userTurns,
    maxTurns: MAX_USER_TURNS,
    rejectedCount: session.rejectedCount,
    localDate: session.localDate,
    createdAt: session.createdAt.toISOString(),
  };
}

export function toMessageDto(message: Message): MessageDto {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    turn: message.turn,
    createdAt: message.createdAt.toISOString(),
  };
}

// --- Start -----------------------------------------------------------------------

type StartInput = {
  requester: Requester;
  level: Difficulty;
  /** Browser timezone; a logged-in user's saved timezone wins. */
  timezone: string;
  now: Date;
  random: () => number;
};

export type StartResult =
  | { ok: true; data: StartSessionResponse }
  | { ok: false; error: "rate_limited"; rateLimit: RateLimitResult }
  | { ok: false; error: "already_started"; nextAvailableAt: Date }
  | { ok: false; error: "ai_unavailable" };

async function resolveTimezone(requester: Requester, level: Difficulty, browserTimezone: string) {
  if (requester.kind === "anon") return browserTimezone;
  const saved = await repo.findUserTimezone(requester.userId);
  await repo.updateUserPreferences(requester.userId, {
    preferredLevel: level,
    ...(saved ? {} : { timezone: browserTimezone }),
  });
  return saved ?? browserTimezone;
}

async function generateOpening(level: Difficulty, topicTitle: string): Promise<string> {
  const canary = randomUUID();
  const text = await generateReply({
    role: "chat",
    system: buildChatSystemPrompt({
      level,
      topic: topicTitle,
      turn: 1,
      maxTurns: MAX_USER_TURNS,
      canary,
    }),
    messages: buildChatMessages({ session: { level, topic: topicTitle }, history: [] }),
    maxOutputTokens: CHAT_MAX_OUTPUT_TOKENS,
    temperature: CHAT_TEMPERATURE,
  });
  const check = validateAssistantReply({ text, canary });
  if (!check.ok) {
    console.warn("Opening reply rejected, using fallback", check.reason);
    return buildFallbackOpening(topicTitle);
  }
  return text.trim();
}

export async function startSession({
  requester,
  level,
  timezone: browserTimezone,
  now,
  random,
}: StartInput): Promise<StartResult> {
  const rateLimit = await consumeRateLimit({
    key: rateLimitKeys.sessionStart(requester.ipHash),
    ...RATE_LIMITS.sessionStart,
    now,
  });
  if (!rateLimit.allowed) return { ok: false, error: "rate_limited", rateLimit };

  const owner = ownerOf(requester);
  const timezone = await resolveTimezone(requester, level, browserTimezone);
  const localDate = getLocalDate(now, timezone);
  const [todaySession, lastSessionStartedAt] = await Promise.all([
    repo.findSessionOnDate(owner, localDate),
    repo.findLastSessionStart(owner),
  ]);
  const availability = { todaySession, lastSessionStartedAt, now };
  if (!canStartSession(availability).allowed) {
    const nextAvailableAt = getNextAvailableAt({ ...availability, timezone }) ?? now;
    return { ok: false, error: "already_started", nextAvailableAt };
  }

  const excludeIds =
    requester.kind === "user"
      ? await repo.findRecentTopicIds(requester.userId, RECENT_TOPICS_EXCLUDED)
      : [];
  const topic = pickTopic({ topics: TOPICS, level, excludeIds, random });

  const session = await repo.insertSession({
    userId: requester.kind === "user" ? requester.userId : null,
    anonId: requester.kind === "anon" ? requester.anonId : null,
    ipHash: requester.ipHash,
    level,
    topicId: topic.id,
    localDate,
    timezone,
    promptVersion: PROMPT_VERSION,
  });

  let opening: string;
  try {
    opening = await generateOpening(level, topic.title);
  } catch (error) {
    if (!(error instanceof AiUnavailableError)) throw error;
    // Without an opening the session is useless: remove it so the day is not burned.
    await repo.deleteSession(session.id);
    console.warn("Could not open session", error.reason);
    return { ok: false, error: "ai_unavailable" };
  }

  const message = await repo.insertMessage({
    sessionId: session.id,
    role: "assistant",
    content: opening,
    turn: 0,
  });
  return { ok: true, data: { session: toSessionDto(session), messages: [toMessageDto(message)] } };
}

// --- Today -----------------------------------------------------------------------

/** The requester's session for today (or the latest one, if it just expired). */
export async function getTodayState({
  requester,
  now,
}: {
  requester: Requester;
  now: Date;
}): Promise<TodayResponse> {
  const latest = await repo.findLatestOwnSession(ownerOf(requester));
  if (!latest) return { state: "none", nextAvailableAt: null };

  const today = getLocalDate(now, latest.timezone);
  const status = resolveStatus(latest, today);
  if (status !== latest.status) await repo.updateSession(latest.id, { status });

  const isToday = latest.localDate === today;
  const nextAvailableAt = getNextAvailableAt({
    todaySession: isToday ? latest : null,
    lastSessionStartedAt: latest.createdAt,
    now,
    timezone: latest.timezone,
  });
  const next = nextAvailableAt?.toISOString() ?? null;

  if (!isToday && status !== "expired") return { state: "none", nextAvailableAt: next };

  const messages = await repo.listMessages(latest.id);
  return {
    state: status,
    session: toSessionDto(latest, status),
    messages: messages.map(toMessageDto),
    nextAvailableAt: next,
  };
}
