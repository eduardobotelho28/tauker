import { describe, expect, it } from "vitest";
import { formatCountdown } from "./countdown";

describe("formatCountdown", () => {
  it.each([
    [0, "00:00:00"],
    [-5000, "00:00:00"],
    [999, "00:00:01"],
    [61_000, "00:01:01"],
    [(3 * 3600 + 25 * 60 + 9) * 1000, "03:25:09"],
    [26 * 3600 * 1000, "26:00:00"],
  ])("formats %i ms as %s", (ms, text) => {
    expect(formatCountdown(ms)).toBe(text);
  });
});
