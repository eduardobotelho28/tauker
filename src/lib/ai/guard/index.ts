import "server-only";
import { decide, type GuardDecision } from "./decide";
import { checkDeterministic } from "./deterministic";
import { detectLanguage } from "./language";
import { runLlmGuard } from "./llm-guard";

export type { GuardDecision } from "./decide";

/** Full input pipeline: deterministic → language → LLM guard, stopping at the first reject. */
export async function checkUserInput({
  content,
  topic,
}: {
  content: string;
  topic: string;
}): Promise<GuardDecision> {
  const deterministic = checkDeterministic(content);
  if (!deterministic.ok) return decide({ deterministic, language: "unknown", flags: null });

  const language = detectLanguage(content);
  if (language === "not_english") return decide({ deterministic, language, flags: null });

  const flags = await runLlmGuard({ content, topic });
  return decide({ deterministic, language, flags });
}
