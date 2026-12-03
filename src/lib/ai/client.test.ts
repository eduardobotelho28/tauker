import { afterEach, describe, expect, it, vi } from "vitest";
import { getEnv, parseEnv } from "@/lib/env";
import { getFallbackModel, getProviderOptions, modelIdFor } from "./client";

vi.mock("@/lib/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/env")>();
  return { ...actual, getEnv: vi.fn() };
});

function useEnv(provider: "google" | "mock", fallback?: string) {
  vi.mocked(getEnv).mockReturnValue(
    parseEnv({
      DATABASE_URL: "postgres://u:p@localhost:5432/db",
      BETTER_AUTH_SECRET: "x".repeat(32),
      BETTER_AUTH_URL: "http://localhost:3000",
      AI_PROVIDER: provider,
      GOOGLE_GENERATIVE_AI_API_KEY: "key",
      AI_CHAT_MODEL: "chat-model",
      AI_GUARD_MODEL: "guard-model",
      AI_JUDGE_MODEL: "judge-model",
      AI_FALLBACK_MODEL: fallback,
      AI_DAILY_CALL_BUDGET: "100",
      IP_HASH_SALT: "s".repeat(16),
      CRON_SECRET: "c".repeat(16),
    }),
  );
}

afterEach(() => vi.clearAllMocks());

describe("getProviderOptions", () => {
  it("uses minimal Gemini thinking for chat and guard, and low for the judge", () => {
    useEnv("google");
    expect(getProviderOptions("chat")).toEqual({
      google: { thinkingConfig: { thinkingLevel: "minimal" } },
    });
    expect(getProviderOptions("guard")).toEqual({
      google: { thinkingConfig: { thinkingLevel: "minimal" } },
    });
    expect(getProviderOptions("judge")).toEqual({
      google: { thinkingConfig: { thinkingLevel: "low" } },
    });
  });

  it("has no options for the mock provider", () => {
    useEnv("mock");
    expect(getProviderOptions("chat")).toBeUndefined();
  });
});

describe("modelIdFor", () => {
  it("returns the configured model per role", () => {
    useEnv("google");
    expect(modelIdFor("judge")).toBe("judge-model");
    useEnv("mock");
    expect(modelIdFor("judge")).toBe("mock-judge");
  });
});

describe("getFallbackModel", () => {
  it("defaults to gemini-3.5-flash-lite with the google provider", () => {
    useEnv("google");
    expect(getFallbackModel("chat")).not.toBeNull();
  });

  it("is null under mock, when disabled, or when it is the role's own model", () => {
    useEnv("mock");
    expect(getFallbackModel("chat")).toBeNull();
    useEnv("google", "");
    expect(getFallbackModel("chat")).toBeNull();
    useEnv("google", "judge-model");
    expect(getFallbackModel("judge")).toBeNull();
  });
});
