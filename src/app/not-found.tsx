import Link from "next/link";
import { StatusScreen } from "@/components/layout/StatusScreen";
import styles from "./status-pages.module.css";

export default function NotFound() {
  return (
    <StatusScreen
      title="Página não encontrada"
      action={
        <Link href="/" className={styles.link}>
          Voltar para o chat
        </Link>
      }
    >
      <p>O Tauker tem uma página só: a da conversa de hoje.</p>
    </StatusScreen>
  );
}
