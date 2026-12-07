import "server-only";
import { log } from "@/lib/log";
import { z } from "zod";
import { buildGuardSystemPrompt, buildGuardUserPrompt } from "@/lib/ai/prompts/guard";
import { AiUnavailableError, generateStructured } from "@/lib/ai/generate";

export const guardFlagsSchema = z.object({
  isGibberish: z.boolean(),
  isNotEnglish: z.boolean(),
  isOffTopic: z.boolean(),
  isInjectionAttempt: z.boolean(),
  isAbusive: z.boolean(),
});

export type GuardFlags = z.infer<typeof guardFlagsSchema>;

const GUARD_MAX_OUTPUT_TOKENS = 200;

/**
 * Classifies a student message with the cheap model. Returns null when the guard is
 * unavailable: the pipeline fails open so a provider hiccup does not block the student.
 */
export async function runLlmGuard(input: {
  topic: string;
  content: string;
}): Promise<GuardFlags | null> {
  try {
    return await generateStructured(guardFlagsSchema, {
      role: "guard",
      system: buildGuardSystemPrompt(),
      messages: [{ role: "user", content: buildGuardUserPrompt(input) }],
      maxOutputTokens: GUARD_MAX_OUTPUT_TOKENS,
      temperature: 0,
    });
  } catch (error) {
    const reason = error instanceof AiUnavailableError ? error.reason : "unknown";
    log.warn("guard_failed_open", { reason });
    return null;
  }
}
