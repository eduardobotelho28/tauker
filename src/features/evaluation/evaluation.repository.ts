import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { evaluations, type Evaluation, type NewEvaluation } from "@/lib/db/schema";

export async function findEvaluationBySessionId(sessionId: string): Promise<Evaluation | null> {
  const [row] = await getDb()
    .select()
    .from(evaluations)
    .where(eq(evaluations.sessionId, sessionId))
    .limit(1);
  return row ?? null;
}

/** Inserts once per session; a concurrent duplicate is ignored and the stored row returned. */
export async function insertEvaluation(values: NewEvaluation): Promise<Evaluation> {
  await getDb().insert(evaluations).values(values).onConflictDoNothing();
  const row = await findEvaluationBySessionId(values.sessionId);
  if (!row) throw new Error("Evaluation insert returned no row");
  return row;
}
