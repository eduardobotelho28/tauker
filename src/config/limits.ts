// Product limits. Every rule number lives here; code imports these instead of literals.

// Daily session
export const MAX_USER_TURNS = 5;
export const MAX_REJECTIONS = 3;
// A new session also needs this gap since the last one, so changing timezone can't buy extra sessions.
export const MIN_HOURS_BETWEEN_SESSIONS = 20;

// User messages
export const MESSAGE_MIN_LENGTH = 2;
export const MESSAGE_MAX_LENGTH = 500;

// HTTP: JSON bodies are tiny (a message is at most 500 chars); anything bigger is refused unread.
export const MAX_JSON_BODY_BYTES = 16 * 1024;

// Topics
export const RECENT_TOPICS_EXCLUDED = 10;
/** With saved interests, chance that the topic comes from them (the rest: generic topics). */
export const INTEREST_TOPIC_CHANCE = 0.6;

// History and retention
export const HISTORY_SIZE = 10;
export const ANON_RETENTION_HOURS = 48;

// Moderation
export const MODERATION_EXCERPT_LENGTH = 120;

// Auth
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_NAME_LENGTH = 80;

// Rate limits (fixed windows). AI budget's daily cap comes from AI_DAILY_CALL_BUDGET.
export const RATE_LIMITS = {
  /** Messages per requester (user or anonymous cookie). */
  message: { limit: 10, windowSeconds: 60 },
  /** Session starts per hashed IP. */
  sessionStart: { limit: 5, windowSeconds: 60 * 60 },
  /** Evaluation attempts per session. */
  evaluation: { limit: 5, windowSeconds: 60 * 60 },
} as const;
export const AI_BUDGET_WINDOW_SECONDS = 60 * 60 * 24;

// AI calls
// Free-tier Gemini sometimes hangs or answers 503: several short attempts beat one long
// wait. The last attempt uses AI_FALLBACK_MODEL when it differs from the role's model.
// The guard is fail-open, so it gets a single quick try. Each attempt counts in the budget.
export const AI_CALL_POLICY = {
  chat: { attempts: 3, timeoutMs: 10_000 },
  guard: { attempts: 1, timeoutMs: 6_000 },
  judge: { attempts: 2, timeoutMs: 30_000 },
} as const;

// Input guard (deterministic checks)
/** Same character this many times in a row is treated as keyboard mashing. */
export const MAX_REPEATED_CHAR_RUN = 6;
export const MAX_URLS_PER_MESSAGE = 1;
/** Below this length, local language detection is unreliable; the LLM guard decides. */
export const LANGUAGE_DETECTION_MIN_LENGTH = 20;

// Output guard
/** Assistant replies longer than this are discarded (prompt asks for 2-4 sentences). */
export const ASSISTANT_REPLY_MAX_LENGTH = 1200;

// Conversation model
export const CHAT_MAX_OUTPUT_TOKENS = 400;
export const CHAT_TEMPERATURE = 0.7;

// Judge
/** Room for the judge's thinking budget plus 5 scores and pt-BR feedback with up to 6 corrections. */
export const JUDGE_MAX_OUTPUT_TOKENS = 4000;
export const JUDGE_TEMPERATURE = 0.2;
/** One retry when the judge's output is invalid or the call fails. */
export const JUDGE_MAX_ATTEMPTS = 2;
