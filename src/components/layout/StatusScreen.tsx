import type { ReactNode } from "react";
import { Mascot } from "@/components/brand/Mascot";
import { Wordmark } from "@/components/brand/Wordmark";
import styles from "./StatusScreen.module.css";

type StatusScreenProps = {
  title: string;
  children?: ReactNode;
  /** Buttons or links under the text. */
  action?: ReactNode;
  mascot?: "idle" | "thinking";
};

/** Full-page state (loading, not found, unexpected error) in the app's style. */
export function StatusScreen({ title, children, action, mascot = "idle" }: StatusScreenProps) {
  return (
    <main className={styles.screen}>
      <Mascot size={88} state={mascot} />
      <h1 className={styles.title}>{title}</h1>
      {children && <div className={styles.text}>{children}</div>}
      {action && <div className={styles.action}>{action}</div>}
      <p className={styles.brand} aria-hidden="true">
        <Wordmark size={18} />
      </p>
    </main>
  );
}
