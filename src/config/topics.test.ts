import { describe, expect, it } from "vitest";
import { DIFFICULTIES } from "@/features/session/difficulty";
import { INTEREST_IDS } from "./interests";
import { RECENT_TOPICS_EXCLUDED } from "./limits";
import { TOPICS } from "./topics";

describe("TOPICS", () => {
  it("has about 100 topics with unique kebab-case ids", () => {
    expect(TOPICS.length).toBeGreaterThanOrEqual(90);
    const ids = TOPICS.map((topic) => topic.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("gives every level enough topics to exclude the recent ones and still choose", () => {
    for (const level of DIFFICULTIES) {
      const count = TOPICS.filter((topic) => topic.levels.includes(level)).length;
      expect(count, level).toBeGreaterThan(RECENT_TOPICS_EXCLUDED * 2);
    }
  });

  it("fills title, pt-BR label and at least one level", () => {
    for (const topic of TOPICS) {
      expect(topic.title.trim(), topic.id).not.toBe("");
      expect(topic.labelPt.trim(), topic.id).not.toBe("");
      expect(topic.levels.length, topic.id).toBeGreaterThan(0);
    }
  });

  it("gives every interest topics at every level", () => {
    for (const interest of INTEREST_IDS) {
      for (const level of DIFFICULTIES) {
        const count = TOPICS.filter(
          (topic) => topic.interest === interest && topic.levels.includes(level),
        ).length;
        expect(count, `${interest}/${level}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
