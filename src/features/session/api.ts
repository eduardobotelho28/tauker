import { evaluationDtoSchema } from "@/features/evaluation/evaluation.schemas";
import { apiFetch } from "@/lib/http/api-fetch";
import type { Difficulty } from "./difficulty";
import {
  sendMessageResponseSchema,
  startSessionResponseSchema,
  todayResponseSchema,
} from "./session.schemas";

export function fetchToday() {
  return apiFetch("/api/sessions/today", todayResponseSchema);
}

export function startSession(level: Difficulty, timezone: string) {
  return apiFetch("/api/sessions", startSessionResponseSchema, {
    method: "POST",
    body: { level, timezone },
  });
}

export function sendMessage(sessionId: string, content: string) {
  return apiFetch(`/api/sessions/${sessionId}/messages`, sendMessageResponseSchema, {
    method: "POST",
    body: { content },
  });
}

export function browserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function requestEvaluation(sessionId: string) {
  return apiFetch(`/api/sessions/${sessionId}/evaluation`, evaluationDtoSchema, { method: "POST" });
}
