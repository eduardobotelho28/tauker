import styles from "./HistoryButton.module.css";

type HistoryButtonProps = {
  onClick: () => void;
};

export function HistoryButton({ onClick }: HistoryButtonProps) {
  return (
    <button type="button" className={styles.button} onClick={onClick}>
      <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9" />
        <path d="M2 2.5v2.5h2.5" />
        <path d="M8 5v3.2l2.2 1.4" />
      </svg>
      <span className={styles.label}>Histórico</span>
    </button>
  );
}
