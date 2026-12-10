import { describe, expect, it } from "vitest";
import { MAX_USER_TURNS } from "@/config/limits";
import { DEMO_CONVERSATIONS, pickDemoIndex } from "./demo-conversations";

describe("DEMO_CONVERSATIONS", () => {
  it.each(DEMO_CONVERSATIONS.map((demo) => [demo.topic, demo] as const))(
    "%s alternates turns like a real session",
    (_topic, demo) => {
      const roles = demo.messages.map((message) => message.role);
      expect(roles.filter((role) => role === "user")).toHaveLength(MAX_USER_TURNS);
      roles.forEach((role, index) => expect(role).toBe(index % 2 === 0 ? "assistant" : "user"));
    },
  );
});

describe("pickDemoIndex", () => {
  it("picks any index on the first play", () => {
    expect(pickDemoIndex(5, null, () => 0)).toBe(0);
    expect(pickDemoIndex(5, null, () => 0.99)).toBe(4);
  });

  it("never repeats the previous demo", () => {
    for (let previous = 0; previous < 5; previous += 1) {
      for (const value of [0, 0.2, 0.5, 0.79, 0.99]) {
        const next = pickDemoIndex(5, previous, () => value);
        expect(next).not.toBe(previous);
        expect(next).toBeGreaterThanOrEqual(0);
        expect(next).toBeLessThan(5);
      }
    }
  });

  it("repeats when there is only one demo", () => {
    expect(pickDemoIndex(1, 0, () => 0.5)).toBe(0);
  });
});
