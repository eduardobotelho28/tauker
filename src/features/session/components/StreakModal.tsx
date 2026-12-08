import { Mascot } from "@/components/brand/Mascot";
import { Button } from "@/components/ui/Button";
import { FlameIcon } from "./FlameIcon";
import { streakCheer, streakDaysLabel } from "./streak-copy";
import styles from "./StreakModal.module.css";

type StreakModalProps = {
  days: number;
  onClose: () => void;
};

export function StreakModal({ days, onClose }: StreakModalProps) {
  return (
    <div className={styles.root}>
      <div className={styles.hero}>
        <div className={styles.mascot}>
          <Mascot size={72} />
        </div>
        <p className={styles.bubble}>{streakCheer(days)}</p>
      </div>

      <div className={styles.count}>
        <FlameIcon className={styles.flame} />
        <p>
          <span className={styles.number}>{days}</span>
          <span className={styles.unit}>
            {days === 1 ? "dia seguido" : "dias seguidos"} conversando em inglês
          </span>
        </p>
      </div>

      <div className={styles.copy}>
        <p>
          Fluência não vem de maratona, vem de constância. Uns minutinhos todo dia fazem o inglês
          sair mais natural do que horas estudando uma vez por semana.
        </p>
        <p>
          Volta amanhã pra manter o foguinho aceso! Se pular um dia, a sequência volta pro zero.
        </p>
      </div>

      <Button onClick={onClose} autoFocus>
        Bora manter os {streakDaysLabel(days + 1)}!
      </Button>
    </div>
  );
}
