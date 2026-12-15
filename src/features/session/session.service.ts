import "server-only";
import { isDailyLimitDisabled } from "@/lib/env";
import { log } from "@/lib/log";
import { randomUUID } from "node:crypto";
import {
  MAX_REJECTIONS,
  MODERATION_EXCERPT_LENGTH,
  CHAT_MAX_OUTPUT_TOKENS,
  CHAT_TEMPERATURE,
  MAX_USER_TURNS,
  RATE_LIMITS,
  RECENT_TOPICS_EXCLUDED,
} from "@/config/limits";
import { TOPICS } from "@/config/topics";
import { findEvaluationBySessionId } from "@/features/evaluation/evaluation.repository";
import { listUserInterestIds } from "@/features/interests/interests.repository";
import { toEvaluationDto } from "@/features/evaluation/evaluation.dto";
import { AiUnavailableError, generateReply } from "@/lib/ai/generate";
import { checkUserInput } from "@/lib/ai/guard";
import {
  buildFallbackOpening,
  buildFallbackReply,
  validateAssistantReply,
} from "@/lib/ai/guard/output";
import { buildChatSystemPrompt, PROMPT_VERSION } from "@/lib/ai/prompts/chat";
import { buildChatMessages } from "@/lib/ai/prompts/messages";
import type {
  Message,
  ModerationReason,
  PracticeSession,
  PracticeSessionStatus,
} from "@/lib/db/schema";
import { requesterKey, type Requester } from "@/lib/identity/requester";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import { rateLimitKeys, type RateLimitResult } from "@/lib/rate-limit/rate-limit.rules";
import { getLocalDate } from "@/lib/time/local-date";
import type { Difficulty } from "./difficulty";
import * as repo from "./session.repository";
import {
  afterRejection,
  afterUserMessage,
  canSendMessage,
  canStartSession,
  computeStreak,
  getNextAvailableAt,
  isSessionOwner,
  pickTopic,
  resolveStatus,
  STREAK_STATUSES,
} from "./session.rules";
import type {
  MessageDto,
  SendMessageResponse,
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
    topic: { id: topic.id, title: topic.title, label: topic.labelPt },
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

type GenerateInput = {
  level: Difficulty;
  topicTitle: string;
  /** User turn being answered (1 for the opening, since the student speaks next). */
  turn: number;
  history: Pick<Message, "role" | "content">[];
  fallback: string;
};

/** A truncated or malformed reply is replaced by the fallback; other failures still throw. */
async function generateReplyOrNull(options: Parameters<typeof generateReply>[0]) {
  try {
    return await generateReply(options);
  } catch (error) {
    if (error instanceof AiUnavailableError && error.reason === "invalid_output") return null;
    throw error;
  }
}

/** Conversation reply with a fresh canary and output validation. Throws AiUnavailableError. */
async function generateAssistantText({
  level,
  topicTitle,
  turn,
  history,
  fallback,
}: GenerateInput): Promise<string> {
  const canary = randomUUID();
  const text = await generateReplyOrNull({
    role: "chat",
    system: buildChatSystemPrompt({
      level,
      topic: topicTitle,
      turn,
      maxTurns: MAX_USER_TURNS,
      canary,
    }),
    messages: buildChatMessages({ session: { level, topic: topicTitle }, history }),
    maxOutputTokens: CHAT_MAX_OUTPUT_TOKENS,
    temperature: CHAT_TEMPERATURE,
  });
  if (text === null) return fallback;
  const check = validateAssistantReply({ text, canary });
  if (!check.ok) {
    log.warn("assistant_reply_rejected", { reason: check.reason });
    return fallback;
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
  if (!rateLimit.allowed) {
    log.warn("rate_limited", { bucket: "session_start" });
    return { ok: false, error: "rate_limited", rateLimit };
  }

  const owner = ownerOf(requester);
  const timezone = await resolveTimezone(requester, level, browserTimezone);
  const localDate = getLocalDate(now, timezone);
  const [todaySession, lastSessionStartedAt] = await Promise.all([
    repo.findSessionOnDate(owner, localDate),
    repo.findLastSessionStart(owner),
  ]);
  const availability = { todaySession, lastSessionStartedAt, now };
  if (!isDailyLimitDisabled(process.env) && !canStartSession(availability).allowed) {
    const nextAvailableAt = getNextAvailableAt({ ...availability, timezone }) ?? now;
    return { ok: false, error: "already_started", nextAvailableAt };
  }

  const [excludeIds, interestIds] =
    requester.kind === "user"
      ? await Promise.all([
          repo.findRecentTopicIds(requester.userId, RECENT_TOPICS_EXCLUDED),
          listUserInterestIds(requester.userId),
        ])
      : [[], []];
  const topic = pickTopic({ topics: TOPICS, level, excludeIds, interestIds, random });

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
    opening = await generateAssistantText({
      level,
      topicTitle: topic.title,
      turn: 1,
      history: [],
      fallback: buildFallbackOpening(topic.title),
    });
  } catch (error) {
    if (!(error instanceof AiUnavailableError)) throw error;
    // Without an opening the session is useless: remove it so the day is not burned.
    await repo.deleteSession(session.id);
    log.warn("session_opening_failed", { reason: error.reason });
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
  if (!latest) {
    return {
      state: "none",
      nextAvailableAt: null,
      ...(requester.kind === "user" && { streak: 0 }),
    };
  }

  const today = getLocalDate(now, latest.timezone);
  const status = resolveStatus(latest, today);
  if (status !== latest.status) await repo.updateSession(latest.id, { status });
  const streak =
    requester.kind === "user" ? { streak: await getStreak(requester.userId, today) } : {};

  const isToday = latest.localDate === today;
  const nextAvailableAt = isDailyLimitDisabled(process.env)
    ? null
    : getNextAvailableAt({
        todaySession: isToday ? latest : null,
        lastSessionStartedAt: latest.createdAt,
        now,
        timezone: latest.timezone,
      });
  const next = nextAvailableAt?.toISOString() ?? null;

  if (!isToday && status !== "expired") return { state: "none", nextAvailableAt: next, ...streak };

  const [messages, evaluation] = await Promise.all([
    repo.listMessages(latest.id),
    status === "completed" ? findEvaluationBySessionId(latest.id) : null,
  ]);
  return {
    state: status,
    session: toSessionDto(latest, status),
    messages: messages.map(toMessageDto),
    ...(evaluation ? { evaluation: toEvaluationDto(evaluation) } : {}),
    nextAvailableAt: next,
    ...streak,
  };
}

async function getStreak(userId: string, today: string): Promise<number> {
  const dates = await repo.listSessionDates(userId, STREAK_STATUSES);
  return computeStreak(dates, today);
}

// --- Send a message ----------------------------------------------------------------

type SendInput = {
  requester: Requester;
  sessionId: string;
  content: string;
  now: Date;
};

export type SendResult =
  | { ok: true; data: SendMessageResponse }
  | { ok: false; error: "not_found" }
  | { ok: false; error: "rate_limited"; rateLimit: RateLimitResult }
  | { ok: false; error: "not_active" }
  | {
      ok: false;
      error: "rejected";
      reason: ModerationReason;
      rejectionsLeft: number;
      status: PracticeSessionStatus;
    }
  | { ok: false; error: "ai_unavailable" };

async function rejectMessage(
  session: PracticeSession,
  content: string,
  reason: ModerationReason,
): Promise<SendResult> {
  const next = afterRejection(session);
  const updated = await repo.updateActiveSession(session.id, session, {
    rejectedCount: next.rejectedCount,
    status: next.status,
  });
  if (!updated) return { ok: false, error: "not_active" };
  log.warn("message_rejected", { sessionId: session.id, reason, status: next.status });
  await repo.insertModerationEvent({
    sessionId: session.id,
    reason,
    contentExcerpt: content.slice(0, MODERATION_EXCERPT_LENGTH),
  });
  return {
    ok: false,
    error: "rejected",
    reason,
    rejectionsLeft: Math.max(0, MAX_REJECTIONS - next.rejectedCount),
    status: next.status,
  };
}

export async function sendMessage({
  requester,
  sessionId,
  content: rawContent,
  now,
}: SendInput): Promise<SendResult> {
  const session = await repo.findSessionById(sessionId);
  // Someone else's session looks exactly like a missing one.
  if (!session || !isSessionOwner(session, requester)) return { ok: false, error: "not_found" };

  const rateLimit = await consumeRateLimit({
    key: rateLimitKeys.message(requesterKey(requester)),
    ...RATE_LIMITS.message,
    now,
  });
  if (!rateLimit.allowed) {
    log.warn("rate_limited", { bucket: "message" });
    return { ok: false, error: "rate_limited", rateLimit };
  }

  const today = getLocalDate(now, session.timezone);
  const check = canSendMessage(session, today);
  if (!check.allowed) {
    if (check.reason === "expired") await repo.updateSession(session.id, { status: "expired" });
    return { ok: false, error: "not_active" };
  }

  const content = rawContent.trim();
  const topic = topicById(session.topicId);
  const decision = await checkUserInput({ content, topic: topic.title });
  if (decision.action === "reject") return rejectMessage(session, content, decision.reason);

  const next = afterUserMessage(session);
  const history = await repo.listMessages(session.id);
  // Generate before saving anything: if the AI is down, the turn is not consumed.
  let reply: string;
  try {
    reply = await generateAssistantText({
      level: session.level,
      topicTitle: topic.title,
      turn: next.userTurns,
      history: [...history, { role: "user", content }],
      fallback: buildFallbackReply({ topic: topic.title, isFinalTurn: next.isFinalTurn }),
    });
  } catch (error) {
    if (!(error instanceof AiUnavailableError)) throw error;
    log.warn("reply_failed", { sessionId: session.id, reason: error.reason });
    return { ok: false, error: "ai_unavailable" };
  }

  const updated = await repo.updateActiveSession(session.id, session, {
    userTurns: next.userTurns,
    status: next.status,
  });
  if (!updated) return { ok: false, error: "not_active" };

  const userMessage = await repo.insertMessage({
    sessionId: session.id,
    role: "user",
    content,
    turn: next.userTurns,
  });
  const assistantMessage = await repo.insertMessage({
    sessionId: session.id,
    role: "assistant",
    content: reply,
    turn: next.userTurns,
  });
  return {
    ok: true,
    data: {
      userMessage: toMessageDto(userMessage),
      assistantMessage: toMessageDto(assistantMessage),
      turnsLeft: MAX_USER_TURNS - next.userTurns,
      status: next.status,
    },
  };
}
