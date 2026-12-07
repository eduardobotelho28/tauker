import { ApiError } from "@/lib/http/api-fetch";
import type { ErrorCode } from "@/lib/http/error-codes";
import type { MODERATION_REASONS } from "@/features/session/moderation-reasons";
import {
  messageRejectedDetailsSchema,
  type TodayResponse,
} from "@/features/session/session.schemas";

type ModerationReason = (typeof MODERATION_REASONS)[number];

// Every API error code has a pt-BR message: Record<ErrorCode, …> makes a new code fail typecheck.
const ERROR_MESSAGES: Record<ErrorCode, string> = {
  RATE_LIMITED: "Muitas mensagens seguidas. Espere um pouco e tente de novo.",
  SESSION_NOT_FOUND: "Não encontramos essa sessão. Recarregue a página.",
  SESSION_ALREADY_TODAY: "Você já fez a sessão de hoje. Volte amanhã!",
  SESSION_NOT_ACTIVE: "Essa sessão não aceita mais mensagens.",
  MESSAGE_REJECTED: "Sua mensagem não foi aceita. Revise e tente de novo.",
  VALIDATION_ERROR: "Algo não está certo no que foi enviado. Revise e tente de novo.",
  UNAUTHORIZED: "Entre na sua conta para continuar.",
  AI_UNAVAILABLE: "O professor está indisponível agora. Tente de novo em instantes.",
  EVALUATION_FAILED: "Não foi possível avaliar agora. Tente de novo.",
  INTERNAL_ERROR: "Algo deu errado. Confira sua conexão e tente de novo.",
};

const REJECTION_REASONS: Record<ModerationReason, string> = {
  too_short: "a mensagem ficou curta demais.",
  too_long: "a mensagem passou do limite de caracteres.",
  repetition: "tem caracteres repetidos demais.",
  spam: "tem links demais.",
  wrong_language: "ela precisa ser em inglês. Essa é a ideia do treino!",
  gibberish: "não deu para entender. Tente escrever uma frase de verdade.",
  injection: "ela parece tentar mudar as regras da conversa.",
  abusive: "vamos manter a conversa respeitosa.",
};

export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return ERROR_MESSAGES.INTERNAL_ERROR;
  if (error.code === "RATE_LIMITED" && error.retryAfter) {
    return `Muitas mensagens seguidas. Espere ${error.retryAfter}s e tente de novo.`;
  }
  return ERROR_MESSAGES[error.code];
}

export type Rejection = { message: string; terminated: boolean };

/** Reads a 422 MESSAGE_REJECTED; null for any other error. */
export function readRejection(error: unknown): Rejection | null {
  if (!(error instanceof ApiError) || error.code !== "MESSAGE_REJECTED") return null;
  const details = messageRejectedDetailsSchema.safeParse(error.details);
  if (!details.success) return { message: ERROR_MESSAGES.MESSAGE_REJECTED, terminated: false };

  const { reason, rejectionsLeft, status } = details.data;
  const base = `Mensagem não aceita: ${REJECTION_REASONS[reason]}`;
  if (status === "terminated") return { message: base, terminated: true };
  const left = rejectionsLeft === 1 ? "Resta 1 tentativa" : `Restam ${rejectionsLeft} tentativas`;
  return { message: `${base} ${left} antes de a sessão ser encerrada.`, terminated: false };
}

/** Text for the screen-reader live region: announces the evaluation and the grade. */
export function liveStatus(today: TodayResponse): string {
  if (today.state === "evaluating") return "Conversa encerrada. Seu professor está avaliando…";
  if (today.state === "completed" && today.evaluation) {
    const overall = today.evaluation.overall.toLocaleString("pt-BR", { minimumFractionDigits: 1 });
    return `Avaliação pronta. Nota geral ${overall} de 10.`;
  }
  return "";
}
