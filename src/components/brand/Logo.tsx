import { Mascot } from "./Mascot";
import { Wordmark } from "./Wordmark";
import styles from "./Logo.module.css";

type LogoProps = {
  /** Wordmark font size in px; the mascot scales with it. */
  size?: number;
};

export function Logo({ size = 24 }: LogoProps) {
  return (
    <span className={styles.logo}>
      <Mascot size={size * 1.2} />
      <Wordmark size={size} />
    </span>
  );
}
