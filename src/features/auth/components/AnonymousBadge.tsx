import styles from "./AnonymousBadge.module.css";

/** Tells the visitor they're browsing without an account (no history or streak). */
export function AnonymousBadge() {
  return (
    <span className={styles.badge} title="Você está sem conta: sem histórico nem sequência">
      <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 7.5h12" />
        <path d="M4 7.5 5 3h6l1 4.5" />
        <circle cx="5" cy="11" r="2" />
        <circle cx="11" cy="11" r="2" />
        <path d="M7 11h2" />
      </svg>
      <span className={styles.label}>Anônimo</span>
    </span>
  );
}
