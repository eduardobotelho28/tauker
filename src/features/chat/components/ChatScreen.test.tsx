// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ModalProvider } from "@/features/app/ModalProvider";
import type { EvaluationDto } from "@/features/evaluation/evaluation.schemas";
import * as api from "@/features/session/api";
import type { MessageDto, SessionDto, TodayResponse } from "@/features/session/session.schemas";
import { ChatScreen } from "./ChatScreen";

vi.mock("@/features/session/api", () => ({
  browserTimezone: () => "America/Sao_Paulo",
  fetchToday: vi.fn(),
  requestEvaluation: vi.fn(),
  sendMessage: vi.fn(),
  startSession: vi.fn(),
}));

beforeEach(() => {
  // jsdom has no matchMedia or scrollIntoView (used by the message list).
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const AT = "2026-12-09T15:00:00.000Z";

function session(patch: Partial<SessionDto> = {}): SessionDto {
  return {
    id: "3f0c6a5e-6b1f-4b47-9a51-2b7f4f2d9c11",
    level: "beginner",
    topic: { id: "food", title: "Food", label: "Comida" },
    status: "active",
    userTurns: 0,
    maxTurns: 5,
    rejectedCount: 0,
    localDate: "2026-12-09",
    createdAt: AT,
    ...patch,
  };
}

function message(role: MessageDto["role"], turn: number): MessageDto {
  return {
    id: `0b5d1c7e-0000-4000-8000-00000000000${turn}${role === "user" ? 1 : 2}`.slice(0, 36),
    role,
    content: role === "user" ? "I love pizza." : "Nice! Why?",
    turn,
    createdAt: AT,
  };
}

const evaluation: EvaluationDto = {
  scores: { grammar: 8, vocabulary: 8, coherence: 8, engagement: 8, spelling: 8 },
  overall: 8,
  feedback: { corrections: [], strengths: ["a"], improvements: ["b"], summary: "Muito bem!" },
  createdAt: AT,
};

function renderScreen(initialToday: TodayResponse) {
  return render(
    <ModalProvider>
      <ChatScreen
        renderHeader={() => null}
        initialToday={initialToday}
        isLoggedIn
        onAuthenticated={() => {}}
      />
    </ModalProvider>,
  );
}

describe("ChatScreen", () => {
  it("opens a finished day on the home screen", () => {
    renderScreen({
      state: "completed",
      session: session({ status: "completed", userTurns: 5 }),
      messages: [],
      evaluation,
      nextAvailableAt: "2026-12-10T03:00:00.000Z",
    });

    expect(screen.getByText("Missão de hoje cumprida!")).toBeTruthy();
  });

  // Regression: the page opened on home (first session done), a second session was started
  // (dev flag), and finishing it jumped straight back home instead of showing the grade.
  it("shows the result of a session started after opening on the home screen", async () => {
    vi.mocked(api.startSession).mockResolvedValue({
      session: session({ userTurns: 4 }),
      messages: [message("assistant", 0)],
    });
    vi.mocked(api.sendMessage).mockResolvedValue({
      userMessage: message("user", 5),
      assistantMessage: message("assistant", 5),
      turnsLeft: 0,
      status: "evaluating",
    });
    vi.mocked(api.fetchToday).mockResolvedValue({
      state: "evaluating",
      session: session({ status: "evaluating", userTurns: 5 }),
      messages: [message("assistant", 0)],
      nextAvailableAt: null,
    });
    vi.mocked(api.requestEvaluation).mockResolvedValue(evaluation);

    renderScreen({
      state: "completed",
      session: session({ status: "completed", userTurns: 5 }),
      messages: [],
      evaluation,
      nextAvailableAt: null,
    });

    fireEvent.click(screen.getByRole("button", { name: "Iniciar sessão de hoje" }));
    fireEvent.change(await screen.findByRole("textbox"), { target: { value: "I love pizza." } });
    fireEvent.submit(screen.getByRole("textbox").closest("form") as HTMLFormElement);

    expect(await screen.findByText(/Nota geral:/)).toBeTruthy();
    expect(screen.queryByText("Bora praticar inglês?")).toBeNull();
  });
});
