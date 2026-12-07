import { useEffect, useId, useRef } from "react";
import { CRITERIA, CRITERION_LABELS, type EvaluationDto } from "../evaluation.schemas";
import { scoreTone } from "../evaluation.rules";
import styles from "./ResultCard.module.css";

type ResultCardProps = {
  evaluation: EvaluationDto;
  isLoggedIn: boolean;
  /** Move focus to the title when the card appears (right after the evaluation finishes). */
  focusOnMount?: boolean;
};

function formatScore(score: number, decimals: number): string {
  return score.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function ResultCard({ evaluation, isLoggedIn, focusOnMount = false }: ResultCardProps) {
  const { scores, overall, feedback } = evaluation;
  // Unique: the card can be on the chat and in the history modal at the same time.
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The composer disappears when the conversation ends; without this, focus would fall to <body>.
  useEffect(() => {
    if (focusOnMount) titleRef.current?.focus();
  }, [focusOnMount]);

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className={styles.title}>
          Resultado da sessão
        </h2>
        <p className={`${styles.overall} ${styles[scoreTone(overall)]}`}>
          <span className="visually-hidden">Nota geral: </span>
          {formatScore(overall, 1)}
          <span className={styles.outOf}>
            <span aria-hidden="true">/10</span>
            <span className="visually-hidden"> de 10</span>
          </span>
        </p>
      </header>

      <p className={styles.summary}>{feedback.summary}</p>

      <ul className={styles.criteria}>
        {CRITERIA.map((criterion) => {
          const score = scores[criterion];
          const tone = styles[scoreTone(score)];
          return (
            <li key={criterion} className={styles.criterion}>
              <span>{CRITERION_LABELS[criterion]}</span>
              <span className={styles.bar} aria-hidden="true">
                <span className={`${styles.fill} ${tone}`} style={{ width: `${score * 10}%` }} />
              </span>
              <span className={`${styles.score} ${tone}`}>
                {score}
                <span className="visually-hidden"> de 10</span>
              </span>
            </li>
          );
        })}
      </ul>

      {feedback.corrections.length > 0 && (
        <div className={styles.block}>
          <h3 className={styles.blockTitle}>Correções</h3>
          <ul className={styles.corrections}>
            {feedback.corrections.map((correction) => (
              <li key={correction.original} className={styles.correction}>
                <p lang="en">
                  <del className={styles.original}>{correction.original}</del>
                  <span aria-hidden="true"> → </span>
                  <span className="visually-hidden"> corrigido para </span>
                  <ins className={styles.corrected}>{correction.corrected}</ins>
                </p>
                <p className={styles.explanation}>{correction.explanation}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={styles.columns}>
        <div className={styles.block}>
          <h3 className={styles.blockTitle}>Pontos fortes</h3>
          <ul className={styles.points}>
            {feedback.strengths.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
        <div className={styles.block}>
          <h3 className={styles.blockTitle}>Para melhorar</h3>
          <ul className={styles.points}>
            {feedback.improvements.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      </div>

      {!isLoggedIn && (
        <p className={styles.signup}>
          Crie uma conta para guardar seu histórico e acompanhar sua evolução.
        </p>
      )}
    </section>
  );
}
