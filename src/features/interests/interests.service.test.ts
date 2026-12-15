import { afterEach, describe, expect, it, vi } from "vitest";
import type { Requester } from "@/lib/identity/requester";
import * as repo from "./interests.repository";
import { getInterests, saveInterests } from "./interests.service";

vi.mock("./interests.repository", () => ({
  listUserInterestIds: vi.fn(),
  replaceUserInterests: vi.fn(),
}));

afterEach(() => {
  vi.clearAllMocks();
});

const anon: Requester = { kind: "anon", anonId: "anon-1", ipHash: "ip-hash" };
const loggedIn: Requester = { kind: "user", userId: "user-1", ipHash: "ip-hash" };

describe("interests service", () => {
  it("refuses anonymous visitors", async () => {
    await expect(getInterests(anon)).resolves.toEqual({ ok: false, error: "unauthorized" });
    await expect(saveInterests(anon, ["games"])).resolves.toEqual({
      ok: false,
      error: "unauthorized",
    });
    expect(repo.replaceUserInterests).not.toHaveBeenCalled();
  });

  it("reads the user's interests", async () => {
    vi.mocked(repo.listUserInterestIds).mockResolvedValue(["games", "music"]);
    await expect(getInterests(loggedIn)).resolves.toEqual({
      ok: true,
      data: { interestIds: ["games", "music"] },
    });
  });

  it("replaces the user's selection", async () => {
    const result = await saveInterests(loggedIn, ["movies"]);
    expect(repo.replaceUserInterests).toHaveBeenCalledWith("user-1", ["movies"]);
    expect(result).toEqual({ ok: true, data: { interestIds: ["movies"] } });
  });
});
