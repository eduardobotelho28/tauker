"use client";

import { useCallback, useState, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { browserTimezone, fetchToday, sendMessage, startSession } from "@/features/session/api";
import { DIFFICULTY_LABELS, type Difficulty } from "@/features/session/difficulty";
import type { SessionDto, TodayResponse } from "@/features/session/session.schemas";
import { ApiError } from "@/lib/http/api-fetch";
import { apiErrorMessage, readRejection } from "../chat-messages";
import { ChatEmptyState } from "./ChatEmptyState";
import { Composer } from "./Composer";
import { Countdown } from "./Countdown";
import { MessageList } from "./MessageList";
import { Notice } from "./Notice";
import styles from "./ChatScreen.module.css";

type ChatScreenProps = {
  header: ReactNode;
  initialToday: TodayResponse;
};

type Alert = { tone: "warning" | "danger"; text: string; canRetry: boolean };

const FINAL_TEXT: Partial<Record<SessionDto["status"], string>> = {
  evaluating: "Conversa encerrada! A avaliação vem a seguir.",
  completed: "Sessão de hoje concluída.",
  evaluation_failed: "A conversa terminou, mas a avaliação falhou.",
  terminated:
    "Sessão encerrada: mensagens demais foram recusadas (idioma errado, texto sem sentido ou tentativa de mudar as regras). Ela fica sem nota.",
};

export function ChatScreen({ header, initialToday }: ChatScreenProps) {
  const [today, setToday] = useState(initialToday);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [alert, setAlert] = useState<Alert | null>(null);

  const refresh = useCallback(async () => {
    try {
      setToday(await fetchToday());
    } catch (error) {
      setAlert({ tone: "danger", text: apiErrorMessage(error), canRetry: false });
    }
  }, []);

  async function handleStart(difficulty: Difficulty) {
    setStarting(true);
    setAlert(null);
    try {
      const { session, messages } = await startSession(difficulty, browserTimezone());
      setToday({ state: "active", session, messages, nextAvailableAt: null });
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

  const session = today.session;
  if (today.state === "none" || today.state === "expired" || !session) {
    return (
      <AppShell header={header}>
        <ChatEmptyState
          onStart={handleStart}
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
      />
    </div>
  ) : (
    <div className={styles.footer}>
      {alertNotice}
      <Notice tone={today.state === "terminated" ? "danger" : "info"}>
        {FINAL_TEXT[today.state]}
        {today.nextAvailableAt && (
          <>
            {" "}
            Próxima sessão em <Countdown target={today.nextAvailableAt} onDone={refresh} />.
          </>
        )}
      </Notice>
    </div>
  );

  return (
    <AppShell header={header} footer={footer}>
      <SessionBar session={session} />
      <MessageList messages={today.messages ?? []} pending={pending} />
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
