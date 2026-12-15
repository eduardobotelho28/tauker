"use client";

import { useEffect, useState } from "react";
import { Mascot } from "@/components/brand/Mascot";
import { Button } from "@/components/ui/Button";
import { INTEREST_IDS, INTEREST_LABELS, type InterestId } from "@/config/interests";
import { fetchInterests, saveInterests } from "../api";
import styles from "./InterestsModal.module.css";

type InterestsModalProps = {
  onSaved: (interestIds: InterestId[]) => void;
};

type LoadState = "loading" | "ready" | "error";

export function InterestsModal({ onSaved }: InterestsModalProps) {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [selected, setSelected] = useState<ReadonlySet<InterestId>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchInterests()
      .then(({ interestIds }) => {
        if (cancelled) return;
        setSelected(new Set(interestIds));
        setLoadState("ready");
      })
      .catch(() => {
        if (!cancelled) setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function toggle(id: InterestId) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(false);
    try {
      // Saved in the catalog's order so the stored list is stable.
      const { interestIds } = await saveInterests(INTEREST_IDS.filter((id) => selected.has(id)));
      onSaved(interestIds);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  if (loadState === "loading") {
    return (
      <p className={styles.status} role="status">
        <Mascot size={28} state="thinking" />
        Carregando seus temas…
      </p>
    );
  }

  if (loadState === "error") {
    return (
      <p className={styles.status} role="alert">
        Não conseguimos carregar seus temas agora. Tente de novo em instantes.
      </p>
    );
  }

  return (
    <div className={styles.root}>
      <p className={styles.lead}>
        Marque os assuntos que você curte para ter mais chance de o professor puxar conversa sobre
        eles.
      </p>
      <ul className={styles.chips} aria-label="Temas">
        {INTEREST_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              className={styles.chip}
              aria-pressed={selected.has(id)}
              onClick={() => toggle(id)}
            >
              {INTEREST_LABELS[id]}
            </button>
          </li>
        ))}
      </ul>
      {saveError && (
        <p className={styles.error} role="alert">
          Não deu para salvar agora. Tente de novo.
        </p>
      )}
      <div className={styles.footer}>
        <span className={styles.count}>
          {selected.size === 0
            ? "Nenhum tema marcado"
            : selected.size === 1
              ? "1 tema marcado"
              : `${selected.size} temas marcados`}
        </span>
        <Button onClick={handleSave} loading={saving} className={styles.save}>
          Salvar
        </Button>
      </div>
    </div>
  );
}
