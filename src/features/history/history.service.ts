import "server-only";
import { HISTORY_SIZE } from "@/config/limits";
import { toEvaluationDto } from "@/features/evaluation/evaluation.dto";
import { findEvaluationBySessionId } from "@/features/evaluation/evaluation.repository";
import * as sessionRepo from "@/features/session/session.repository";
import { resolveStatus } from "@/features/session/session.rules";
import { toMessageDto, toSessionDto } from "@/features/session/session.service";
import type { PracticeSession } from "@/lib/db/schema";
import type { Requester } from "@/lib/identity/requester";
import { getLocalDate } from "@/lib/time/local-date";
import * as repo from "./history.repository";
import type { HistoryDetailResponse, HistoryListResponse } from "./history.schemas";

export type HistoryListResult =
  { ok: true; data: HistoryListResponse } | { ok: false; error: "unauthorized" };

export type HistoryDetailResult =
  { ok: true; data: HistoryDetailResponse } | { ok: false; error: "unauthorized" | "not_found" };

/** Read-only view of the status: an active session from a past day shows as expired. */
function currentStatus(session: PracticeSession, now: Date) {
  return resolveStatus(session, getLocalDate(now, session.timezone));
}

/** Anonymous visitors have no history. */
export async function listHistory({
  requester,
  now,
}: {
  requester: Requester;
  now: Date;
}): Promise<HistoryListResult> {
  if (requester.kind !== "user") return { ok: false, error: "unauthorized" };

  const rows = await repo.listUserSessions(requester.userId, HISTORY_SIZE);
  const items = rows.map(({ session, overall }) => {
    const dto = toSessionDto(session, currentStatus(session, now));
    return {
      id: dto.id,
      localDate: dto.localDate,
      createdAt: dto.createdAt,
      topic: dto.topic,
      level: dto.level,
      status: dto.status,
      overall,
    };
  });
  return { ok: true, data: { items } };
}

export async function getHistoryDetail({
  requester,
  sessionId,
  now,
}: {
  requester: Requester;
  sessionId: string;
  now: Date;
}): Promise<HistoryDetailResult> {
  if (requester.kind !== "user") return { ok: false, error: "unauthorized" };

  const session = await sessionRepo.findSessionById(sessionId);
  if (!session || session.userId !== requester.userId) return { ok: false, error: "not_found" };

  const [messages, evaluation] = await Promise.all([
    sessionRepo.listMessages(session.id),
    findEvaluationBySessionId(session.id),
  ]);
  return {
    ok: true,
    data: {
      session: toSessionDto(session, currentStatus(session, now)),
      messages: messages.map(toMessageDto),
      evaluation: evaluation ? toEvaluationDto(evaluation) : null,
    },
  };
}
