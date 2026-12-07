import "server-only";
import { log } from "@/lib/log";
import { generateText, Output, type LanguageModel, type ModelMessage } from "ai";
import type { z } from "zod";
import { AI_BUDGET_WINDOW_SECONDS, AI_CALL_POLICY } from "@/config/limits";
import { getEnv } from "@/lib/env";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import { rateLimitKeys } from "@/lib/rate-limit/rate-limit.rules";
import { getFallbackModel, getModel, getProviderOptions, type ModelRole } from "./client";

export type AiFailureReason = "budget" | "timeout" | "provider" | "invalid_output";

/** Any AI failure the domain can react to (fallback reply, retry, 503). */
export class AiUnavailableError extends Error {
  constructor(
    readonly reason: AiFailureReason,
    options?: { cause?: unknown },
  ) {
    super(`AI unavailable: ${reason}`, options);
    this.name = "AiUnavailableError";
  }
}

type CallOptions = {
  role: ModelRole;
  system: string;
  /** User content always goes here, never concatenated into `system`. */
  messages: ModelMessage[];
  maxOutputTokens: number;
  temperature: number;
  timeoutMs?: number;
};

async function consumeBudget(): Promise<void> {
  const now = new Date();
  const result = await consumeRateLimit({
    key: rateLimitKeys.aiBudget(now),
    limit: getEnv().AI_DAILY_CALL_BUDGET,
    windowSeconds: AI_BUDGET_WINDOW_SECONDS,
    now,
  });
  if (!result.allowed) {
    log.error("ai_budget_exhausted", { limit: getEnv().AI_DAILY_CALL_BUDGET });
    throw new AiUnavailableError("budget");
  }
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
}

function isInvalidOutput(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "AI_NoObjectGeneratedError" || error.name === "AI_NoOutputGeneratedError")
  );
}

function classify(error: unknown): AiUnavailableError {
  if (error instanceof AiUnavailableError) return error;
  if (isTimeout(error)) return new AiUnavailableError("timeout", { cause: error });
  if (isInvalidOutput(error)) return new AiUnavailableError("invalid_output", { cause: error });
  return new AiUnavailableError("provider", { cause: error });
}

/** Logs the reason and the provider's message (never the prompt) and returns the domain error. */
function toAiError(error: unknown, role: ModelRole): AiUnavailableError {
  const aiError = classify(error);
  const cause = aiError.cause instanceof Error ? aiError.cause.message : "";
  // The provider's error text (never the prompt) helps tell 503s from bad requests.
  log.warn("ai_call_failed", { role, reason: aiError.reason, cause: cause.slice(0, 300) });
  return aiError;
}

function callSettings(
  model: LanguageModel,
  { role, system, messages, maxOutputTokens, temperature, timeoutMs }: CallOptions,
) {
  return {
    model,
    providerOptions: getProviderOptions(role),
    system,
    messages,
    maxOutputTokens,
    temperature,
    // Retries are done by withFallback, with a fresh timeout per attempt.
    maxRetries: 0,
    timeout: timeoutMs ?? AI_CALL_POLICY[role].timeoutMs,
  };
}

/**
 * Runs `call` up to the role's number of attempts while the provider is overloaded or
 * times out; the last attempt uses the fallback model when there is one.
 * Invalid output and a spent budget are not retried here.
 */
async function withFallback<T>(
  role: ModelRole,
  call: (model: LanguageModel) => Promise<T>,
): Promise<T> {
  const { attempts } = AI_CALL_POLICY[role];
  const fallback = getFallbackModel(role);
  for (let attempt = 1; ; attempt++) {
    await consumeBudget();
    const isLast = attempt >= attempts;
    try {
      return await call(isLast && fallback ? fallback : getModel(role));
    } catch (error) {
      const aiError = toAiError(error, role);
      if (isLast || aiError.reason === "invalid_output") throw aiError;
    }
  }
}

/** Plain text reply (conversation). */
export async function generateReply(options: CallOptions): Promise<string> {
  return withFallback(options.role, async (model) => {
    const result = await generateText(callSettings(model, options));
    // A reply cut by the token limit reads as broken English: never show it.
    if (result.finishReason === "length") {
      throw new AiUnavailableError("invalid_output", {
        cause: new Error("Reply truncated by maxOutputTokens"),
      });
    }
    return result.text;
  });
}

/** Structured output validated against `schema` (guard, judge). */
export async function generateStructured<Schema extends z.ZodType>(
  schema: Schema,
  options: CallOptions,
): Promise<z.infer<Schema>> {
  return withFallback(options.role, async (model) => {
    const result = await generateText({
      ...callSettings(model, options),
      output: Output.object({ schema }),
    });
    // Re-parse so the return type comes from the Zod schema itself (the SDK types it loosely).
    return schema.parse(result.output);
  });
}
