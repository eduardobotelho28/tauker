// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/http/api-fetch";
import { fetchHistory, fetchHistoryDetail } from "../api";
import type { HistoryDetailResponse, HistoryItem } from "../history.schemas";
import { HistoryModal } from "./HistoryModal";

vi.mock("../api", () => ({ fetchHistory: vi.fn(), fetchHistoryDetail: vi.fn() }));

beforeAll(() => {
  // jsdom has no matchMedia (used by the mascot and the message list).
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const ID = "3f0c6a5e-6b1f-4b47-9a51-2b7f4f2d9c11";
const topic = { id: "family", title: "Family", label: "Família" };

function item(patch: Partial<HistoryItem> = {}): HistoryItem {
  return {
    id: ID,
    localDate: "2026-12-03",
    createdAt: "2026-12-03T15:00:00.000Z",
    topic,
    level: "intermediate",
    status: "completed",
    overall: 7.4,
    ...patch,
  };
}

const detail: HistoryDetailResponse = {
  session: {
    id: ID,
    level: "intermediate",
    topic,
    status: "expired",
    userTurns: 2,
    maxTurns: 5,
    rejectedCount: 0,
    localDate: "2026-12-03",
    createdAt: "2026-12-03T15:00:00.000Z",
  },
  messages: [
    {
      id: "00000000-0000-4000-8000-000000000001",
      role: "assistant",
      content: "Tell me about your family.",
      turn: 0,
      createdAt: "2026-12-03T15:00:00.000Z",
    },
  ],
  evaluation: null,
};

describe("HistoryModal", () => {
  it("shows a friendly empty state", async () => {
    vi.mocked(fetchHistory).mockResolvedValue({ items: [] });
    render(<HistoryModal />);
    expect(screen.getByRole("status").textContent).toContain("Carregando");
    expect(await screen.findByText(/ainda não tem sessões/)).toBeTruthy();
  });

  it("lists sessions with the grade or a no-grade label", async () => {
    vi.mocked(fetchHistory).mockResolvedValue({
      items: [
        item(),
        item({ id: "00000000-0000-4000-8000-000000000002", status: "expired", overall: null }),
      ],
    });
    render(<HistoryModal />);
    const buttons = await screen.findAllByRole("button");
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.textContent).toContain("7,4");
    expect(buttons[1]?.textContent).toContain("Expirada");
  });

  it("shows the error and retries", async () => {
    vi.mocked(fetchHistory)
      .mockRejectedValueOnce(new ApiError("INTERNAL_ERROR", 500, "boom"))
      .mockResolvedValueOnce({ items: [item()] });
    render(<HistoryModal />);
    fireEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Família")).toBeTruthy();
    expect(fetchHistory).toHaveBeenCalledTimes(2);
  });

  it("opens the detail, focuses the back button and returns focus to the row", async () => {
    vi.mocked(fetchHistory).mockResolvedValue({ items: [item()] });
    vi.mocked(fetchHistoryDetail).mockResolvedValue(detail);
    render(<HistoryModal />);

    fireEvent.click(await screen.findByRole("button", { name: /Família/ }));
    expect(await screen.findByText("Tell me about your family.")).toBeTruthy();
    expect(fetchHistoryDetail).toHaveBeenCalledWith(ID);
    expect(screen.getByText(/expirou sem nota/)).toBeTruthy();

    const back = screen.getByRole("button", { name: /Voltar para a lista/ });
    expect(document.activeElement).toBe(back);
    fireEvent.click(back);
    const row = await screen.findByRole("button", { name: /Família/ });
    // Keyboard users land back on the row they opened.
    expect(document.activeElement).toBe(row);
  });
});
