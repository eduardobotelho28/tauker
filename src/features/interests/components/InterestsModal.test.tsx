// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api";
import { InterestsModal } from "./InterestsModal";

vi.mock("../api", () => ({ fetchInterests: vi.fn(), saveInterests: vi.fn() }));

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("InterestsModal", () => {
  it("starts with the saved interests and saves the new selection", async () => {
    vi.mocked(api.fetchInterests).mockResolvedValue({ interestIds: ["music"] });
    vi.mocked(api.saveInterests).mockResolvedValue({ interestIds: ["movies"] });
    const onSaved = vi.fn();
    render(<InterestsModal onSaved={onSaved} />);

    const music = await screen.findByRole("button", { name: "Música" });
    expect(music.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(music);
    fireEvent.click(screen.getByRole("button", { name: "Filmes" }));
    expect(screen.getByText("1 tema marcado")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(["movies"]));
    expect(api.saveInterests).toHaveBeenCalledWith(["movies"]);
  });

  it("keeps the modal open with a message when saving fails", async () => {
    vi.mocked(api.fetchInterests).mockResolvedValue({ interestIds: [] });
    vi.mocked(api.saveInterests).mockRejectedValue(new Error("offline"));
    const onSaved = vi.fn();
    render(<InterestsModal onSaved={onSaved} />);

    fireEvent.click(await screen.findByRole("button", { name: "Salvar" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
