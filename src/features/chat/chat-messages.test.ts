import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/http/api-fetch";
import { ERROR_CODES } from "@/lib/http/error-codes";
import { apiErrorMessage, readRejection, liveStatus } from "./chat-messages";

const rejected = (details: Record<string, unknown> | null) =>
  new ApiError("MESSAGE_REJECTED", 422, "x", null, details);

describe("apiErrorMessage", () => {
  it.each(ERROR_CODES)("has a pt-BR message for %s", (code) => {
    const message = apiErrorMessage(new ApiError(code, 400, "x"));
    expect(message.length).toBeGreaterThan(10);
  });

  it("mentions the wait when the server sent Retry-After", () => {
    expect(apiErrorMessage(new ApiError("RATE_LIMITED", 429, "x", 30))).toContain("30s");
  });

  it("falls back for unknown errors", () => {
    expect(apiErrorMessage(new Error("boom"))).toBe(
      apiErrorMessage(new ApiError("INTERNAL_ERROR", 500, "x")),
    );
  });
});

describe("readRejection", () => {
  it("explains the reason and the attempts left", () => {
    expect(
      readRejection(rejected({ reason: "wrong_language", rejectionsLeft: 2, status: "active" })),
    ).toEqual({
      message:
        "Mensagem não aceita: ela precisa ser em inglês. Essa é a ideia do treino! Restam 2 tentativas antes de a sessão ser encerrada.",
      terminated: false,
    });
    expect(
      readRejection(rejected({ reason: "gibberish", rejectionsLeft: 1, status: "active" }))
        ?.message,
    ).toContain("Resta 1 tentativa");
  });

  it("flags the session as terminated on the last rejection", () => {
    expect(
      readRejection(rejected({ reason: "injection", rejectionsLeft: 0, status: "terminated" })),
    ).toMatchObject({ terminated: true });
  });

  it("uses a generic message when details are missing or malformed", () => {
    expect(readRejection(rejected(null))).toEqual({
      message: "Sua mensagem não foi aceita. Revise e tente de novo.",
      terminated: false,
    });
  });

  it("ignores other errors", () => {
    expect(readRejection(new ApiError("AI_UNAVAILABLE", 503, "x"))).toBeNull();
    expect(readRejection(new Error("x"))).toBeNull();
  });
});

describe("liveStatus", () => {
  const base = { nextAvailableAt: null };

  it("announces the evaluation and then the grade", () => {
    expect(liveStatus({ ...base, state: "evaluating" })).toContain("avaliando");
    expect(
      liveStatus({
        ...base,
        state: "completed",
        evaluation: {
          scores: { grammar: 7, vocabulary: 7, coherence: 8, engagement: 8, spelling: 7 },
          overall: 7.4,
          feedback: { corrections: [], strengths: ["a"], improvements: ["b"], summary: "c" },
          createdAt: "2026-12-06T12:00:00.000Z",
        },
      }),
    ).toBe("Avaliação pronta. Nota geral 7,4 de 10.");
  });

  it("is empty while the conversation is going", () => {
    expect(liveStatus({ ...base, state: "active" })).toBe("");
  });
});
