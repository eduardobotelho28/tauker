"use client";

import { useCallback, useEffect, useState } from "react";
import { Mascot } from "@/components/brand/Mascot";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MessageList } from "@/features/chat/components/MessageList";
import { Notice } from "@/features/chat/components/Notice";
import { apiErrorMessage } from "@/features/chat/chat-messages";
import { ResultCard } from "@/features/evaluation/components/ResultCard";
import { scoreTone } from "@/features/evaluation/evaluation.rules";
import { DIFFICULTY_LABELS } from "@/features/session/difficulty";
import { fetchHistory, fetchHistoryDetail } from "../api";
import {
  formatLocalDate,
  formatOverall,
  historyItemLabel,
  noGradeExplanation,
  noGradeLabel,
} from "../history-format";
import type { HistoryDetailResponse, HistoryItem } from "../history.schemas";
import styles from "./HistoryModal.module.css";

type Load<T> =
  { state: "loading" } | { state: "error"; message: string } | { state: "ok"; data: T };

const TONE_TO_BADGE = { good: "accent", medium: "warning", low: "danger" } as const;

/** Runs `load` on mount and whenever `reload` is called. */
function useLoad<T>(load: () => Promise<T>) {
  const [result, setResult] = useState<Load<T>>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load().then(
      (data) => !cancelled && setResult({ state: "ok", data }),
      (error: unknown) =>
        !cancelled && setResult({ state: "error", message: apiErrorMessage(error) }),
    );
    return () => {
      cancelled = true;
    };
  }, [load, attempt]);

  const reload = useCallback(() => {
    setResult({ state: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  return { result, reload };
}

function Loading({ text }: { text: string }) {
  return (
    <div className={styles.loading} role="status">
      <Mascot size={40} state="thinking" />
      <p>{text}</p>
    </div>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Notice
      tone="danger"
      action={
        <Button variant="ghost" onClick={onRetry}>
          Tentar de novo
        </Button>
      }
    >
      {message}
    </Notice>
  );
}

/** Body of the "Histórico" modal: the list, or one session's detail. */
export function HistoryModal() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The row to focus when coming back from a detail, so keyboard users keep their place.
  const [returnToId, setReturnToId] = useState<string | null>(null);

  if (selectedId) {
    const back = () => {
      setReturnToId(selectedId);
      setSelectedId(null);
    };
    return <HistoryDetail sessionId={selectedId} onBack={back} />;
  }
  return <HistoryList onSelect={setSelectedId} focusId={returnToId} />;
}

function HistoryList({
  onSelect,
  focusId,
}: {
  onSelect: (id: string) => void;
  focusId: string | null;
}) {
  const { result, reload } = useLoad(fetchHistory);

  if (result.state === "loading") return <Loading text="Carregando seu histórico…" />;
  if (result.state === "error") return <LoadError message={result.message} onRetry={reload} />;

  const { items } = result.data;
  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <Mascot size={56} />
        <p>Você ainda não tem sessões. Sua primeira conversa vai aparecer aqui!</p>
      </div>
    );
  }

  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            className={styles.item}
            onClick={() => onSelect(item.id)}
            aria-label={historyItemLabel(item)}
            autoFocus={item.id === focusId}
          >
            <span className={styles.itemMain}>
              <span className={styles.itemTopic}>{item.topic.label}</span>
              <span className={styles.itemDate}>{formatLocalDate(item.localDate)}</span>
            </span>
            <Badge>{DIFFICULTY_LABELS[item.level]}</Badge>
            <Grade item={item} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Grade({ item }: { item: HistoryItem }) {
  if (item.overall === null) return <Badge>{noGradeLabel(item.status)}</Badge>;
  return <Badge tone={TONE_TO_BADGE[scoreTone(item.overall)]}>{formatOverall(item.overall)}</Badge>;
}

function HistoryDetail({ sessionId, onBack }: { sessionId: string; onBack: () => void }) {
  const load = useCallback(() => fetchHistoryDetail(sessionId), [sessionId]);
  const { result, reload } = useLoad(load);

  return (
    <div className={styles.detail}>
      {/* autoFocus: keyboard users land on the way back after opening a session. */}
      <Button variant="ghost" onClick={onBack} autoFocus className={styles.back}>
        ← Voltar para a lista
      </Button>
      {result.state === "loading" && <Loading text="Carregando a sessão…" />}
      {result.state === "error" && <LoadError message={result.message} onRetry={reload} />}
      {result.state === "ok" && <DetailBody detail={result.data} />}
    </div>
  );
}

function DetailBody({ detail }: { detail: HistoryDetailResponse }) {
  const { session, messages, evaluation } = detail;
  return (
    <>
      <div className={styles.detailHeader}>
        <p className={styles.itemTopic}>
          <span lang="en">{session.topic.title}</span> · {session.topic.label}
        </p>
        <p className={styles.itemDate}>
          {formatLocalDate(session.localDate)} · {DIFFICULTY_LABELS[session.level]}
        </p>
      </div>
      <MessageList messages={messages} pending={null} autoScroll={false} />
      {evaluation ? (
        <ResultCard evaluation={evaluation} isLoggedIn />
      ) : (
        <Notice>{noGradeExplanation(session.status)}</Notice>
      )}
    </>
  );
}
