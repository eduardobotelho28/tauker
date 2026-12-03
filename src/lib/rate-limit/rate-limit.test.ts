import { describe, expect, it } from "vitest";
import { rateLimitResponse } from "./rate-limit";

describe("rateLimitResponse", () => {
  it("answers 429 with Retry-After and the standard error body", async () => {
    const now = new Date("2026-12-03T10:15:30Z");
    const response = rateLimitResponse(
      { allowed: false, remaining: 0, resetAt: new Date("2026-12-03T10:16:00Z") },
      now,
    );

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("30");
    expect(await response.json()).toEqual({
      error: { code: "RATE_LIMITED", message: "Too many requests" },
    });
  });
});
