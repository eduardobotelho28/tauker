"use client";

import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from "react";
import styles from "./Modal.module.css";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Wider dialog for long content (history detail). */
  wide?: boolean;
  /** Centers the title over the dialog (short, celebratory modals). */
  centerTitle?: boolean;
  children: ReactNode;
};

// Native <dialog> + showModal() gives focus trap, ESC and an inert background for free.
export function Modal({
  open,
  onClose,
  title,
  wide = false,
  centerTitle = false,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // The dialog has no padding (content lives in an inner div), so a click
  // whose target is the dialog element itself can only be on the backdrop.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={wide ? `${styles.dialog} ${styles.wide}` : styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleClick}
    >
      <div className={styles.content}>
        <header className={centerTitle ? `${styles.header} ${styles.centered}` : styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar">
            <span aria-hidden="true">&times;</span>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
