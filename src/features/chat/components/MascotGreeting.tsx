"use client";

import { useEffect, useState } from "react";
import { Mascot } from "@/components/brand/Mascot";
import styles from "./MascotGreeting.module.css";

const GREETINGS = ["Hi there!", "Ready to chat?", "Let's talk!", "How's it going?", "What's up?"];
const GREETING_MS = 3500;

/** Home mascot with a speech bubble that cycles through short English greetings. */
export function MascotGreeting() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setIndex((value) => (value + 1) % GREETINGS.length),
      GREETING_MS,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={styles.root} aria-hidden="true">
      <Mascot size={72} state="greeting" />
      {/* Keyed so each greeting replays the pop-in. */}
      <p key={index} className={styles.bubble} lang="en">
        {GREETINGS[index]}
      </p>
    </div>
  );
}
