import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, apiFetch } from "./api-fetch";

const schema = z.object({ id: z.string() });

describe("zod config", () => {
  it("runs jitless so the eval probe never trips the CSP", () => {
    expect(z.config().jitless).toBe(true);
  });
});

function mockFetch(response: Response | Error) {
  const fetchMock = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

async function catchApiError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("expected ApiError");
}

describe("apiFetch", () => {
  it("sends JSON and returns the validated body", async () => {
    const fetchMock = mockFetch(Response.json({ id: "s1" }));
    await expect(
      apiFetch("/api/sessions", schema, { method: "POST", body: { level: "beginner" } }),
    ).resolves.toEqual({ id: "s1" });

    expect(fetchMock).toHaveBeenCalledWith("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level: "beginner" }),
    });
  });

  it("turns the standard error body into an ApiError", async () => {
    mockFetch(
      Response.json(
        { error: { code: "RATE_LIMITED", message: "Slow down" } },
        { status: 429, headers: { "Retry-After": "30" } },
      ),
    );
    const error = await catchApiError(apiFetch("/api/x", schema));
    expect(error).toMatchObject({ code: "RATE_LIMITED", status: 429, retryAfter: 30 });
  });

  it("keeps error details when the server sends them", async () => {
    mockFetch(
      Response.json(
        { error: { code: "MESSAGE_REJECTED", message: "x", details: { reason: "spam" } } },
        { status: 422 },
      ),
    );
    const error = await catchApiError(apiFetch("/api/x", schema));
    expect(error).toMatchObject({ code: "MESSAGE_REJECTED", details: { reason: "spam" } });
  });

  it("reports non-standard errors and network failures as INTERNAL_ERROR", async () => {
    mockFetch(new Response("<html>", { status: 502 }));
    expect(await catchApiError(apiFetch("/api/x", schema))).toMatchObject({
      code: "INTERNAL_ERROR",
      status: 502,
    });

    mockFetch(new TypeError("Failed to fetch"));
    expect(await catchApiError(apiFetch("/api/x", schema))).toMatchObject({
      code: "INTERNAL_ERROR",
      status: 0,
    });
  });

  it("rejects a success response with an unexpected shape", async () => {
    mockFetch(Response.json({ wrong: true }));
    expect(await catchApiError(apiFetch("/api/x", schema))).toMatchObject({
      code: "INTERNAL_ERROR",
    });
  });
});
