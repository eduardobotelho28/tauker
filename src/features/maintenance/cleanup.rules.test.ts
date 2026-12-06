import { describe, expect, it } from "vitest";
import { ANON_RETENTION_HOURS } from "@/config/limits";
import { getAnonSessionCutoff, getRateLimitCutoff, isAnonSessionExpired } from "./cleanup.rules";

const NOW = new Date("2026-12-06T12:00:00Z");
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 60 * 60 * 1000);

describe("anonymous session retention", () => {
  it("cuts off ANON_RETENTION_HOURS (48h) before now", () => {
    expect(ANON_RETENTION_HOURS).toBe(48);
    expect(getAnonSessionCutoff(NOW)).toEqual(hoursAgo(48));
  });

  it("selects only anonymous sessions older than the retention", () => {
    expect(isAnonSessionExpired({ userId: null, createdAt: hoursAgo(49) }, NOW)).toBe(true);
    expect(isAnonSessionExpired({ userId: null, createdAt: hoursAgo(47) }, NOW)).toBe(false);
    expect(isAnonSessionExpired({ userId: null, createdAt: hoursAgo(48) }, NOW)).toBe(false);
  });

  it("never selects a logged-in user's session, however old", () => {
    expect(isAnonSessionExpired({ userId: "alice", createdAt: hoursAgo(24 * 365) }, NOW)).toBe(
      false,
    );
  });
});

describe("getRateLimitCutoff", () => {
  it("keeps a full day of windows (the AI budget is the longest one)", () => {
    expect(getRateLimitCutoff(NOW)).toEqual(hoursAgo(24));
  });
});
