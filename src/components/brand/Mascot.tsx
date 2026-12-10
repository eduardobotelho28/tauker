import styles from "./Mascot.module.css";

type MascotProps = {
  /** Width in px; height follows the 4:5 artwork ratio. */
  size?: number;
  /** `greeting`: lively idle loop for the home screen, with a hop on hover. */
  state?: "idle" | "thinking" | "greeting";
  /** Accessible name; without it the mascot is decorative. */
  label?: string;
};

// Inline version of brand/mascot.svg so parts can be colored with tokens and animated in CSS.
export function Mascot({ size = 48, state = "idle", label }: MascotProps) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };

  return (
    <svg
      {...a11y}
      viewBox="110 60 160 200"
      width={size}
      height={size * 1.25}
      className={styles.mascot}
      data-state={state}
      data-motion={state === "thinking" ? "essential" : undefined}
    >
      <g className={styles.body}>
        <rect x="120" y="110" width="140" height="112" rx="48" className={styles.skin} />
        <path d="M222 212 L250 250 L242 210 Z" className={styles.skin} />
        <rect x="162" y="98" width="56" height="18" rx="3" className={styles.capBand} />
        <path d="M190 70 L258 92 L190 114 L122 92 Z" className={styles.cap} />
        <g className={styles.eye}>
          <ellipse cx="162" cy="158" rx="15" ry="19" className={styles.eyeWhite} />
          <circle cx="165" cy="162" r="8" className={styles.ink} />
          <circle cx="168" cy="157" r="3" className={styles.eyeWhite} />
        </g>
        <path d="M198 161 Q210 148 222 161" className={styles.wink} />
        <path d="M168 184 Q190 208 212 184 Z" className={styles.ink} />
        <ellipse cx="144" cy="184" rx="10" ry="5" className={styles.cheek} />
        <ellipse cx="236" cy="184" rx="10" ry="5" className={styles.cheek} />
        <g className={styles.tassel}>
          <path d="M190 92 L246 99 L246 126" className={styles.tasselCord} />
          <circle cx="246" cy="132" r="6.5" className={styles.tasselEnd} />
        </g>
      </g>
    </svg>
  );
}
