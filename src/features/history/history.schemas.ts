import { z } from "zod";
import { DIFFICULTIES } from "@/features/session/difficulty";
import { evaluationDtoSchema } from "@/features/evaluation/evaluation.schemas";
import {
  messageDtoSchema,
  sessionDtoSchema,
  sessionStatusSchema,
} from "@/features/session/session.schemas";

// Shared by the API and the client (response validation).

export const historyItemSchema = z.object({
  id: z.uuid(),
  localDate: z.string(),
  createdAt: z.iso.datetime(),
  topic: z.object({ id: z.string(), title: z.string(), label: z.string() }),
  level: z.enum(DIFFICULTIES),
  status: sessionStatusSchema,
  /** Null when the session has no grade (expired, terminated, failed or not finished). */
  overall: z.number().nullable(),
});

export const historyListResponseSchema = z.object({ items: z.array(historyItemSchema) });

export const historyDetailResponseSchema = z.object({
  session: sessionDtoSchema,
  messages: z.array(messageDtoSchema),
  evaluation: evaluationDtoSchema.nullable(),
});

export type HistoryItem = z.infer<typeof historyItemSchema>;
export type HistoryListResponse = z.infer<typeof historyListResponseSchema>;
export type HistoryDetailResponse = z.infer<typeof historyDetailResponseSchema>;
