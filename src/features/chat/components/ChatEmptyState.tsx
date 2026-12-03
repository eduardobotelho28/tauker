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
import { Countdown } from "./Countdown";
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
};

export function ChatEmptyState({
  onStart,
  starting,
  availableAt,
  onAvailable,
  notice,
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
      <Mascot size={96} />
      <div className={styles.text}>
        <h1 id="empty-title" className={styles.title}>
          Bora praticar inglês?
        </h1>
        <p className={styles.lead}>
          Uma conversa curta por dia. Você escolhe o nível, eu puxo o assunto e, no fim, você recebe
          nota e dicas em português.
        </p>
      </div>
      {notice}
      <div className={styles.controls}>
        <SegmentedControl
          label="Dificuldade"
          options={difficultyOptions}
          value={difficulty}
          onChange={handleDifficultyChange}
        />
        {availableAt ? (
          <p className={styles.wait}>
            Próxima sessão em <Countdown target={availableAt} onDone={onAvailable} />
          </p>
        ) : (
          <Button loading={starting} onClick={() => onStart(difficulty)}>
            Iniciar sessão de hoje
          </Button>
        )}
      </div>
    </section>
  );
}
