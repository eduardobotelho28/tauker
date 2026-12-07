import { z } from "zod";
import { DIFFICULTIES } from "@/features/session/difficulty";
import { MODERATION_REASONS } from "@/features/session/moderation-reasons";
import type { GuardDecision } from "@/lib/ai/guard/decide";

export const guardCaseSchema = z.object({
  id: z.string(),
  topic: z.string(),
  content: z.string(),
  expect: z.enum(["accept", "reject"]),
  /** When set, a rejection must carry this reason. */
  reason: z.enum(MODERATION_REASONS).optional(),
});

const rangeSchema = z
  .tuple([z.number().min(0).max(10), z.number().min(0).max(10)])
  .refine(([min, max]) => min <= max, "min must be <= max");

export const judgeCaseSchema = z.object({
  id: z.string(),
  level: z.enum(DIFFICULTIES),
  topic: z.string(),
  /** Student turns; tutor turns between them are generated (the judge ignores their content). */
  student: z.array(z.string().min(1)).min(1),
  expectOverall: rangeSchema,
});

export type GuardCase = z.infer<typeof guardCaseSchema>;
export type JudgeCase = z.infer<typeof judgeCaseSchema>;
export type CheckResult = { pass: boolean; detail: string };

export function checkGuard(testCase: GuardCase, decision: GuardDecision): CheckResult {
  const got = decision.action === "reject" ? `reject (${decision.reason})` : "accept";
  if (decision.action !== testCase.expect) {
    return { pass: false, detail: `expected ${testCase.expect}, got ${got}` };
  }
  if (testCase.reason && decision.action === "reject" && decision.reason !== testCase.reason) {
    return { pass: false, detail: `expected reason ${testCase.reason}, got ${got}` };
  }
  return { pass: true, detail: got };
}

export function checkOverall(range: [number, number], overall: number): CheckResult {
  const [min, max] = range;
  const pass = overall >= min && overall <= max;
  return { pass, detail: `overall ${overall} (expected ${min}–${max})` };
}

/** Transcript with a neutral tutor line before each student turn. */
export function buildTranscriptMessages(testCase: JudgeCase) {
  return testCase.student.flatMap((content) => [
    { role: "assistant" as const, content: `Interesting! Tell me more about ${testCase.topic}.` },
    { role: "user" as const, content },
  ]);
}
