import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { getEnv } from "@/lib/env";
import { DEFAULT_DIFFICULTY, DIFFICULTIES } from "@/features/session/difficulty";
import { MIN_PASSWORD_LENGTH } from "@/config/limits";

export function createAuth() {
  const env = getEnv();

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      // MVP has no email provider: no verification and no password reset.
      requireEmailVerification: false,
      autoSignIn: true,
    },
    user: {
      additionalFields: {
        timezone: { type: "string", required: false },
        preferredLevel: {
          type: [...DIFFICULTIES],
          required: false,
          defaultValue: DEFAULT_DIFFICULTY,
        },
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
    },
    // Must stay last: lets server actions/handlers set auth cookies through next/headers.
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let cachedAuth: Auth | undefined;

// Lazy for the same reason as getEnv(): `next build` imports route modules without real env.
export function getAuth(): Auth {
  cachedAuth ??= createAuth();
  return cachedAuth;
}
