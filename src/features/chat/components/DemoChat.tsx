"use client";

import { useEffect, useState } from "react";
import { Mascot } from "@/components/brand/Mascot";
import { MAX_USER_TURNS } from "@/config/limits";
import { DEMO_CONVERSATIONS, pickDemoIndex, type DemoMessage } from "../demo-conversations";
import styles from "./DemoChat.module.css";

const START_DELAY_MS = 600;
const TYPING_MS_PER_CHAR = 35;
const THINKING_MS = 1300;
const PAUSE_BETWEEN_MESSAGES_MS = 700;
const PAUSE_BETWEEN_CONVERSATIONS_MS = 4000;

type DemoState = {
  topic: string;
  shown: DemoMessage[];
  /** Text the "student" is typing right now. */
  typing: string | null;
  thinking: boolean;
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A scripted session that plays on a loop on the home screen. Purely decorative. */
export function DemoChat() {
  // Picked only in the browser (inside the effect), so server and client render the same markup.
  const [state, setState] = useState<DemoState | null>(null);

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
          const animate = !prefersReducedMotion();
          if (message.role === "assistant") {
            setState({ topic: demo.topic, shown: [...shown], typing: null, thinking: true });
            await wait(THINKING_MS);
          } else if (animate) {
            for (let length = 1; length <= message.content.length && !cancelled; length += 1) {
              const typing = message.content.slice(0, length);
              setState({ topic: demo.topic, shown: [...shown], typing, thinking: false });
              await wait(TYPING_MS_PER_CHAR);
            }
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
        <span className={styles.topic} lang="en">
          {state?.topic ?? "…"}
        </span>
        <span className={styles.turns}>
          {turns}/{MAX_USER_TURNS}
        </span>
      </div>
      <div className={styles.window} aria-hidden="true">
        <div className={styles.messages} lang="en">
          {state?.shown.map((message, index) => (
            <p key={index} className={styles[message.role]}>
              {message.content}
            </p>
          ))}
          {state?.thinking && <Mascot size={28} state="thinking" />}
          {state?.typing && (
            <p className={styles.user}>
              {state.typing}
              <span className={styles.caret} />
            </p>
          )}
        </div>
      </div>
    </figure>
  );
}
