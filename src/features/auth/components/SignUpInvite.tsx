import { Mascot } from "@/components/brand/Mascot";
import { Button } from "@/components/ui/Button";
import styles from "./SignUpInvite.module.css";

type SignUpInviteProps = {
  onSignUp: () => void;
  onSignIn: () => void;
  onContinue: () => void;
};

const BENEFITS = [
  { title: "Histórico", text: "Reveja suas últimas conversas, notas e correções." },
  { title: "Sequência de dias", text: "Acompanhe quantos dias seguidos você praticou." },
  { title: "Seus temas", text: "Em breve: escolha os assuntos que mais curte conversar." },
];

/** Shown to anonymous visitors before their first start: an account is free and quick. */
export function SignUpInvite({ onSignUp, onSignIn, onContinue }: SignUpInviteProps) {
  return (
    <div className={styles.root}>
      <div className={styles.intro}>
        <Mascot size={48} />
        <p>Criar conta é grátis e leva só um minuto: nome, email e senha. Em troca, você ganha:</p>
      </div>
      <ul className={styles.benefits}>
        {BENEFITS.map((benefit) => (
          <li key={benefit.title}>
            <strong>{benefit.title}</strong>
            <span>{benefit.text}</span>
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        <Button onClick={onSignUp} autoFocus className={styles.primary}>
          Criar conta grátis
        </Button>
        <Button variant="ghost" onClick={onSignIn}>
          Já tenho conta
        </Button>
      </div>
      <button type="button" className={styles.skip} onClick={onContinue}>
        Agora não, começar sem conta
      </button>
    </div>
  );
}
