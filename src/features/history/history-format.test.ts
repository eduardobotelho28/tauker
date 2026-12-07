import { describe, expect, it } from "vitest";
import { formatLocalDate, historyItemLabel, noGradeLabel } from "./history-format";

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

describe("historyItemLabel", () => {
  const item = {
    id: "3f0c6a5e-6b1f-4b47-9a51-2b7f4f2d9c11",
    localDate: "2026-12-03",
    createdAt: "2026-12-03T15:00:00.000Z",
    topic: { id: "family", title: "Family", label: "Família" },
    level: "intermediate" as const,
    status: "completed" as const,
    overall: 7.4,
  };

  it("separates the parts so screen readers do not run them together", () => {
    expect(historyItemLabel(item)).toMatch(
      /^Família, 3 de dez.? de 2026, Intermediário, nota 7,4$/,
    );
  });

  it("uses the no-grade label when there is no grade", () => {
    expect(historyItemLabel({ ...item, status: "expired", overall: null })).toMatch(/, Expirada$/);
  });
});
