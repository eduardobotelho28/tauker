import { Button } from "@/components/ui/Button";
import styles from "./SignUpInvite.module.css";

type SignUpInviteProps = {
  onSignUp: () => void;
  onSignIn: () => void;
  onContinue: () => void;
};

const BENEFITS = [
  "Histórico das suas conversas",
  "Sequência de dias",
  "Temas favoritos (em breve)",
];

/**
 * Shown to anonymous visitors before their first start. Starting without an account is an
 * equal choice, not a hidden escape hatch: the invite must never discourage practicing.
 */
export function SignUpInvite({ onSignUp, onSignIn, onContinue }: SignUpInviteProps) {
  return (
    <div className={styles.root}>
      <p className={styles.lead}>Com uma conta grátis você também ganha:</p>
      <ul className={styles.benefits}>
        {BENEFITS.map((benefit) => (
          <li key={benefit}>{benefit}</li>
        ))}
      </ul>
      <div className={styles.actions}>
        <Button onClick={onContinue} autoFocus className={styles.button}>
          Começar sem conta
        </Button>
        <Button onClick={onSignUp} className={styles.button}>
          Criar conta grátis
        </Button>
      </div>
      <p className={styles.signIn}>
        Já tem conta?{" "}
        <button type="button" className={styles.link} onClick={onSignIn}>
          Entrar
        </button>
      </p>
    </div>
  );
}
