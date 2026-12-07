"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { StatusScreen } from "@/components/layout/StatusScreen";
import styles from "./status-pages.module.css";

type ErrorPageProps = { error: unknown; retry: () => void };

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  // In production server errors arrive with a generic message and a digest that matches
  // the server log; showing it helps a bug report without leaking details.
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <StatusScreen
      title="Algo deu errado"
      action={
        <>
          <Button onClick={retry}>Tentar de novo</Button>
          <Link href="/" className={styles.link}>
            Voltar para o início
          </Link>
        </>
      }
    >
      <p>Não foi culpa sua. Tente de novo em instantes; se continuar, recarregue a página.</p>
      {digest && <p className={styles.digest}>Código do erro: {digest}</p>}
    </StatusScreen>
  );
}
