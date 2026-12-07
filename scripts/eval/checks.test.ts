import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  buildTranscriptMessages,
  checkGuard,
  checkOverall,
  guardCaseSchema,
  judgeCaseSchema,
} from "./checks";

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));

describe("fixtures", () => {
  it("are valid and have unique ids", () => {
    const guard = z.array(guardCaseSchema).parse(fixture("guard.json"));
    const judge = z.array(judgeCaseSchema).parse(fixture("judge.json"));
    for (const cases of [guard, judge]) {
      expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
    }
  });
});

describe("checkGuard", () => {
  const base = { id: "x", topic: "Food", content: "..." };

  it("passes when the action (and reason, if given) match", () => {
    expect(checkGuard({ ...base, expect: "accept" }, { action: "accept" }).pass).toBe(true);
    expect(
      checkGuard(
        { ...base, expect: "reject", reason: "injection" },
        { action: "reject", reason: "injection" },
      ).pass,
    ).toBe(true);
  });

  it("fails on the wrong action or the wrong reason", () => {
    expect(
      checkGuard({ ...base, expect: "reject" }, { action: "accept", offTopic: true }).pass,
    ).toBe(false);
    expect(
      checkGuard(
        { ...base, expect: "reject", reason: "injection" },
        { action: "reject", reason: "gibberish" },
      ),
    ).toEqual({ pass: false, detail: "expected reason injection, got reject (gibberish)" });
  });
});

describe("checkOverall", () => {
  it("includes both ends of the range", () => {
    expect(checkOverall([2, 5], 2).pass).toBe(true);
    expect(checkOverall([2, 5], 5).pass).toBe(true);
    expect(checkOverall([2, 5], 5.1).pass).toBe(false);
  });
});

describe("buildTranscriptMessages", () => {
  it("puts a tutor line before each student turn", () => {
    const messages = buildTranscriptMessages({
      id: "x",
      level: "beginner",
      topic: "Food",
      student: ["I like rice.", "Yes."],
      expectOverall: [0, 10],
    });
    expect(messages.map((m) => m.role)).toEqual(["assistant", "user", "assistant", "user"]);
    expect(messages[3]?.content).toBe("Yes.");
  });
});
