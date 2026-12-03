import { describe, expect, it } from "vitest";
import { computeOverall, filterCorrections, scoreTone } from "./evaluation.rules";

const scores = (
  grammar: number,
  vocabulary: number,
  coherence: number,
  engagement: number,
  spelling: number,
) => ({
  grammar,
  vocabulary,
  coherence,
  engagement,
  spelling,
});

describe("computeOverall", () => {
  it.each([
    [scores(10, 10, 10, 10, 10), 10],
    [scores(0, 0, 0, 0, 0), 0],
    [scores(7, 6, 8, 9, 7), 7.4],
    [scores(7, 7, 7, 7, 8), 7.2],
    [scores(8, 8, 8, 8, 7), 7.8],
    [scores(5, 6, 6, 6, 6), 5.8],
  ])("averages %o to %d", (input, expected) => {
    expect(computeOverall(input)).toBe(expected);
  });
});

describe("scoreTone", () => {
  it.each([
    [10, "good"],
    [8, "good"],
    [7.9, "medium"],
    [5, "medium"],
    [4.9, "low"],
    [0, "low"],
  ] as const)("%d is %s", (score, tone) => {
    expect(scoreTone(score)).toBe(tone);
  });
});

describe("filterCorrections", () => {
  const correction = (original: string) => ({ original, corrected: "x", explanation: "y" });
  const student = ["I have 20 years and I  live in Recife.", "Yesterday I go to the beach."];

  it("keeps corrections quoting the student, ignoring case and spacing", () => {
    const kept = filterCorrections(
      [correction("I have 20 years"), correction("i live   in recife"), correction("I go to")],
      student,
    );
    expect(kept.map((c) => c.original)).toEqual([
      "I have 20 years",
      "i live   in recife",
      "I go to",
    ]);
  });

  it("drops corrections the student never wrote", () => {
    expect(filterCorrections([correction("She don't like it"), correction("  ")], student)).toEqual(
      [],
    );
  });
});
