import "server-only";
import { generateText, Output, type LanguageModel, type ModelMessage } from "ai";
import type { z } from "zod";
import { AI_BUDGET_WINDOW_SECONDS, AI_MAX_RETRIES, AI_TIMEOUT_MS } from "@/config/limits";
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
  if (!result.allowed) throw new AiUnavailableError("budget");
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
  console.warn(`AI call failed (${role}): ${aiError.reason}`, cause.slice(0, 300));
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
    maxRetries: AI_MAX_RETRIES,
    timeout: timeoutMs ?? AI_TIMEOUT_MS,
  };
}

/**
 * Runs `call` with the role's model; if the provider is overloaded or times out, tries the
 * fallback model once (free-tier Gemini models return 503 "high demand" intermittently).
 */
async function withFallback<T>(
  role: ModelRole,
  call: (model: LanguageModel) => Promise<T>,
): Promise<T> {
  await consumeBudget();
  try {
    return await call(getModel(role));
  } catch (error) {
    const aiError = toAiError(error, role);
    const fallback = getFallbackModel(role);
    if (!fallback || aiError.reason === "invalid_output") throw aiError;
    await consumeBudget();
    try {
      return await call(fallback);
    } catch (fallbackError) {
      throw toAiError(fallbackError, role);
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
