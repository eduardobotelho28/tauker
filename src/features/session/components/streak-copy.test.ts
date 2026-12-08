import { describe, expect, it } from "vitest";
import { streakCheer, streakDaysLabel } from "./streak-copy";

describe("streakDaysLabel", () => {
  it("uses singular for one day", () => {
    expect(streakDaysLabel(1)).toBe("1 dia");
    expect(streakDaysLabel(4)).toBe("4 dias");
  });
});

describe("streakCheer", () => {
  it("escalates with the streak", () => {
    expect(streakCheer(1)).toMatch(/começa/);
    expect(streakCheer(3)).toMatch(/ritmo/);
    expect(streakCheer(7)).toMatch(/on fire/);
    expect(streakCheer(30)).toMatch(/Lendário/);
  });
});
