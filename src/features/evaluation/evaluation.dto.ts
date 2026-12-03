import type { Evaluation } from "@/lib/db/schema";
import type { EvaluationDto } from "./evaluation.schemas";

export function toEvaluationDto(evaluation: Evaluation): EvaluationDto {
  return {
    scores: {
      grammar: evaluation.grammar,
      vocabulary: evaluation.vocabulary,
      coherence: evaluation.coherence,
      engagement: evaluation.engagement,
      spelling: evaluation.spelling,
    },
    overall: evaluation.overall,
    feedback: evaluation.feedback,
    createdAt: evaluation.createdAt.toISOString(),
  };
}
