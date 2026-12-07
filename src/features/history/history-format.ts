import { DIFFICULTY_LABELS } from "@/features/session/difficulty";
import type { SessionDto } from "@/features/session/session.schemas";
import type { HistoryItem } from "./history.schemas";

/** "2026-12-03" → "3 de dez. de 2026". The date is already the student's local day. */
export function formatLocalDate(localDate: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${localDate}T12:00:00Z`),
  );
}

/** What to show instead of a grade when the session has none. */
export function noGradeLabel(status: SessionDto["status"]): string {
  if (status === "expired") return "Expirada";
  if (status === "active" || status === "evaluating") return "Em andamento";
  return "Sem nota";
}

/** Why the detail has no result card. */
export function noGradeExplanation(status: SessionDto["status"]): string {
  switch (status) {
    case "expired":
      return "O dia virou antes da conversa terminar, então a sessão expirou sem nota.";
    case "terminated":
      return "A sessão foi encerrada porque mensagens demais foram recusadas. Ela ficou sem nota.";
    case "evaluation_failed":
      return "A conversa terminou, mas não foi possível avaliá-la, então ela ficou sem nota.";
    default:
      return "Essa sessão ainda está em andamento.";
  }
}

export function formatOverall(overall: number): string {
  return overall.toLocaleString("pt-BR", { minimumFractionDigits: 1 });
}

/** Accessible name of a list row: the visual parts read as one run-on string otherwise. */
export function historyItemLabel(item: HistoryItem): string {
  const grade =
    item.overall === null ? noGradeLabel(item.status) : `nota ${formatOverall(item.overall)}`;
  return [
    item.topic.label,
    formatLocalDate(item.localDate),
    DIFFICULTY_LABELS[item.level],
    grade,
  ].join(", ");
}
