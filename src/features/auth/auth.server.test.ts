import { beforeEach, describe, expect, it, vi } from "vitest";

const getSession = vi.fn();
const getAuth = vi.fn(() => ({ api: { getSession } }));
const headers = vi.fn();
const requestHeaders = new Headers({ cookie: "better-auth.session_token=abc" });

vi.mock("next/headers", () => ({ headers }));
vi.mock("./auth", () => ({ getAuth }));

const { getCurrentUser } = await import("./auth.server");

describe("getCurrentUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headers.mockResolvedValue(requestHeaders);
  });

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

  // Regression: prerender interrupts at headers(); creating auth first read env and broke the CI build.
  it("reads the request headers before creating the auth instance", async () => {
    headers.mockRejectedValue(new Error("prerender interrupted"));
    await expect(getCurrentUser()).rejects.toThrow("prerender interrupted");
    expect(getAuth).not.toHaveBeenCalled();
  });
});
