import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as sessionRepo from "@/features/session/session.repository";
import { AiUnavailableError, generateStructured } from "@/lib/ai/generate";
import type { JudgeOutput } from "@/lib/ai/prompts/judge";
import type { Evaluation, Message, PracticeSession } from "@/lib/db/schema";
import type { Requester } from "@/lib/identity/requester";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import * as repo from "./evaluation.repository";
import { evaluateSession } from "./evaluation.service";

vi.mock("@/features/session/session.repository", () => ({
  findSessionById: vi.fn(),
  listMessages: vi.fn(),
  updateSession: vi.fn(),
}));
vi.mock("./evaluation.repository", () => ({
  findEvaluationBySessionId: vi.fn(),
  insertEvaluation: vi.fn(),
}));
vi.mock("@/lib/rate-limit/rate-limit", () => ({ consumeRateLimit: vi.fn() }));
vi.mock("@/lib/ai/client", () => ({ modelIdFor: () => "judge-model" }));
vi.mock("@/lib/ai/generate", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/generate")>();
  return { ...actual, generateStructured: vi.fn() };
});

const NOW = new Date("2026-12-03T15:00:00Z");
const SESSION_ID = "3f0c6a5e-6b1f-4b47-9a51-2b7f4f2d9c11";
const anon: Requester = { kind: "anon", anonId: "anon-1", ipHash: "ip" };

function session(patch: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id: SESSION_ID,
    userId: null,
    anonId: "anon-1",
    ipHash: "ip",
    level: "beginner",
    topicId: "family",
    localDate: "2026-12-03",
    timezone: "America/Sao_Paulo",
    status: "evaluating",
    userTurns: 5,
    rejectedCount: 0,
    promptVersion: "chat-v1",
    createdAt: NOW,
    completedAt: null,
    ...patch,
  };
}

const messages: Message[] = [
  { role: "assistant", content: "Tell me about your family." },
  { role: "user", content: "I have 20 years and two brothers." },
].map((message, index) => ({
  id: `m${index}`,
  sessionId: SESSION_ID,
  role: message.role === "user" ? "user" : "assistant",
  content: message.content,
  turn: index,
  createdAt: NOW,
}));

const judgeOutput: JudgeOutput = {
  scores: { grammar: 6, vocabulary: 7, coherence: 8, engagement: 7, spelling: 9 },
  corrections: [
    {
      original: "I have 20 years",
      corrected: "I am 20 years old",
      explanation: "Idade usa to be.",
    },
    { original: "She don't like", corrected: "She doesn't like", explanation: "Inventada." },
  ],
  strengths: ["Frases claras."],
  improvements: ["Idade com to be."],
  summary: "Boa conversa!",
};

function stored(patch: Partial<Evaluation> = {}): Evaluation {
  return {
    id: "e1",
    sessionId: SESSION_ID,
    ...judgeOutput.scores,
    overall: 7.4,
    feedback: {
      corrections: [judgeOutput.corrections[0]!],
      strengths: judgeOutput.strengths,
      improvements: judgeOutput.improvements,
      summary: judgeOutput.summary,
    },
    judgeModel: "judge-model",
    promptVersion: "judge-v1",
    createdAt: NOW,
    ...patch,
  };
}

const evaluate = (requester: Requester = anon) =>
  evaluateSession({ requester, sessionId: SESSION_ID, now: NOW });

beforeEach(() => {
  vi.mocked(sessionRepo.findSessionById).mockResolvedValue(session());
  vi.mocked(sessionRepo.listMessages).mockResolvedValue(messages);
  vi.mocked(consumeRateLimit).mockResolvedValue({ allowed: true, remaining: 4, resetAt: NOW });
  vi.mocked(generateStructured).mockResolvedValue(judgeOutput);
  vi.mocked(repo.insertEvaluation).mockImplementation(async (values) =>
    stored({ overall: values.overall, feedback: values.feedback }),
  );
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("evaluateSession", () => {
  it("saves the evaluation with the overall computed in code and completes the session", async () => {
    const result = await evaluate();

    expect(result).toMatchObject({ ok: true, data: { overall: 7.4, scores: judgeOutput.scores } });
    const values = vi.mocked(repo.insertEvaluation).mock.calls[0]?.[0];
    expect(values).toMatchObject({
      sessionId: SESSION_ID,
      grammar: 6,
      spelling: 9,
      overall: 7.4,
      judgeModel: "judge-model",
      promptVersion: "judge-v1",
    });
    // The made-up correction (not in the student's messages) is dropped.
    expect(values?.feedback.corrections.map((c) => c.original)).toEqual(["I have 20 years"]);
    expect(sessionRepo.updateSession).toHaveBeenCalledWith(SESSION_ID, {
      status: "completed",
      completedAt: NOW,
    });
    const call = vi.mocked(generateStructured).mock.calls[0]?.[1];
    expect(call).toMatchObject({ role: "judge", temperature: 0.2 });
    expect(call?.messages[0]?.content).toContain("[Student]: I have 20 years and two brothers.");
  });

  it("is idempotent: a completed session returns the stored evaluation without the judge", async () => {
    vi.mocked(sessionRepo.findSessionById).mockResolvedValue(session({ status: "completed" }));
    vi.mocked(repo.findEvaluationBySessionId).mockResolvedValue(stored());

    await expect(evaluate()).resolves.toMatchObject({ ok: true, data: { overall: 7.4 } });
    expect(generateStructured).not.toHaveBeenCalled();
    expect(consumeRateLimit).not.toHaveBeenCalled();
  });

  it("retries once and succeeds", async () => {
    vi.mocked(generateStructured)
      .mockRejectedValueOnce(new AiUnavailableError("invalid_output"))
      .mockResolvedValueOnce(judgeOutput);

    await expect(evaluate()).resolves.toMatchObject({ ok: true });
    expect(generateStructured).toHaveBeenCalledTimes(2);
  });

  it("marks evaluation_failed after two failures", async () => {
    vi.mocked(generateStructured).mockRejectedValue(new AiUnavailableError("invalid_output"));

    await expect(evaluate()).resolves.toEqual({ ok: false, error: "evaluation_failed" });
    expect(generateStructured).toHaveBeenCalledTimes(2);
    expect(sessionRepo.updateSession).toHaveBeenCalledWith(SESSION_ID, {
      status: "evaluation_failed",
    });
    expect(repo.insertEvaluation).not.toHaveBeenCalled();
  });

  it.each(["budget", "provider", "timeout"] as const)(
    "does not retry after a %s failure (already retried by generateStructured)",
    async (reason) => {
      vi.mocked(generateStructured).mockRejectedValue(new AiUnavailableError(reason));

      await expect(evaluate()).resolves.toEqual({ ok: false, error: "evaluation_failed" });
      expect(generateStructured).toHaveBeenCalledTimes(1);
    },
  );

  it("can retry a failed evaluation", async () => {
    vi.mocked(sessionRepo.findSessionById).mockResolvedValue(
      session({ status: "evaluation_failed" }),
    );
    await expect(evaluate()).resolves.toMatchObject({ ok: true });
  });

  it.each(["active", "terminated", "expired"] as const)("refuses a %s session", async (status) => {
    vi.mocked(sessionRepo.findSessionById).mockResolvedValue(session({ status }));
    await expect(evaluate()).resolves.toEqual({ ok: false, error: "not_ready" });
    expect(generateStructured).not.toHaveBeenCalled();
  });

  it("returns not_found for another requester's session", async () => {
    await expect(evaluate({ ...anon, anonId: "other" })).resolves.toEqual({
      ok: false,
      error: "not_found",
    });
  });

  it("stops at the rate limit", async () => {
    vi.mocked(consumeRateLimit).mockResolvedValue({ allowed: false, remaining: 0, resetAt: NOW });
    await expect(evaluate()).resolves.toMatchObject({ ok: false, error: "rate_limited" });
    expect(generateStructured).not.toHaveBeenCalled();
  });
});
