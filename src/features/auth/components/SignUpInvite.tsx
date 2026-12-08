import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { FlameIcon } from "@/features/session/components/FlameIcon";
import styles from "./SignUpInvite.module.css";

type SignUpInviteProps = {
  onSignUp: () => void;
  onSignIn: () => void;
  onContinue: () => void;
};

const BENEFITS: { icon: ReactNode; text: string }[] = [
  {
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9" />
        <path d="M2 2.5v2.5h2.5" />
        <path d="M8 5v3.2l2.2 1.4" />
      </svg>
    ),
    text: "Histórico das conversas",
  },
  { icon: <FlameIcon />, text: "Sequência de dias" },
  {
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6Z" />
      </svg>
    ),
    text: "Temas favoritos (em breve)",
  },
];

/**
 * Shown to anonymous visitors before their first start. Starting without an account stays the
 * biggest button: the invite must never discourage practicing.
 */
export function SignUpInvite({ onSignUp, onSignIn, onContinue }: SignUpInviteProps) {
  return (
    <div className={styles.root}>
      <ul className={styles.benefits}>
        {BENEFITS.map((benefit) => (
          <li key={benefit.text}>
            <span className={styles.icon}>{benefit.icon}</span>
            {benefit.text}
          </li>
        ))}
      </ul>
      <div className={styles.account}>
        <Button variant="ghost" onClick={onSignUp}>
          Criar conta grátis
        </Button>
        <Button variant="ghost" onClick={onSignIn}>
          Já tenho conta
        </Button>
      </div>
      <p className={styles.divider}>
        <span>ou</span>
      </p>
      <Button onClick={onContinue} autoFocus className={styles.continue}>
        Continuar sem conta
      </Button>
    </div>
  );
}
