import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { generateText, LanguageModel } from "ai";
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
  judge: JSON.stringify({
    scores: { grammar: 7, vocabulary: 7, coherence: 8, engagement: 8, spelling: 7 },
    corrections: [],
    strengths: ["Você manteve a conversa e respondeu ao que foi perguntado."],
    improvements: ["Tente desenvolver mais as respostas, com exemplos."],
    summary:
      "Avaliação simulada (AI_PROVIDER=mock). Com um provider real, aqui vem o feedback do professor.",
  }),
};

let mockResponses = { ...DEFAULT_MOCK_RESPONSES };

/** Overrides what the mock provider answers for a role (tests, local experiments). */
export function setMockResponse(role: ModelRole, text: string): void {
  mockResponses[role] = text;
}

export function resetMockResponses(): void {
  mockResponses = { ...DEFAULT_MOCK_RESPONSES };
}

type ProviderOptions = Parameters<typeof generateText>[0]["providerOptions"];

// Gemini 3.x models "think" before answering and those tokens count against
// maxOutputTokens: with more thinking, short limits cut the visible answer in half.
// Levels, not budgets: gemini-3.5-flash-lite rejects thinkingBudget 0 (HTTP 400), and
// gemini-3.8-flash has no "minimal" level, so the judge uses "low".
const THINKING_LEVEL: Record<ModelRole, "minimal" | "low"> = {
  chat: "minimal",
  guard: "minimal",
  judge: "low",
};

/** Provider-specific call options for a role (undefined when there are none). */
export function getProviderOptions(role: ModelRole): ProviderOptions {
  const env = getEnv();
  switch (env.AI_PROVIDER) {
    case "mock":
      return undefined;
    case "google":
      return { google: { thinkingConfig: { thinkingLevel: THINKING_LEVEL[role] } } };
  }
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

/** Model id recorded with results (e.g. the judge on each evaluation). */
export function modelIdFor(role: ModelRole): string {
  const env = getEnv();
  if (env.AI_PROVIDER === "mock") return `mock-${role}`;
  if (role === "chat") return env.AI_CHAT_MODEL;
  if (role === "guard") return env.AI_GUARD_MODEL;
  return env.AI_JUDGE_MODEL;
}

/**
 * Model tried once when the role's model is overloaded or times out. Null under mock,
 * when disabled, or when it is the role's own model (retrying it would not help).
 */
export function getFallbackModel(role: ModelRole): LanguageModel | null {
  const env = getEnv();
  const fallbackId = env.AI_FALLBACK_MODEL;
  if (env.AI_PROVIDER === "mock" || !fallbackId || fallbackId === modelIdFor(role)) return null;
  const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });
  return google(fallbackId);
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
