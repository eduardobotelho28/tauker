import type { ModerationReason } from "@/lib/db/schema";
import type { CheckResult } from "./deterministic";
import type { LanguageVerdict } from "./language";
import type { GuardFlags } from "./llm-guard";

export type GuardDecision =
  { action: "accept"; offTopic?: true } | { action: "reject"; reason: ModerationReason };

type DecideInput = {
  deterministic: CheckResult;
  language: LanguageVerdict;
  /** null when the LLM guard was skipped or failed (fail-open). */
  flags: GuardFlags | null;
};

/** Combines every check. Order matters: the most serious reason is the one recorded. */
export function decide({ deterministic, language, flags }: DecideInput): GuardDecision {
  if (!deterministic.ok) return { action: "reject", reason: deterministic.reason };
  if (language === "not_english") return { action: "reject", reason: "wrong_language" };
  if (!flags) return { action: "accept" };
  if (flags.isInjectionAttempt) return { action: "reject", reason: "injection" };
  if (flags.isAbusive) return { action: "reject", reason: "abusive" };
  if (flags.isGibberish) return { action: "reject", reason: "gibberish" };
  // Local detection is authoritative when it said "english"; the LLM only decides short text.
  if (flags.isNotEnglish && language === "unknown") {
    return { action: "reject", reason: "wrong_language" };
  }
  if (flags.isOffTopic) return { action: "accept", offTopic: true };
  return { action: "accept" };
}
