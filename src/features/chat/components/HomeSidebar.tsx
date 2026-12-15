"use client";

import { useEffect, useState } from "react";
import { INTEREST_LABELS, type InterestId } from "@/config/interests";
import { fetchInterests } from "@/features/interests/api";
import { FlameIcon } from "@/features/session/components/FlameIcon";
import { streakDaysLabel } from "@/features/session/components/streak-copy";
import styles from "./HomeSidebar.module.css";

type HomeSidebarProps = {
  streak: number | undefined;
  onStreakClick: (() => void) | undefined;
  /** Opens the picker; it calls back with the saved selection so the card updates. */
  onEditInterests: (onSaved: (interestIds: InterestId[]) => void) => void;
};

function StarIcon() {
  return (
    <svg className={styles.star} viewBox="0 0 16 16" aria-hidden="true">
      <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6Z" />
    </svg>
  );
}

/**
 * Logged-in extras on the home screen: streak and favorite topics. A side panel next to the
 * column on wide screens, a compact row under the mascot otherwise, so the home stays short.
 */
export function HomeSidebar({ streak, onStreakClick, onEditInterests }: HomeSidebarProps) {
  // null while loading or if loading failed: the card then just offers the picker.
  const [interestIds, setInterestIds] = useState<InterestId[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchInterests()
      .then((data) => {
        if (!cancelled) setInterestIds(data.interestIds);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const count = interestIds?.length ?? 0;
  const edit = () => onEditInterests(setInterestIds);

  return (
    <aside className={styles.sidebar} aria-label="Seu progresso">
      {streak && onStreakClick ? (
        <button type="button" className={`${styles.card} ${styles.streak}`} onClick={onStreakClick}>
          <FlameIcon className={styles.flame} />
          <span className={styles.streakText}>
            <strong>{streak}</strong>
            <span className={styles.wide}> {streak === 1 ? "dia seguido" : "dias seguidos"}</span>
          </span>
          <span className="visually-hidden">
            ({streakDaysLabel(streak)} seguidos conversando, ver sequência)
          </span>
        </button>
      ) : null}

      <section className={`${styles.card} ${styles.topics}`} aria-labelledby="home-topics-title">
        <div className={styles.topicsHeader}>
          <h2 id="home-topics-title" className={styles.title}>
            <StarIcon />
            Seus temas
          </h2>
          <button type="button" className={styles.edit} onClick={edit}>
            {count === 0 ? "Escolher" : "Editar"}
            {count > 0 && <span className={styles.narrow}> ({count})</span>}
          </button>
        </div>
        <div className={styles.wide}>
          {count > 0 && interestIds ? (
            <ul className={styles.chips}>
              {interestIds.map((id) => (
                <li key={id}>{INTEREST_LABELS[id]}</li>
              ))}
            </ul>
          ) : (
            <p className={styles.hint}>
              Marque o que você curte e o professor puxa esses assuntos com mais frequência.
            </p>
          )}
        </div>
      </section>
    </aside>
  );
}
