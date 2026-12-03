// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { EvaluationDto } from "../evaluation.schemas";
import { ResultCard } from "./ResultCard";

afterEach(cleanup);

const evaluation: EvaluationDto = {
  scores: { grammar: 6, vocabulary: 8, coherence: 4, engagement: 9, spelling: 7 },
  overall: 6.8,
  feedback: {
    corrections: [
      {
        original: "I have 20 years",
        corrected: "I am 20 years old",
        explanation: "Idade usa to be.",
      },
    ],
    strengths: ["Respostas claras."],
    improvements: ["Desenvolva mais."],
    summary: "Boa conversa!",
  },
  createdAt: "2026-12-03T18:00:00.000Z",
};

describe("ResultCard", () => {
  it("reads the overall and each criterion as text for screen readers", () => {
    render(<ResultCard evaluation={evaluation} isLoggedIn />);
    expect(screen.getByText(/Nota geral:/).parentElement?.textContent).toBe(
      "Nota geral: 6,8/10 de 10",
    );
    expect(screen.getByText("Gramática")).toBeTruthy();
    expect(screen.getByText("Coerência").parentElement?.textContent).toBe("Coerência4 de 10");
  });

  it("shows corrections as original → corrected with the explanation", () => {
    render(<ResultCard evaluation={evaluation} isLoggedIn />);
    expect(screen.getByText("I have 20 years").tagName).toBe("DEL");
    expect(screen.getByText("I am 20 years old").tagName).toBe("INS");
    expect(screen.getByText("Idade usa to be.")).toBeTruthy();
  });

  it("invites anonymous visitors to create an account", () => {
    render(<ResultCard evaluation={evaluation} isLoggedIn={false} />);
    expect(screen.getByText(/Crie uma conta/)).toBeTruthy();
    cleanup();
    render(<ResultCard evaluation={evaluation} isLoggedIn />);
    expect(screen.queryByText(/Crie uma conta/)).toBeNull();
  });
});
