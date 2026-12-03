import "server-only";
import { z } from "zod";
import { buildGuardSystemPrompt, buildGuardUserPrompt } from "@/lib/ai/prompts/guard";
import { generateStructured } from "@/lib/ai/generate";

export const guardFlagsSchema = z.object({
  isGibberish: z.boolean(),
  isNotEnglish: z.boolean(),
  isOffTopic: z.boolean(),
  isInjectionAttempt: z.boolean(),
  isAbusive: z.boolean(),
});

export type GuardFlags = z.infer<typeof guardFlagsSchema>;

const GUARD_MAX_OUTPUT_TOKENS = 100;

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
    console.warn("LLM guard failed, failing open", error instanceof Error ? error.message : error);
    return null;
  }
}
