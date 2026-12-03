// Shared by server and client: the API's `error.code` values. User-facing pt-BR text is
// mapped from these on the client; `error.message` is a developer hint in English.
export const ERROR_CODES = [
  "RATE_LIMITED",
  "SESSION_NOT_FOUND",
  "SESSION_ALREADY_TODAY",
  "SESSION_NOT_ACTIVE",
  "MESSAGE_REJECTED",
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "AI_UNAVAILABLE",
  "EVALUATION_FAILED",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
