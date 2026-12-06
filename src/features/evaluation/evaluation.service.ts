import "server-only";
import { log } from "@/lib/log";
import {
  JUDGE_MAX_ATTEMPTS,
  JUDGE_MAX_OUTPUT_TOKENS,
  JUDGE_TEMPERATURE,
  RATE_LIMITS,
} from "@/config/limits";
import { TOPICS } from "@/config/topics";
import * as sessionRepo from "@/features/session/session.repository";
import { isSessionOwner } from "@/features/session/session.rules";
import { modelIdFor } from "@/lib/ai/client";
import { AiUnavailableError, generateStructured } from "@/lib/ai/generate";
import {
  buildJudgeSystemPrompt,
  buildJudgeTranscript,
  JUDGE_PROMPT_VERSION,
  judgeOutputSchema,
  type JudgeOutput,
} from "@/lib/ai/prompts/judge";
import type { Message, PracticeSession } from "@/lib/db/schema";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import { rateLimitKeys, type RateLimitResult } from "@/lib/rate-limit/rate-limit.rules";
import type { Requester } from "@/lib/identity/requester";
import * as repo from "./evaluation.repository";
import { computeOverall, filterCorrections } from "./evaluation.rules";
import { toEvaluationDto } from "./evaluation.dto";
import type { EvaluationDto } from "./evaluation.schemas";

export type EvaluateResult =
  | { ok: true; data: EvaluationDto }
  | { ok: false; error: "not_found" }
  | { ok: false; error: "rate_limited"; rateLimit: RateLimitResult }
  | { ok: false; error: "not_ready" }
  | { ok: false; error: "evaluation_failed" };

function topicTitle(topicId: string): string {
  return TOPICS.find((topic) => topic.id === topicId)?.title ?? topicId;
}

/** Calls the judge, retrying once on invalid output or failure. Null when every attempt failed. */
async function runJudge(
  session: PracticeSession,
  messages: Message[],
): Promise<JudgeOutput | null> {
  const options = {
    role: "judge" as const,
    system: buildJudgeSystemPrompt(session.level),
    messages: [
      {
        role: "user" as const,
        content: buildJudgeTranscript({ topic: topicTitle(session.topicId), messages }),
      },
    ],
    maxOutputTokens: JUDGE_MAX_OUTPUT_TOKENS,
    temperature: JUDGE_TEMPERATURE,
  };

  for (let attempt = 1; attempt <= JUDGE_MAX_ATTEMPTS; attempt++) {
    try {
      return await generateStructured(judgeOutputSchema, options);
    } catch (error) {
      if (!(error instanceof AiUnavailableError)) throw error;
      log.warn("judge_attempt_failed", { sessionId: session.id, attempt, reason: error.reason });
      // Overload and timeouts were already retried inside generateStructured; no budget
      // left means a retry cannot succeed. Only a malformed answer is worth another call.
      if (error.reason !== "invalid_output") return null;
    }
  }
  return null;
}

/**
 * Evaluates a finished session. Idempotent: a completed session returns its stored
 * evaluation, and `evaluation_failed` can be retried.
 */
export async function evaluateSession({
  requester,
  sessionId,
  now,
}: {
  requester: Requester;
  sessionId: string;
  now: Date;
}): Promise<EvaluateResult> {
  const session = await sessionRepo.findSessionById(sessionId);
  if (!session || !isSessionOwner(session, requester)) return { ok: false, error: "not_found" };

  if (session.status === "completed") {
    const existing = await repo.findEvaluationBySessionId(session.id);
    if (existing) return { ok: true, data: toEvaluationDto(existing) };
  }

  if (session.status !== "evaluating" && session.status !== "evaluation_failed") {
    return { ok: false, error: "not_ready" };
  }

  const rateLimit = await consumeRateLimit({
    key: rateLimitKeys.evaluation(session.id),
    ...RATE_LIMITS.evaluation,
    now,
  });
  if (!rateLimit.allowed) {
    log.warn("rate_limited", { bucket: "evaluation", sessionId: session.id });
    return { ok: false, error: "rate_limited", rateLimit };
  }

  const messages = await sessionRepo.listMessages(session.id);
  const output = await runJudge(session, messages);
  if (!output) {
    await sessionRepo.updateSession(session.id, { status: "evaluation_failed" });
    return { ok: false, error: "evaluation_failed" };
  }

  const studentMessages = messages.filter((m) => m.role === "user").map((m) => m.content);
  const evaluation = await repo.insertEvaluation({
    sessionId: session.id,
    ...output.scores,
    overall: computeOverall(output.scores),
    feedback: {
      corrections: filterCorrections(output.corrections, studentMessages),
      strengths: output.strengths,
      improvements: output.improvements,
      summary: output.summary,
    },
    judgeModel: modelIdFor("judge"),
    promptVersion: JUDGE_PROMPT_VERSION,
  });
  await sessionRepo.updateSession(session.id, { status: "completed", completedAt: now });
  return { ok: true, data: toEvaluationDto(evaluation) };
}
