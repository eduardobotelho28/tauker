import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { getEnv } from "@/lib/env";

// The ONLY module that knows which AI provider exists. Switching providers means a new
// AI_PROVIDER value and a new `case` below; nothing else in the app changes.

export type ModelRole = "chat" | "guard" | "judge";

// Deterministic answers for AI_PROVIDER=mock (tests and keyless local dev).
const DEFAULT_MOCK_RESPONSES: Record<ModelRole, string> = {
  chat: "That sounds interesting! Can you tell me a bit more about it?",
  guard: JSON.stringify({
    isGibberish: false,
    isNotEnglish: false,
    isOffTopic: false,
    isInjectionAttempt: false,
    isAbusive: false,
  }),
  judge: "{}",
};

let mockResponses = { ...DEFAULT_MOCK_RESPONSES };

/** Overrides what the mock provider answers for a role (tests, local experiments). */
export function setMockResponse(role: ModelRole, text: string): void {
  mockResponses[role] = text;
}

export function resetMockResponses(): void {
  mockResponses = { ...DEFAULT_MOCK_RESPONSES };
}

function createMockModel(role: ModelRole): LanguageModel {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text: mockResponses[role] }],
      finishReason: { unified: "stop", raw: undefined },
      usage: {
        inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 0, text: 0, reasoning: undefined },
      },
      warnings: [],
    }),
  });
}

function modelIdFor(role: ModelRole): string {
  const env = getEnv();
  if (role === "chat") return env.AI_CHAT_MODEL;
  if (role === "guard") return env.AI_GUARD_MODEL;
  return env.AI_JUDGE_MODEL;
}

export function getModel(role: ModelRole): LanguageModel {
  const env = getEnv();
  switch (env.AI_PROVIDER) {
    case "mock":
      return createMockModel(role);
    case "google": {
      const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });
      return google(modelIdFor(role));
    }
  }
}
