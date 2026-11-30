import { beforeEach, describe, expect, it, vi } from "vitest";

const getSession = vi.fn();
const requestHeaders = new Headers({ cookie: "better-auth.session_token=abc" });

vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));
vi.mock("./auth", () => ({ getAuth: () => ({ api: { getSession } }) }));

const { getCurrentUser } = await import("./auth.server");

describe("getCurrentUser", () => {
  beforeEach(() => getSession.mockReset());

  it("returns the session user, passing the request headers to Better Auth", async () => {
    const user = { id: "u1", email: "ana@example.com", name: "Ana" };
    getSession.mockResolvedValue({ user, session: { id: "s1" } });

    await expect(getCurrentUser()).resolves.toEqual(user);
    expect(getSession).toHaveBeenCalledWith({ headers: requestHeaders });
  });

  it("returns null without a session", async () => {
    getSession.mockResolvedValue(null);
    await expect(getCurrentUser()).resolves.toBeNull();
  });
});
