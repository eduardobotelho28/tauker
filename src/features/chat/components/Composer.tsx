"use client";

import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { MESSAGE_MAX_LENGTH, MESSAGE_MIN_LENGTH } from "@/config/limits";
import styles from "./Composer.module.css";

type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  sending: boolean;
  /** Focus the field on mount (right after the student starts a session). */
  autoFocus?: boolean;
};

export function canSubmit(value: string, sending: boolean): boolean {
  const length = value.trim().length;
  return !sending && length >= MESSAGE_MIN_LENGTH && value.length <= MESSAGE_MAX_LENGTH;
}

export function Composer({ value, onChange, onSubmit, sending, autoFocus = false }: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const over = value.length > MESSAGE_MAX_LENGTH;
  const enabled = canSubmit(value, sending);

  // Grow with the content up to the CSS max-height, then scroll.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [value]);

  function submit() {
    if (enabled) onSubmit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter breaks the line; ignore Enter while an IME is composing.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  }

  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <label htmlFor="composer" className="visually-hidden">
        Sua mensagem em inglês
      </label>
      <textarea
        ref={textareaRef}
        id="composer"
        className={styles.input}
        rows={1}
        placeholder="Write your answer in English…"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        readOnly={sending}
        autoFocus={autoFocus}
        aria-describedby="composer-count"
      />
      <div className={styles.actions}>
        <span id="composer-count" className={over ? styles.countOver : styles.count}>
          {value.length}/{MESSAGE_MAX_LENGTH}
        </span>
        <Button type="submit" disabled={!enabled} loading={sending}>
          Enviar
        </Button>
      </div>
    </form>
  );
}
