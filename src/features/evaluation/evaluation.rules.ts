import { CRITERIA, type Correction, type Scores } from "./evaluation.schemas";

/** Average of the five criteria with one decimal. Computed here, never by the model. */
export function computeOverall(scores: Scores): number {
  const sum = CRITERIA.reduce((total, criterion) => total + scores[criterion], 0);
  // Round on integers (sum * 10 / count) to avoid float drift like 7.15 → 7.1.
  return Math.round((sum * 10) / CRITERIA.length) / 10;
}

export type ScoreTone = "good" | "medium" | "low";

export function scoreTone(score: number): ScoreTone {
  if (score >= 8) return "good";
  if (score >= 5) return "medium";
  return "low";
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Drops corrections whose `original` the student never wrote (the model made it up). */
export function filterCorrections(
  corrections: Correction[],
  studentMessages: string[],
): Correction[] {
  const written = studentMessages.map(normalize);
  return corrections.filter((correction) => {
    const original = normalize(correction.original);
    return original.length > 0 && written.some((message) => message.includes(original));
  });
}
