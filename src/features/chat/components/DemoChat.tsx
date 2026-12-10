"use client";

import { useEffect, useRef, useState } from "react";
import { Mascot } from "@/components/brand/Mascot";
import { MAX_USER_TURNS } from "@/config/limits";
import { DEMO_CONVERSATIONS, pickDemoIndex, type DemoMessage } from "../demo-conversations";
import styles from "./DemoChat.module.css";

// Paced like a person: steady keystrokes with some jitter, a beat after punctuation,
// and time to "read" the other side's message before answering.
const START_DELAY_MS = 800;
const TYPING_MS_PER_CHAR = 85;
/** The AI "streams" its reply: letter by letter too, but quicker and steadier than a person. */
const AI_TYPING_MS_PER_CHAR = 30;
const TYPING_JITTER_MS = 70;
const TYPING_PUNCTUATION_PAUSE_MS = 250;
const READING_PAUSE_MS = 1500;
const THINKING_MS = 2400;
const PAUSE_BETWEEN_MESSAGES_MS = 900;
const PAUSE_BETWEEN_CONVERSATIONS_MS = 5000;

function keystrokeDelay(char: string | undefined): number {
  const jitter = Math.random() * TYPING_JITTER_MS;
  const pause = char && ",.!?".includes(char) ? TYPING_PUNCTUATION_PAUSE_MS : 0;
  return TYPING_MS_PER_CHAR + jitter + pause;
}

type DemoState = {
  topic: string;
  shown: DemoMessage[];
  /** Message being typed right now, letter by letter. */
  typing: DemoMessage | null;
  thinking: boolean;
};

/** A scripted session that plays on a loop on the home screen. Purely decorative. */
export function DemoChat() {
  // Picked only in the browser (inside the effect), so server and client render the same markup.
  const [state, setState] = useState<DemoState | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);

  // Messages start at the top; once they overflow, keep the newest in view like a real chat.
  // The fade on top only shows when older messages are scrolled away.
  useEffect(() => {
    const element = windowRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
    element.dataset.scrolled = String(element.scrollTop > 0);
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, ms);
      });

    async function play() {
      let previous: number | null = null;
      await wait(START_DELAY_MS);
      while (!cancelled) {
        const index = pickDemoIndex(DEMO_CONVERSATIONS.length, previous, Math.random);
        previous = index;
        const demo = DEMO_CONVERSATIONS[index];
        if (!demo) return;
        const shown: DemoMessage[] = [];
        setState({ topic: demo.topic, shown: [], typing: null, thinking: false });

        for (const message of demo.messages) {
          if (cancelled) return;
          // Typing is text changing in place, not motion, so it plays even with reduced motion.
          if (message.role === "assistant") {
            setState({ topic: demo.topic, shown: [...shown], typing: null, thinking: true });
            await wait(THINKING_MS);
          } else {
            await wait(READING_PAUSE_MS);
          }
          for (let length = 1; length <= message.content.length && !cancelled; length += 1) {
            const typing = { role: message.role, content: message.content.slice(0, length) };
            setState({ topic: demo.topic, shown: [...shown], typing, thinking: false });
            await wait(
              message.role === "user"
                ? keystrokeDelay(message.content[length - 1])
                : AI_TYPING_MS_PER_CHAR,
            );
          }
          if (cancelled) return;
          shown.push(message);
          setState({ topic: demo.topic, shown: [...shown], typing: null, thinking: false });
          await wait(PAUSE_BETWEEN_MESSAGES_MS);
        }
        await wait(PAUSE_BETWEEN_CONVERSATIONS_MS);
      }
    }

    void play();
    return () => {
      cancelled = true;
    };
  }, []);

  const turns = state?.shown.filter((message) => message.role === "user").length ?? 0;

  return (
    // Screen readers get the caption instead of the animation.
    <figure className={styles.demo}>
      <figcaption className="visually-hidden">
        Exemplo animado de uma conversa curta em inglês com a IA.
      </figcaption>
      <div className={styles.bar} aria-hidden="true">
        <span className={styles.label}>Exemplo</span>
        <span className={styles.topic} lang="en">
          {state?.topic ?? "…"}
        </span>
        <span className={styles.turns}>
          {turns}/{MAX_USER_TURNS}
        </span>
      </div>
      <div ref={windowRef} className={styles.window} aria-hidden="true">
        <div className={styles.messages} lang="en">
          {state?.shown.map((message, index) => (
            <p key={index} className={styles[message.role]}>
              {message.content}
            </p>
          ))}
          {state?.thinking && <Mascot size={28} state="thinking" />}
          {state?.typing && (
            <p className={styles[state.typing.role]}>
              {state.typing.content}
              <span className={styles.caret} />
            </p>
          )}
        </div>
      </div>
    </figure>
  );
}
