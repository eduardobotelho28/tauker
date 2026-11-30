import type { ReactNode } from "react";
import styles from "./Field.module.css";

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  count?: { current: number; max: number };
  children: ReactNode;
};

// Shared label/error/counter layout for TextField and TextArea.
export function Field({ id, label, error, count, children }: FieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children}
      {(error || count) && (
        <div className={styles.footer}>
          {error && (
            <p id={errorId(id)} className={styles.error} role="alert">
              {error}
            </p>
          )}
          {count && (
            <p className={count.current > count.max ? styles.countOver : styles.count}>
              {count.current}/{count.max}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function errorId(id: string): string {
  return `${id}-error`;
}

export function counterFor(
  showCount: boolean | undefined,
  maxLength: number | undefined,
  value: unknown,
): FieldProps["count"] {
  if (!showCount || !maxLength || typeof value !== "string") return undefined;
  return { current: value.length, max: maxLength };
}
