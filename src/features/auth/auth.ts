import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { getEnv } from "@/lib/env";
import { hashIp } from "@/lib/identity/ip-hash";
import { authOptions } from "./auth.options";
import { incrementRateLimit } from "./auth.repository";
import { decideRateLimit, hashRateLimitKey } from "./auth.rules";

export function createAuth() {
  const env = getEnv();
  const salt = env.IP_HASH_SALT;

  return betterAuth({
    ...authOptions,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    // Better Auth stores raw IPs by default; the project rule is to store only salted hashes.
    databaseHooks: {
      session: {
        create: {
          before: async (session) => ({
            data: {
              ...session,
              ipAddress: session.ipAddress ? hashIp(session.ipAddress, salt) : session.ipAddress,
            },
          }),
        },
      },
    },
    rateLimit: {
      ...authOptions.rateLimit,
      customStorage: {
        consume: async (key, rule) => {
          const now = Date.now();
          const row = await incrementRateLimit(
            hashRateLimitKey(key, salt),
            rule.window * 1000,
            now,
          );
          return decideRateLimit(row, rule, now);
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

let cachedAuth: Auth | undefined;

// Lazy for the same reason as getEnv(): `next build` imports route modules without real env.
export function getAuth(): Auth {
  cachedAuth ??= createAuth();
  return cachedAuth;
}
