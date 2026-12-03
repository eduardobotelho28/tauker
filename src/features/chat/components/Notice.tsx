import type { ReactNode } from "react";
import styles from "./Notice.module.css";

type NoticeProps = {
  tone?: "info" | "warning" | "danger";
  children: ReactNode;
  action?: ReactNode;
};

/** Inline, non-blocking message about the session (errors, rejections, final states). */
export function Notice({ tone = "info", children, action }: NoticeProps) {
  return (
    <div className={`${styles.notice} ${styles[tone]}`} role={tone === "info" ? "status" : "alert"}>
      <p>{children}</p>
      {action}
    </div>
  );
}
