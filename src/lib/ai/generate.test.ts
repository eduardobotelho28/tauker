import { MockLanguageModelV4 } from "ai/test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import { getFallbackModel, getModel, resetMockResponses, setMockResponse } from "./client";
import { AiUnavailableError, generateReply, generateStructured } from "./generate";

vi.mock("@/lib/env", () => ({
  getEnv: () => ({
    AI_PROVIDER: "mock",
    AI_CHAT_MODEL: "chat-model",
    AI_GUARD_MODEL: "guard-model",
    AI_JUDGE_MODEL: "judge-model",
    AI_DAILY_CALL_BUDGET: 100,
  }),
}));

vi.mock("@/lib/rate-limit/rate-limit", () => ({ consumeRateLimit: vi.fn() }));

vi.mock("./client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./client")>();
  return {
    ...actual,
    getModel: vi.fn(actual.getModel),
    getFallbackModel: vi.fn(() => null),
  };
});

const actualClient = await vi.importActual<typeof import("./client")>("./client");

const options = {
  role: "chat" as const,
  system: "You are a tutor.",
  messages: [{ role: "user" as const, content: "<user_message>Hi</user_message>" }],
  maxOutputTokens: 100,
  temperature: 0.2,
};

function allowBudget(allowed: boolean) {
  vi.mocked(consumeRateLimit).mockResolvedValue({ allowed, remaining: 0, resetAt: new Date() });
}

function hangingModel() {
  return new MockLanguageModelV4({
    doGenerate: ({ abortSignal }) =>
      new Promise((_, reject) => {
        abortSignal?.addEventListener("abort", () => reject(abortSignal.reason));
      }),
  });
}

function truncatedModel() {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text: "It is nice to meet you! I love traveling to new" }],
      finishReason: { unified: "length", raw: "MAX_TOKENS" },
      usage: {
        inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 0, text: 0, reasoning: undefined },
      },
      warnings: [],
    }),
  });
}

function failingModel() {
  return new MockLanguageModelV4({
    doGenerate: async () => {
      throw new Error("provider exploded");
    },
  });
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  allowBudget(true);
  vi.mocked(getModel).mockImplementation(actualClient.getModel);
  vi.mocked(getFallbackModel).mockReturnValue(null);
});

afterEach(() => {
  resetMockResponses();
  vi.clearAllMocks();
  vi.mocked(console.warn).mockRestore();
});

describe("generateReply", () => {
  it("returns the mock provider text and consumes one budget unit", async () => {
    await expect(generateReply(options)).resolves.toBe(
      "That sounds interesting! Can you tell me a bit more about it?",
    );
    expect(consumeRateLimit).toHaveBeenCalledTimes(1);
    expect(vi.mocked(consumeRateLimit).mock.calls[0]?.[0]).toMatchObject({ limit: 100 });
  });

  it("fails with reason budget without calling the model when the budget is spent", async () => {
    allowBudget(false);
    await expect(generateReply(options)).rejects.toMatchObject({ reason: "budget" });
    expect(getModel).not.toHaveBeenCalled();
  });

  it("fails with reason timeout when the provider takes too long", async () => {
    vi.mocked(getModel).mockReturnValue(hangingModel());
    const error = await generateReply({ ...options, timeoutMs: 20 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AiUnavailableError);
    expect(error).toMatchObject({ reason: "timeout" });
  });

  it("fails with reason invalid_output when the reply was cut by the token limit", async () => {
    vi.mocked(getModel).mockReturnValue(truncatedModel());
    await expect(generateReply(options)).rejects.toMatchObject({ reason: "invalid_output" });
  });

  it("fails with reason provider on other errors", async () => {
    vi.mocked(getModel).mockReturnValue(failingModel());
    await expect(generateReply(options)).rejects.toMatchObject({ reason: "provider" });
  });
});

describe("generateStructured", () => {
  const schema = z.object({ ok: z.boolean() });

  it("returns the parsed object", async () => {
    setMockResponse("guard", JSON.stringify({ ok: true }));
    await expect(generateStructured(schema, { ...options, role: "guard" })).resolves.toEqual({
      ok: true,
    });
  });

  it("fails with reason invalid_output when the model ignores the schema", async () => {
    setMockResponse("judge", JSON.stringify({ nope: 1 }));
    await expect(generateStructured(schema, { ...options, role: "judge" })).rejects.toMatchObject({
      reason: "invalid_output",
    });
  });
});

describe("fallback model", () => {
  it("retries the main model, then answers with the fallback on the last attempt", async () => {
    vi.mocked(getModel).mockReturnValue(failingModel());
    vi.mocked(getFallbackModel).mockReturnValue(actualClient.getModel("chat"));

    await expect(generateReply(options)).resolves.toBe(
      "That sounds interesting! Can you tell me a bit more about it?",
    );
    expect(getModel).toHaveBeenCalledTimes(2);
    expect(consumeRateLimit).toHaveBeenCalledTimes(3);
  });

  it("retries the same model when there is no fallback", async () => {
    vi.mocked(getModel)
      .mockReturnValueOnce(hangingModel())
      .mockReturnValue(actualClient.getModel("chat"));

    await expect(generateReply({ ...options, timeoutMs: 20 })).resolves.toContain("interesting");
    expect(getModel).toHaveBeenCalledTimes(2);
  });

  it("gives the guard a single attempt (it is fail-open)", async () => {
    vi.mocked(getModel).mockReturnValue(failingModel());
    await expect(generateReply({ ...options, role: "guard" })).rejects.toMatchObject({
      reason: "provider",
    });
    expect(getModel).toHaveBeenCalledTimes(1);
  });

  it("does not use the fallback for a truncated reply", async () => {
    vi.mocked(getModel).mockReturnValue(truncatedModel());
    const fallback = actualClient.getModel("chat");
    vi.mocked(getFallbackModel).mockReturnValue(fallback);

    await expect(generateReply(options)).rejects.toMatchObject({ reason: "invalid_output" });
    expect(consumeRateLimit).toHaveBeenCalledTimes(1);
  });

  it("reports the fallback's failure when both fail", async () => {
    vi.mocked(getModel).mockReturnValue(failingModel());
    vi.mocked(getFallbackModel).mockReturnValue(failingModel());

    await expect(generateReply(options)).rejects.toBeInstanceOf(AiUnavailableError);
  });
});
