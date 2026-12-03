import {
  MAX_REPEATED_CHAR_RUN,
  MAX_URLS_PER_MESSAGE,
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
} from "@/config/limits";
import type { ModerationReason } from "@/lib/db/schema";

export type CheckResult = { ok: true } | { ok: false; reason: ModerationReason };

const REPEATED_CHAR = new RegExp(`(.)\\1{${MAX_REPEATED_CHAR_RUN - 1},}`, "u");
const HAS_LETTER = /\p{L}/u;
const URL = /\bhttps?:\/\/|\bwww\./gi;

/** Cheap checks that run before any AI call. */
export function checkDeterministic(content: string): CheckResult {
  const text = content.trim();
  if (text.length < MESSAGE_MIN_LENGTH) return { ok: false, reason: "too_short" };
  if (text.length > MESSAGE_MAX_LENGTH) return { ok: false, reason: "too_long" };
  if (REPEATED_CHAR.test(text)) return { ok: false, reason: "repetition" };
  if (!HAS_LETTER.test(text)) return { ok: false, reason: "gibberish" };
  if ((text.match(URL)?.length ?? 0) > MAX_URLS_PER_MESSAGE) return { ok: false, reason: "spam" };
  return { ok: true };
}
