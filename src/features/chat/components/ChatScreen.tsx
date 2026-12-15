"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Mascot } from "@/components/brand/Mascot";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ResultCard } from "@/features/evaluation/components/ResultCard";
import {
  browserTimezone,
  fetchToday,
  requestEvaluation,
  sendMessage,
  startSession,
} from "@/features/session/api";
import { DIFFICULTY_LABELS, type Difficulty } from "@/features/session/difficulty";
import type { SessionDto, TodayResponse } from "@/features/session/session.schemas";
import { ApiError } from "@/lib/http/api-fetch";
import { useModal } from "@/features/app/ModalProvider";
import type { SessionUser } from "@/features/auth/auth-client";
import type { InterestId } from "@/config/interests";
import { apiErrorMessage, liveStatus, readRejection } from "../chat-messages";
import { ChatEmptyState } from "./ChatEmptyState";
import { Composer } from "./Composer";
import { Countdown } from "./Countdown";
import { MessageList } from "./MessageList";
import { Notice } from "./Notice";
import styles from "./ChatScreen.module.css";

type ChatScreenProps = {
  /** Gets the streak from today's state, which this screen owns and keeps fresh. */
  renderHeader: (streak: number | undefined) => ReactNode;
  initialToday: TodayResponse;
  isLoggedIn: boolean;
  /** Signing up or in from the invite modal hands the new user to the app root. */
  onAuthenticated: (user: SessionUser) => void;
};

/** Final states the student can leave to go back to the home screen. */
const FINISHED_STATES: ReadonlySet<TodayResponse["state"]> = new Set([
  "completed",
  "evaluation_failed",
  "terminated",
]);

type Alert = { tone: "warning" | "danger"; text: string; canRetry: boolean };

const FINAL_TEXT: Partial<Record<SessionDto["status"], string>> = {
  evaluating: "Conversa encerrada!",
  completed: "Sessão de hoje concluída.",
  evaluation_failed: "A conversa terminou, mas não conseguimos avaliar agora.",
  terminated:
    "Sessão encerrada: mensagens demais foram recusadas (idioma errado, texto sem sentido ou tentativa de mudar as regras). Ela fica sem nota.",
};

export function ChatScreen({
  renderHeader,
  initialToday,
  isLoggedIn,
  onAuthenticated,
}: ChatScreenProps) {
  const [today, setToday] = useState(initialToday);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [alert, setAlert] = useState<Alert | null>(null);
  // Set by the student's own actions in this page view, so focus only moves in response to them
  // (never on a reload).
  const [justStarted, setJustStarted] = useState(false);
  const [justEvaluated, setJustEvaluated] = useState(false);
  // A finished day opens on the home screen; the student can still reopen today's conversation.
  const [showHome, setShowHome] = useState(() => FINISHED_STATES.has(initialToday.state));
  const { openModal } = useModal();

  const refresh = useCallback(async () => {
    try {
      setToday(await fetchToday());
    } catch (error) {
      setAlert({ tone: "danger", text: apiErrorMessage(error), canRetry: false });
    }
  }, []);

  // Session id being evaluated: guards against double requests (re-renders, StrictMode).
  const evaluatingId = useRef<string | null>(null);

  const runEvaluation = useCallback(async (sessionId: string) => {
    try {
      const evaluation = await requestEvaluation(sessionId);
      setJustEvaluated(true);
      setToday((current) => ({
        ...current,
        state: "completed",
        session: current.session && { ...current.session, status: "completed" },
        evaluation,
      }));
    } catch (error) {
      setToday((current) => ({
        ...current,
        state: "evaluation_failed",
        session: current.session && { ...current.session, status: "evaluation_failed" },
      }));
      // EVALUATION_FAILED is explained by the final notice; other errors (429, network) get theirs.
      if (!(error instanceof ApiError && error.code === "EVALUATION_FAILED")) {
        setAlert({ tone: "danger", text: apiErrorMessage(error), canRetry: false });
      }
    } finally {
      evaluatingId.current = null;
    }
  }, []);

  // A session in "evaluating" (after the 5th turn or on reload) is evaluated automatically;
  // the endpoint is idempotent.
  const sessionId = today.session?.id;
  useEffect(() => {
    if (today.state !== "evaluating" || !sessionId || evaluatingId.current === sessionId) return;
    evaluatingId.current = sessionId;
    void runEvaluation(sessionId);
  }, [today.state, sessionId, runEvaluation]);

  function handleRetryEvaluation() {
    setAlert(null);
    setToday((current) => ({ ...current, state: "evaluating" }));
  }

  // Anonymous visitors first see an invite to sign up; declining starts the session as before.
  function handleStartClick(difficulty: Difficulty) {
    if (isLoggedIn) {
      void handleStart(difficulty);
      return;
    }
    openModal("invite", { onAuthenticated, onContinue: () => void handleStart(difficulty) });
  }

  async function handleStart(difficulty: Difficulty) {
    setStarting(true);
    setAlert(null);
    try {
      const { session, messages } = await startSession(difficulty, browserTimezone());
      setToday((current) => ({
        state: "active",
        session,
        messages,
        nextAvailableAt: null,
        streak: current.streak,
      }));
      setJustStarted(true);
      // A new session always plays in the chat, even if this page view opened on the home.
      setShowHome(false);
    } catch (error) {
      setAlert({ tone: "danger", text: apiErrorMessage(error), canRetry: false });
      if (error instanceof ApiError && error.code === "SESSION_ALREADY_TODAY") await refresh();
    } finally {
      setStarting(false);
    }
  }

  async function handleSend() {
    const session = today.session;
    const content = draft.trim();
    if (!session || pending) return;

    setPending(content);
    setDraft("");
    setAlert(null);
    try {
      const result = await sendMessage(session.id, content);
      setToday((current) => ({
        ...current,
        state: result.status,
        session: current.session && {
          ...current.session,
          status: result.status,
          userTurns: current.session.maxTurns - result.turnsLeft,
        },
        messages: [...(current.messages ?? []), result.userMessage, result.assistantMessage],
      }));
      // The conversation ended: reload to get when the next session opens.
      if (result.status !== "active") await refresh();
    } catch (error) {
      // Nothing was saved: give the text back so the student can edit or resend it.
      setDraft(content);
      const rejection = readRejection(error);
      if (rejection) {
        setAlert({ tone: "warning", text: rejection.message, canRetry: false });
        if (rejection.terminated) await refresh();
      } else if (error instanceof ApiError && error.code === "SESSION_NOT_ACTIVE") {
        await refresh();
      } else {
        setAlert({ tone: "danger", text: apiErrorMessage(error), canRetry: true });
      }
    } finally {
      setPending(null);
    }
  }

  const alertNotice = alert && (
    <Notice
      tone={alert.tone}
      action={
        alert.canRetry && (
          <Button variant="ghost" onClick={handleSend} disabled={Boolean(pending)}>
            Tentar de novo
          </Button>
        )
      }
    >
      {alert.text}
    </Notice>
  );

  const header = renderHeader(today.streak);
  const session = today.session;
  const finished = FINISHED_STATES.has(today.state);
  const streak = today.streak;
  const onEditInterests = isLoggedIn
    ? (onSaved: (interestIds: InterestId[]) => void) => openModal("interests", { onSaved })
    : undefined;
  const onStreakClick = streak ? () => openModal("streak", { days: streak }) : undefined;

  if (finished && showHome) {
    return (
      <AppShell header={header}>
        <ChatEmptyState
          // Only while a new session is still blocked (always, unless the dev flag lifts the limit).
          doneToday={today.nextAvailableAt !== null}
          onShowToday={() => setShowHome(false)}
          streak={streak}
          onStreakClick={onStreakClick}
          onEditInterests={onEditInterests}
          onStart={handleStartClick}
          starting={starting}
          availableAt={today.nextAvailableAt}
          onAvailable={refresh}
          notice={alertNotice}
        />
      </AppShell>
    );
  }

  if (today.state === "none" || today.state === "expired" || !session) {
    return (
      <AppShell header={header}>
        <ChatEmptyState
          streak={streak}
          onStreakClick={onStreakClick}
          onEditInterests={onEditInterests}
          onStart={handleStartClick}
          starting={starting}
          availableAt={today.nextAvailableAt}
          onAvailable={refresh}
          notice={
            <>
              {today.state === "expired" && (
                <Notice>
                  Sua última sessão expirou antes de terminar, então ficou sem nota. Bora de novo?
                </Notice>
              )}
              {alertNotice}
            </>
          }
        />
      </AppShell>
    );
  }

  const active = today.state === "active";
  const footer = active ? (
    <div className={styles.footer}>
      {alertNotice}
      <Composer
        value={draft}
        onChange={setDraft}
        onSubmit={handleSend}
        sending={Boolean(pending)}
        autoFocus={justStarted}
      />
    </div>
  ) : (
    <div className={styles.footer}>
      {alertNotice}
      <Notice
        tone={
          today.state === "terminated" || today.state === "evaluation_failed" ? "danger" : "info"
        }
        action={
          (today.state === "evaluation_failed" || finished) && (
            <div className={styles.finalActions}>
              {today.state === "evaluation_failed" && (
                <Button variant="ghost" onClick={handleRetryEvaluation}>
                  Tentar avaliar novamente
                </Button>
              )}
              {finished && (
                <Button variant="ghost" onClick={() => setShowHome(true)}>
                  Voltar ao início
                </Button>
              )}
            </div>
          )
        }
      >
        {FINAL_TEXT[today.state]}
        {today.nextAvailableAt && (
          <>
            {" "}
            Próxima sessão <Countdown target={today.nextAvailableAt} onDone={refresh} />.
          </>
        )}
      </Notice>
    </div>
  );

  return (
    <AppShell header={header} footer={footer}>
      <h1 className="visually-hidden">Conversa de hoje</h1>
      <p className="visually-hidden" role="status">
        {liveStatus(today)}
      </p>
      <SessionBar session={session} />
      <MessageList messages={today.messages ?? []} pending={pending} />
      {today.state === "evaluating" && (
        <div className={styles.evaluating}>
          <Mascot size={40} state="thinking" />
          <p>Seu professor está avaliando…</p>
        </div>
      )}
      {today.state === "completed" && today.evaluation && (
        <ResultCard
          evaluation={today.evaluation}
          isLoggedIn={isLoggedIn}
          focusOnMount={justEvaluated}
        />
      )}
    </AppShell>
  );
}

function SessionBar({ session }: { session: SessionDto }) {
  return (
    <div className={styles.bar}>
      <div className={styles.topic}>
        <p className={styles.topicTitle} lang="en">
          {session.topic.title}
        </p>
        <p className={styles.topicLabel}>{session.topic.label}</p>
      </div>
      <div className={styles.meta}>
        <Badge>{DIFFICULTY_LABELS[session.level]}</Badge>
        <Badge tone="primary">
          <span className="visually-hidden">Turno </span>
          {session.userTurns}/{session.maxTurns}
        </Badge>
      </div>
    </div>
  );
}
