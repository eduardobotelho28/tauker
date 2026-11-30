import { describe, expect, it } from "vitest";
import { decideRateLimit, hashRateLimitKey } from "./auth.rules";
import { hashIp } from "@/lib/identity/ip-hash";

describe("hashRateLimitKey", () => {
  it("hashes the IP and keeps the path", () => {
    expect(hashRateLimitKey("127.0.0.1|/sign-in/email", "s")).toBe(
      `${hashIp("127.0.0.1", "s")}|/sign-in/email`,
    );
  });

  it("hashes IPv6 addresses and keys without a path", () => {
    expect(hashRateLimitKey("::1|/sign-up/email", "s")).toBe(
      `${hashIp("::1", "s")}|/sign-up/email`,
    );
    expect(hashRateLimitKey("10.0.0.1", "s")).toBe(hashIp("10.0.0.1", "s"));
  });
});

describe("decideRateLimit", () => {
  const rule = { window: 10, max: 3 };

  it("allows up to max requests in the window", () => {
    expect(decideRateLimit({ count: 3, windowStart: 0 }, rule, 5_000)).toEqual({
      allowed: true,
      retryAfter: null,
    });
  });

  it("blocks above max and reports seconds until the window ends", () => {
    expect(decideRateLimit({ count: 4, windowStart: 0 }, rule, 2_500)).toEqual({
      allowed: false,
      retryAfter: 8,
    });
  });

  it("never reports less than one second", () => {
    expect(decideRateLimit({ count: 4, windowStart: 0 }, rule, 10_000).retryAfter).toBe(1);
  });
});
