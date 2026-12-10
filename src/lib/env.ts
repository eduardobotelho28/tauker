import "server-only";
import { z } from "zod";

export const envSchema = z
  .object({
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    AI_PROVIDER: z.enum(["google", "mock"]),
    // Empty values (as in .env.example) count as unset.
    GOOGLE_GENERATIVE_AI_API_KEY: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().optional(),
    ),
    AI_CHAT_MODEL: z.string().min(1),
    AI_GUARD_MODEL: z.string().min(1),
    AI_JUDGE_MODEL: z.string().min(1),
    // Tried once when the role's model is overloaded (503) or times out. Empty disables it.
    AI_FALLBACK_MODEL: z.preprocess(
      (value) => (value === undefined ? "gemini-3.5-flash-lite" : value === "" ? undefined : value),
      z.string().optional(),
    ),
    AI_DAILY_CALL_BUDGET: z.coerce.number().int().positive(),
    IP_HASH_SALT: z.string().min(16),
    CRON_SECRET: z.string().min(16),
    // Local debugging only: "1" lifts the one-session-per-day rule (ignored in production).
    DEV_UNLIMITED_SESSIONS: z.enum(["0", "1"]).optional(),
  })
  .refine((env) => env.AI_PROVIDER !== "google" || env.GOOGLE_GENERATIVE_AI_API_KEY, {
    message: "Required when AI_PROVIDER=google",
    path: ["GOOGLE_GENERATIVE_AI_API_KEY"],
  });

export type Env = z.infer<typeof envSchema>;

type EnvSource = Record<string, string | undefined>;

export function parseEnv(source: EnvSource): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const issues = result.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables:\n${issues}\nSee .env.example.`);
}

/**
 * Whether the one-session-per-day rule is off. Never in production, whatever the env says, so
 * a stray value on Vercel can't open the free tier to unlimited sessions.
 */
export function isDailyLimitDisabled(source: EnvSource): boolean {
  return source.DEV_UNLIMITED_SESSIONS === "1" && source.NODE_ENV !== "production";
}

export function shouldSkipEnvValidation(source: EnvSource): boolean {
  return source.SKIP_ENV_VALIDATION === "1";
}

let cachedEnv: Env | undefined;

// Lazy so `next build` (with SKIP_ENV_VALIDATION=1) never needs real values;
// the boot check in `src/instrumentation.ts` makes a misconfigured server fail at startup.
export function getEnv(): Env {
  cachedEnv ??= parseEnv(process.env);
  return cachedEnv;
}
