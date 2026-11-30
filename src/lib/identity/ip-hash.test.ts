import { describe, expect, it } from "vitest";
import { hashIp } from "./ip-hash";

describe("hashIp", () => {
  it("is a deterministic sha256 hex digest that hides the IP", () => {
    const hash = hashIp("203.0.113.7", "salt-123");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashIp("203.0.113.7", "salt-123"));
    expect(hash).not.toContain("203.0.113.7");
  });

  it("changes with the salt", () => {
    expect(hashIp("203.0.113.7", "a")).not.toBe(hashIp("203.0.113.7", "b"));
  });
});
