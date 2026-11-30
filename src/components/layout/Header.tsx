import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import styles from "./Header.module.css";

type HeaderProps = {
  /** Right-side actions (history, login). */
  actions?: ReactNode;
};

export function Header({ actions }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Logo size={22} />
        {actions && <nav className={styles.actions}>{actions}</nav>}
      </div>
    </header>
  );
}
