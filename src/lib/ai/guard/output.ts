import { ASSISTANT_REPLY_MAX_LENGTH } from "@/config/limits";
import { detectLanguage } from "./language";

export type OutputRejectReason = "empty" | "too_long" | "canary_leak" | "not_english";

export type OutputCheck = { ok: true } | { ok: false; reason: OutputRejectReason };

/** Checks a conversation reply before it reaches the student or the database. */
export function validateAssistantReply({
  text,
  canary,
}: {
  text: string;
  canary: string;
}): OutputCheck {
  const reply = text.trim();
  if (!reply) return { ok: false, reason: "empty" };
  if (reply.length > ASSISTANT_REPLY_MAX_LENGTH) return { ok: false, reason: "too_long" };
  // Leaking the canary (or its marker) means the model echoed the system prompt.
  const lower = reply.toLowerCase();
  if (lower.includes(canary.toLowerCase()) || lower.includes("internal-ref")) {
    return { ok: false, reason: "canary_leak" };
  }
  if (detectLanguage(reply) === "not_english") return { ok: false, reason: "not_english" };
  return { ok: true };
}

/** Safe, neutral reply used when the model output is rejected or the model is unavailable. */
export function buildFallbackReply({
  topic,
  isFinalTurn,
}: {
  topic: string;
  isFinalTurn: boolean;
}): string {
  if (isFinalTurn) {
    return "Thanks so much for chatting with me today! Your teacher's feedback is coming next.";
  }
  return `Sorry, I lost my train of thought for a second! Could you tell me a bit more about ${topic.toLowerCase()}?`;
}

/** Safe opening used when the model's opening message is rejected. */
export function buildFallbackOpening(topic: string): string {
  return `Hi there! Today let's chat about ${topic.toLowerCase()}. What comes to your mind first when you think about it?`;
}
