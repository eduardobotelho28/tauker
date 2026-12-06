import { apiFetch } from "@/lib/http/api-fetch";
import { historyDetailResponseSchema, historyListResponseSchema } from "./history.schemas";

export function fetchHistory() {
  return apiFetch("/api/history", historyListResponseSchema);
}

export function fetchHistoryDetail(sessionId: string) {
  return apiFetch(`/api/history/${sessionId}`, historyDetailResponseSchema);
}
