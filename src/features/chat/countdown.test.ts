import { describe, expect, it } from "vitest";
import { formatCountdown, formatTargetTime } from "./countdown";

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

describe("formatTargetTime", () => {
  it("gives the local clock time in pt-BR", () => {
    expect(formatTargetTime(new Date("2026-12-07T03:00:00Z"), "America/Sao_Paulo")).toBe(
      "às 00:00",
    );
    expect(formatTargetTime(new Date("2026-12-07T13:05:00Z"), "UTC")).toBe("às 13:05");
  });
});
