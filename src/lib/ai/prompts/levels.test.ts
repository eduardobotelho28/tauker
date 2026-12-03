import { describe, expect, it } from "vitest";
import { DIFFICULTIES } from "@/features/session/difficulty";
import { LEVEL_GUIDES } from "./levels";

describe("LEVEL_GUIDES", () => {
  it("has a non-empty guide for every level", () => {
    for (const level of DIFFICULTIES) {
      expect(LEVEL_GUIDES[level].length).toBeGreaterThan(50);
    }
    expect(Object.keys(LEVEL_GUIDES).sort()).toEqual([...DIFFICULTIES].sort());
  });
});
