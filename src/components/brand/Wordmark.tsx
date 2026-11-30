import styles from "./Wordmark.module.css";

type WordmarkProps = {
  /** Font size in px. */
  size?: number;
};

export function Wordmark({ size = 24 }: WordmarkProps) {
  return (
    <span className={styles.wordmark} style={{ fontSize: size }}>
      tauk<span className={styles.accent}>er</span>
    </span>
  );
}
