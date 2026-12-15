"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Mascot } from "@/components/brand/Mascot";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  loadDifficulty,
  saveDifficulty,
  type Difficulty,
} from "@/features/session/difficulty";
import { StreakBadge } from "@/features/session/components/StreakBadge";
import { Countdown } from "./Countdown";
import { HomeSidebar } from "./HomeSidebar";
import type { InterestId } from "@/config/interests";
import { DemoChat } from "./DemoChat";
import { MascotGreeting } from "./MascotGreeting";
import styles from "./ChatEmptyState.module.css";

const difficultyOptions = DIFFICULTIES.map((value) => ({
  value,
  label: DIFFICULTY_LABELS[value],
}));

function subscribeToNothing() {
  return () => {};
}

type ChatEmptyStateProps = {
  onStart: (difficulty: Difficulty) => void;
  starting: boolean;
  /** When set, a new session is not allowed yet: shows a countdown instead of the button. */
  availableAt: string | null;
  onAvailable: () => void;
  /** Shown above the controls (e.g. yesterday's session expired, or a start error). */
  notice?: ReactNode;
  /** Today's conversation is over: invite the student back tomorrow instead of offering a start. */
  doneToday?: boolean;
  /** Reopens today's conversation (with the result); only used with `doneToday`. */
  onShowToday?: () => void;
  /** Logged-in streak; the badge shows when it's at least 1. */
  streak?: number;
  onStreakClick?: () => void;
  /** Logged-in only: opens the favorite topics picker (and shows the home sidebar). */
  onEditInterests?: (onSaved: (interestIds: InterestId[]) => void) => void;
};

export function ChatEmptyState({
  onStart,
  starting,
  availableAt,
  onAvailable,
  notice,
  doneToday = false,
  onShowToday,
  streak,
  onStreakClick,
  onEditInterests,
}: ChatEmptyStateProps) {
  // The stored value is read only in the browser (server snapshot = default), avoiding a
  // hydration mismatch. The user's pick lives in state so the UI updates even if storage is blocked.
  const storedDifficulty = useSyncExternalStore(
    subscribeToNothing,
    () => loadDifficulty(window.localStorage),
    () => DEFAULT_DIFFICULTY,
  );
  const [pickedDifficulty, setPickedDifficulty] = useState<Difficulty | null>(null);
  const difficulty = pickedDifficulty ?? storedDifficulty;

  function handleDifficultyChange(value: Difficulty) {
    setPickedDifficulty(value);
    saveDifficulty(window.localStorage, value);
  }

  return (
    <section className={styles.empty} aria-labelledby="empty-title">
      <MascotGreeting />
      {onEditInterests ? (
        <HomeSidebar
          streak={streak}
          onStreakClick={onStreakClick}
          onEditInterests={onEditInterests}
        />
      ) : streak && onStreakClick ? (
        <StreakBadge days={streak} onClick={onStreakClick} />
      ) : null}
      <div className={styles.text}>
        <h1 id="empty-title" className={styles.title}>
          {doneToday ? "Missão de hoje cumprida!" : "Bora praticar inglês?"}
        </h1>
        <p className={styles.lead}>
          {doneToday
            ? "Você já conversou hoje. Volte amanhã para a próxima conversa e manter o ritmo!"
            : "Uma conversa curta por dia. Você escolhe o nível, eu puxo o assunto e, no fim, você recebe nota e dicas em português."}
        </p>
      </div>
      <DemoChat />
      {notice}
      {doneToday ? (
        <div className={styles.controls}>
          {availableAt && (
            <p className={styles.wait}>
              Próxima sessão <Countdown target={availableAt} onDone={onAvailable} />
            </p>
          )}
          <Button variant="ghost" onClick={onShowToday}>
            Ver conversa de hoje
          </Button>
        </div>
      ) : (
        <div className={styles.controls}>
          <SegmentedControl
            label="Dificuldade"
            options={difficultyOptions}
            value={difficulty}
            onChange={handleDifficultyChange}
          />
          {availableAt ? (
            <p className={styles.wait}>
              Próxima sessão <Countdown target={availableAt} onDone={onAvailable} />
            </p>
          ) : (
            <>
              {starting && (
                <p className={styles.starting} role="status">
                  <Mascot size={24} state="thinking" />
                  Preparando sua conversa…
                </p>
              )}
              <Button loading={starting} onClick={() => onStart(difficulty)}>
                Iniciar sessão de hoje
              </Button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
