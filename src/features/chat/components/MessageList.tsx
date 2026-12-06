"use client";

import { useEffect, useRef } from "react";
import { Mascot } from "@/components/brand/Mascot";
import type { MessageDto } from "@/features/session/session.schemas";
import styles from "./MessageList.module.css";

type MessageListProps = {
  messages: MessageDto[];
  /** Text being sent: shown right away, with the mascot thinking below it. */
  pending: string | null;
  /** Scroll to the newest message (the live chat). Off for read-only transcripts. */
  autoScroll?: boolean;
};

export function MessageList({ messages, pending, autoScroll = true }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!autoScroll) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "end" });
  }, [messages.length, pending, autoScroll]);

  return (
    <div className={styles.list} role="log" aria-live="polite" aria-label="Conversa">
      {messages.map((message) => (
        <div
          key={message.id}
          className={message.role === "user" ? styles.user : styles.assistant}
          lang="en"
        >
          {message.content}
        </div>
      ))}
      {pending && (
        <>
          <div className={styles.user} lang="en">
            {pending}
          </div>
          <div className={styles.thinking}>
            <Mascot size={32} state="thinking" />
            <span className="visually-hidden">O professor está escrevendo…</span>
          </div>
        </>
      )}
      <div ref={endRef} />
    </div>
  );
}
