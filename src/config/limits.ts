// Product limits. Every rule number lives here; code imports these instead of literals.

// Daily session
export const MAX_USER_TURNS = 5;
export const MAX_REJECTIONS = 3;
// A new session also needs this gap since the last one, so changing timezone can't buy extra sessions.
export const MIN_HOURS_BETWEEN_SESSIONS = 20;

// User messages
export const MESSAGE_MIN_LENGTH = 2;
export const MESSAGE_MAX_LENGTH = 500;

// Topics
export const RECENT_TOPICS_EXCLUDED = 10;

// History and retention
export const HISTORY_SIZE = 10;
export const ANON_RETENTION_HOURS = 48;

// Moderation
export const MODERATION_EXCERPT_LENGTH = 120;

// Auth
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_NAME_LENGTH = 80;
