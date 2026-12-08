import { z } from "zod";
import { MESSAGE_MAX_LENGTH } from "@/config/limits";
import { isValidTimezone } from "@/lib/time/local-date";
import { evaluationDtoSchema } from "@/features/evaluation/evaluation.schemas";
import { DIFFICULTIES } from "./difficulty";
import { MODERATION_REASONS } from "./moderation-reasons";

// Shared by the API (input validation) and the client (response validation).

export const startSessionBodySchema = z.object({
  level: z.enum(DIFFICULTIES),
  timezone: z.string().max(64).refine(isValidTimezone, "Invalid IANA timezone"),
});

export const sessionStatusSchema = z.enum([
  "active",
  "evaluating",
  "completed",
  "evaluation_failed",
  "expired",
  "terminated",
]);

export const sessionDtoSchema = z.object({
  id: z.uuid(),
  level: z.enum(DIFFICULTIES),
  topic: z.object({ id: z.string(), title: z.string(), label: z.string() }),
  status: sessionStatusSchema,
  userTurns: z.number().int(),
  maxTurns: z.number().int(),
  rejectedCount: z.number().int(),
  localDate: z.string(),
  createdAt: z.iso.datetime(),
});

export const messageDtoSchema = z.object({
  id: z.uuid(),
  role: z.enum(["assistant", "user"]),
  content: z.string(),
  turn: z.number().int(),
  createdAt: z.iso.datetime(),
});

export const startSessionResponseSchema = z.object({
  session: sessionDtoSchema,
  messages: z.array(messageDtoSchema),
});

export const todayResponseSchema = z.object({
  state: z.union([z.literal("none"), sessionStatusSchema]),
  session: sessionDtoSchema.optional(),
  messages: z.array(messageDtoSchema).optional(),
  /** Present when the session is completed. */
  evaluation: evaluationDtoSchema.optional(),
  /** ISO instant when a new session can start; null when it can start now. */
  nextAvailableAt: z.iso.datetime().nullable(),
  /** Consecutive days with a finished conversation; only for logged-in users. */
  streak: z.number().int().nonnegative().optional(),
});

export const sendMessageBodySchema = z.object({
  content: z.string().max(MESSAGE_MAX_LENGTH * 2),
});

export const sendMessageResponseSchema = z.object({
  userMessage: messageDtoSchema,
  assistantMessage: messageDtoSchema,
  turnsLeft: z.number().int(),
  status: sessionStatusSchema,
});

/** `error.details` of a 422 MESSAGE_REJECTED. */
export const messageRejectedDetailsSchema = z.object({
  reason: z.enum(MODERATION_REASONS),
  rejectionsLeft: z.number().int(),
  status: sessionStatusSchema,
});

export type SessionDto = z.infer<typeof sessionDtoSchema>;
export type MessageDto = z.infer<typeof messageDtoSchema>;
export type StartSessionResponse = z.infer<typeof startSessionResponseSchema>;
export type TodayResponse = z.infer<typeof todayResponseSchema>;
export type SendMessageResponse = z.infer<typeof sendMessageResponseSchema>;
