"use client";

import { useEffect, useState } from "react";
import { formatCountdown, formatTargetTime } from "../countdown";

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

  // The ticking digits sit inside live regions (status notices): hidden from screen readers so
  // they are not read every second, which get the fixed end time instead. Both depend on the
  // browser's clock and timezone, so they may differ from the server render.
  return (
    <time dateTime={target}>
      <span aria-hidden="true" suppressHydrationWarning>
        em {formatCountdown(msLeft)}
      </span>
      <span className="visually-hidden" suppressHydrationWarning>
        {formatTargetTime(new Date(targetMs))}
      </span>
    </time>
  );
}
