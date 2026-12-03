import { sql } from "drizzle-orm";
import {
  check,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { EvaluationFeedback } from "@/features/evaluation/evaluation.schemas";
import { practiceSessions } from "./practice";

const score = () => integer().notNull();

export const evaluations = pgTable(
  "evaluations",
  {
    id: uuid().primaryKey().defaultRandom(),
    sessionId: uuid()
      .notNull()
      .unique("evaluations_session_id_unique")
      .references(() => practiceSessions.id, { onDelete: "cascade" }),
    grammar: score(),
    vocabulary: score(),
    coherence: score(),
    engagement: score(),
    spelling: score(),
    // Average of the five criteria, computed in code (never by the model).
    overall: numeric({ precision: 3, scale: 1, mode: "number" }).notNull(),
    feedback: jsonb().$type<EvaluationFeedback>().notNull(),
    judgeModel: text().notNull(),
    promptVersion: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "evaluations_scores_check",
      sql`${table.grammar} between 0 and 10 and ${table.vocabulary} between 0 and 10 and ${table.coherence} between 0 and 10 and ${table.engagement} between 0 and 10 and ${table.spelling} between 0 and 10`,
    ),
  ],
);

export type Evaluation = typeof evaluations.$inferSelect;
export type NewEvaluation = typeof evaluations.$inferInsert;
