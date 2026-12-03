import { describe, expect, it } from "vitest";
import { decideRateLimit, getWindow, rateLimitKeys, retryAfterSeconds } from "./rate-limit.rules";

describe("getWindow", () => {
  it("aligns a one-minute window to the start of the minute", () => {
    const { windowStart, resetAt } = getWindow(new Date("2026-12-03T10:15:42.500Z"), 60);
    expect(windowStart.toISOString()).toBe("2026-12-03T10:15:00.000Z");
    expect(resetAt.toISOString()).toBe("2026-12-03T10:16:00.000Z");
  });

  it("puts two instants of the same hour in the same window and the next hour in a new one", () => {
    const a = getWindow(new Date("2026-12-03T10:00:00Z"), 3600).windowStart;
    const b = getWindow(new Date("2026-12-03T10:59:59.999Z"), 3600).windowStart;
    const c = getWindow(new Date("2026-12-03T11:00:00Z"), 3600).windowStart;
    expect(a).toEqual(b);
    expect(c.toISOString()).toBe("2026-12-03T11:00:00.000Z");
  });

  it("aligns a daily window to UTC midnight", () => {
    const { windowStart } = getWindow(new Date("2026-12-03T23:59:00Z"), 86400);
    expect(windowStart.toISOString()).toBe("2026-12-03T00:00:00.000Z");
  });
});

describe("decideRateLimit", () => {
  const resetAt = new Date("2026-12-03T10:16:00Z");

  it("allows up to the limit and reports what is left", () => {
    expect(decideRateLimit(1, 10, resetAt)).toEqual({ allowed: true, remaining: 9, resetAt });
    expect(decideRateLimit(10, 10, resetAt)).toEqual({ allowed: true, remaining: 0, resetAt });
  });

  it("blocks above the limit", () => {
    expect(decideRateLimit(11, 10, resetAt)).toEqual({ allowed: false, remaining: 0, resetAt });
  });
});

describe("retryAfterSeconds", () => {
  it("rounds up and is at least one second", () => {
    const resetAt = new Date("2026-12-03T10:16:00Z");
    expect(retryAfterSeconds(resetAt, new Date("2026-12-03T10:15:42.500Z"))).toBe(18);
    expect(retryAfterSeconds(resetAt, resetAt)).toBe(1);
  });
});

describe("rateLimitKeys", () => {
  it("namespaces keys and uses the UTC day for the AI budget", () => {
    expect(rateLimitKeys.message("anon:abc")).toBe("message:anon:abc");
    expect(rateLimitKeys.sessionStart("hash")).toBe("session-start:hash");
    expect(rateLimitKeys.evaluation("s1")).toBe("evaluation:s1");
    expect(rateLimitKeys.aiBudget(new Date("2026-12-03T23:30:00-03:00"))).toBe(
      "ai:global:2026-12-04",
    );
  });
});
