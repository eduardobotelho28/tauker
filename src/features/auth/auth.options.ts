import type { BetterAuthOptions } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/config/limits";
import { DEFAULT_DIFFICULTY, DIFFICULTIES } from "@/features/session/difficulty";

// Auth options without secrets or a DB connection. Kept free of `server-only` so the
// Better Auth CLI (`auth.cli.ts`) can load it to generate the schema.
export const authOptions = {
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    maxPasswordLength: MAX_PASSWORD_LENGTH,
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
} satisfies BetterAuthOptions;
