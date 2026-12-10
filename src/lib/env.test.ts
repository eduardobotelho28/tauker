import { describe, expect, it } from "vitest";
import { isDailyLimitDisabled, parseEnv, shouldSkipEnvValidation } from "@/lib/env";

const validEnv = {
  DATABASE_URL: "postgres://tauker:tauker@localhost:5432/tauker",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  AI_PROVIDER: "mock",
  AI_CHAT_MODEL: "chat-model",
  AI_GUARD_MODEL: "guard-model",
  AI_JUDGE_MODEL: "judge-model",
  AI_DAILY_CALL_BUDGET: "500",
  IP_HASH_SALT: "s".repeat(16),
  CRON_SECRET: "c".repeat(16),
};

describe("parseEnv", () => {
  it("parses a valid env and coerces numbers", () => {
    const env = parseEnv(validEnv);
    expect(env.AI_DAILY_CALL_BUDGET).toBe(500);
    expect(env.AI_PROVIDER).toBe("mock");
  });

  it("lists every missing variable in a readable error", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL[\s\S]*CRON_SECRET/);
  });

  it("rejects an unknown provider", () => {
    expect(() => parseEnv({ ...validEnv, AI_PROVIDER: "openai" })).toThrow(/AI_PROVIDER/);
  });

  it("requires the Google key only when the provider is google", () => {
    expect(() => parseEnv({ ...validEnv, AI_PROVIDER: "google" })).toThrow(
      /GOOGLE_GENERATIVE_AI_API_KEY/,
    );
    const env = parseEnv({
      ...validEnv,
      AI_PROVIDER: "google",
      GOOGLE_GENERATIVE_AI_API_KEY: "key",
    });
    expect(env.GOOGLE_GENERATIVE_AI_API_KEY).toBe("key");
  });

  it("treats an empty Google key as unset", () => {
    expect(
      parseEnv({ ...validEnv, GOOGLE_GENERATIVE_AI_API_KEY: "" }).GOOGLE_GENERATIVE_AI_API_KEY,
    ).toBeUndefined();
    expect(() =>
      parseEnv({ ...validEnv, AI_PROVIDER: "google", GOOGLE_GENERATIVE_AI_API_KEY: "" }),
    ).toThrow(/GOOGLE_GENERATIVE_AI_API_KEY/);
  });

  it("rejects a short auth secret", () => {
    expect(() => parseEnv({ ...validEnv, BETTER_AUTH_SECRET: "short" })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });
});

describe("shouldSkipEnvValidation", () => {
  it("only skips when explicitly set to 1", () => {
    expect(shouldSkipEnvValidation({ SKIP_ENV_VALIDATION: "1" })).toBe(true);
    expect(shouldSkipEnvValidation({ SKIP_ENV_VALIDATION: "true" })).toBe(false);
    expect(shouldSkipEnvValidation({})).toBe(false);
  });
});

describe("isDailyLimitDisabled", () => {
  it("is off unless the flag is 1", () => {
    expect(isDailyLimitDisabled({ NODE_ENV: "development" })).toBe(false);
    expect(isDailyLimitDisabled({ NODE_ENV: "development", DEV_UNLIMITED_SESSIONS: "0" })).toBe(
      false,
    );
    expect(isDailyLimitDisabled({ NODE_ENV: "development", DEV_UNLIMITED_SESSIONS: "1" })).toBe(
      true,
    );
  });

  it("is always off in production", () => {
    expect(isDailyLimitDisabled({ NODE_ENV: "production", DEV_UNLIMITED_SESSIONS: "1" })).toBe(
      false,
    );
  });

  it("rejects values other than 0 or 1 at boot", () => {
    expect(() => parseEnv({ ...validEnv, DEV_UNLIMITED_SESSIONS: "true" })).toThrow(
      /DEV_UNLIMITED_SESSIONS/,
    );
  });
});
