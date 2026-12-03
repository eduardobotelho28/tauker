import { detect } from "tinyld";
import { LANGUAGE_DETECTION_MIN_LENGTH } from "@/config/limits";

export type LanguageVerdict = "english" | "not_english" | "unknown";

/** Local, free language check. Short or ambiguous text returns "unknown" and is left to the LLM guard. */
export function detectLanguage(content: string): LanguageVerdict {
  const text = content.trim();
  if (text.length < LANGUAGE_DETECTION_MIN_LENGTH) return "unknown";
  const language = detect(text);
  if (!language) return "unknown";
  return language === "en" ? "english" : "not_english";
}
