"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "../countdown";

type CountdownProps = {
  /** ISO instant to count down to. */
  target: string;
  onDone: () => void;
};

// Owns its own ticking state so only this text re-renders every second.
export function Countdown({ target, onDone }: CountdownProps) {
  const targetMs = new Date(target).getTime();
  const [now, setNow] = useState(() => Date.now());
  const msLeft = targetMs - now;

  useEffect(() => {
    if (msLeft <= 0) {
      onDone();
      return;
    }
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(1000, msLeft));
    return () => window.clearTimeout(timer);
  }, [msLeft, onDone]);

  return <time dateTime={target}>{formatCountdown(msLeft)}</time>;
}
