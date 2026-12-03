// Why a student message was rejected. Shared by the database enum, the API and the UI.
export const MODERATION_REASONS = [
  "too_short",
  "too_long",
  "repetition",
  "spam",
  "wrong_language",
  "gibberish",
  "injection",
  "abusive",
] as const;
