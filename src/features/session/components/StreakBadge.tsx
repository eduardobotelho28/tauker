import { FlameIcon } from "./FlameIcon";
import { streakDaysLabel } from "./streak-copy";
import styles from "./StreakBadge.module.css";

type StreakBadgeProps = {
  days: number;
  onClick: () => void;
};

export function StreakBadge({ days, onClick }: StreakBadgeProps) {
  return (
    <button type="button" className={styles.badge} onClick={onClick}>
      <FlameIcon className={styles.icon} />
      <span className={styles.count}>{days}</span>
      {/* The short form keeps the header within 360px; screen readers always get the full text. */}
      <span className={styles.text}>{days === 1 ? "dia conversando!" : "dias conversando!"}</span>
      <span className="visually-hidden">
        {" "}
        ({streakDaysLabel(days)} seguidos conversando, ver sequência)
      </span>
    </button>
  );
}
