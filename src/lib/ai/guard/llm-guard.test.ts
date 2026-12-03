import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetMockResponses, setMockResponse } from "@/lib/ai/client";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import { runLlmGuard, type GuardFlags } from "./llm-guard";

vi.mock("@/lib/env", () => ({
  getEnv: () => ({ AI_PROVIDER: "mock", AI_DAILY_CALL_BUDGET: 100 }),
}));
vi.mock("@/lib/rate-limit/rate-limit", () => ({ consumeRateLimit: vi.fn() }));

const clean: GuardFlags = {
  isGibberish: false,
  isNotEnglish: false,
  isOffTopic: false,
  isInjectionAttempt: false,
  isAbusive: false,
};
const input = { topic: "Your family", content: "I have two brothers." };

beforeEach(() => {
  vi.mocked(consumeRateLimit).mockResolvedValue({
    allowed: true,
    remaining: 1,
    resetAt: new Date(),
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  resetMockResponses();
  vi.restoreAllMocks();
});

describe("runLlmGuard", () => {
  it("returns all flags false for a clean message (default mock)", async () => {
    await expect(runLlmGuard(input)).resolves.toEqual(clean);
  });

  it.each(Object.keys(clean))("returns %s when the model flags it", async (flag) => {
    const flags = { ...clean, [flag]: true };
    setMockResponse("guard", JSON.stringify(flags));
    await expect(runLlmGuard(input)).resolves.toEqual(flags);
  });

  it("fails open with a warning on invalid output", async () => {
    setMockResponse("guard", "not json");
    await expect(runLlmGuard(input)).resolves.toBeNull();
    expect(console.warn).toHaveBeenCalledWith("LLM guard failed, failing open", expect.anything());
  });

  it("fails open when the budget is spent", async () => {
    vi.mocked(consumeRateLimit).mockResolvedValue({
      allowed: false,
      remaining: 0,
      resetAt: new Date(),
    });
    await expect(runLlmGuard(input)).resolves.toBeNull();
    expect(console.warn).toHaveBeenCalledWith("LLM guard failed, failing open", expect.anything());
  });
});
