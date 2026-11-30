import type { ReactNode } from "react";
import styles from "./AppShell.module.css";

type AppShellProps = {
  header: ReactNode;
  /** Pinned to the bottom of the chat column (the composer). */
  footer?: ReactNode;
  children: ReactNode;
};

export function AppShell({ header, footer, children }: AppShellProps) {
  return (
    <div className={styles.shell}>
      {header}
      <main className={styles.main}>
        <div className={styles.column}>{children}</div>
      </main>
      {footer && (
        <footer className={styles.footer}>
          <div className={styles.column}>{footer}</div>
        </footer>
      )}
    </div>
  );
}
