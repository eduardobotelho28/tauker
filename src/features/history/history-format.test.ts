import { describe, expect, it } from "vitest";
import { formatLocalDate, noGradeLabel } from "./history-format";

describe("formatLocalDate", () => {
  it("formats the stored local day in pt-BR without shifting it by timezone", () => {
    expect(formatLocalDate("2026-12-03")).toMatch(/^3 de dez\.? de 2026$/);
    expect(formatLocalDate("2026-01-01")).toMatch(/^1 de jan\.? de 2026$/);
  });
});

describe("noGradeLabel", () => {
  it.each([
    ["expired", "Expirada"],
    ["active", "Em andamento"],
    ["evaluating", "Em andamento"],
    ["terminated", "Sem nota"],
    ["evaluation_failed", "Sem nota"],
  ] as const)("%s → %s", (status, label) => {
    expect(noGradeLabel(status)).toBe(label);
  });
});
