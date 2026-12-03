import { describe, expect, it } from "vitest";
import type { Topic } from "@/config/topics";
import { pickTopic } from "./session.rules";

const topics: Topic[] = [
  { id: "food", title: "Food", labelPt: "Comida", levels: ["beginner"] },
  { id: "pets", title: "Pets", labelPt: "Animais", levels: ["beginner", "intermediate"] },
  { id: "work", title: "Work", labelPt: "Trabalho", levels: ["intermediate"] },
  { id: "ethics", title: "Ethics", labelPt: "Ética", levels: ["advanced"] },
];

const first = () => 0;
const last = () => 0.999;

describe("pickTopic", () => {
  it("only picks topics of the requested level", () => {
    const ids = [0, 0.3, 0.6, 0.999].map(
      (value) =>
        pickTopic({ topics, level: "intermediate", excludeIds: [], random: () => value }).id,
    );
    expect(new Set(ids)).toEqual(new Set(["pets", "work"]));
  });

  it("excludes recent topics", () => {
    const picked = pickTopic({ topics, level: "beginner", excludeIds: ["food"], random: first });
    expect(picked.id).toBe("pets");
  });

  it("ignores the exclusion when every topic of the level is recent", () => {
    const picked = pickTopic({
      topics,
      level: "beginner",
      excludeIds: ["food", "pets"],
      random: last,
    });
    expect(picked.id).toBe("pets");
  });

  it("is deterministic for a fixed random", () => {
    const pick = () => pickTopic({ topics, level: "beginner", excludeIds: [], random: last });
    expect(pick().id).toBe("pets");
    expect(pick().id).toBe(pick().id);
  });

  it("throws when no topic exists for the level", () => {
    expect(() =>
      pickTopic({ topics: topics.slice(0, 1), level: "advanced", excludeIds: [], random: first }),
    ).toThrow(/advanced/);
  });
});
