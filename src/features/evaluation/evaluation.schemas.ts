import { z } from "zod";

// Limits keep the judge's text short enough for the result card and the database.
export const MAX_CORRECTIONS = 6;
const SHORT_TEXT = 300;

export const correctionSchema = z.object({
  /** Exact excerpt of the student's message. */
  original: z.string().min(1).max(SHORT_TEXT),
  corrected: z.string().min(1).max(SHORT_TEXT),
  /** pt-BR. */
  explanation: z.string().min(1).max(SHORT_TEXT),
});

export const evaluationFeedbackSchema = z.object({
  corrections: z.array(correctionSchema).max(MAX_CORRECTIONS),
  strengths: z.array(z.string().min(1).max(SHORT_TEXT)).min(1).max(3),
  improvements: z.array(z.string().min(1).max(SHORT_TEXT)).min(1).max(3),
  summary: z.string().min(1).max(600),
});

export const CRITERIA = ["grammar", "vocabulary", "coherence", "engagement", "spelling"] as const;

export type Criterion = (typeof CRITERIA)[number];
export type Correction = z.infer<typeof correctionSchema>;
export type EvaluationFeedback = z.infer<typeof evaluationFeedbackSchema>;
export type Scores = Record<Criterion, number>;

const scoreSchema = z.int().min(0).max(10);

export const scoresSchema = z.object({
  grammar: scoreSchema,
  vocabulary: scoreSchema,
  coherence: scoreSchema,
  engagement: scoreSchema,
  spelling: scoreSchema,
});

export const evaluationDtoSchema = z.object({
  scores: scoresSchema,
  overall: z.number().min(0).max(10),
  feedback: evaluationFeedbackSchema,
  createdAt: z.iso.datetime(),
});

export type EvaluationDto = z.infer<typeof evaluationDtoSchema>;

export const CRITERION_LABELS: Record<Criterion, string> = {
  grammar: "Gramática",
  vocabulary: "Vocabulário",
  coherence: "Coerência",
  engagement: "Engajamento",
  spelling: "Ortografia",
};
