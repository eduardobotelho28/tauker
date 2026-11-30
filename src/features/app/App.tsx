"use client";

import { Button } from "@/components/ui/Button";
import { AppShell } from "@/components/layout/AppShell";
import { Header } from "@/components/layout/Header";
import { ChatEmptyState } from "@/features/chat/components/ChatEmptyState";
import { ModalProvider, useModal } from "./ModalProvider";

// Client root of the SPA: the main screen is always the chat; everything else opens in modals.
export function App() {
  return (
    <ModalProvider>
      <AppShell header={<Header actions={<HeaderActions />} />}>
        <ChatEmptyState />
      </AppShell>
    </ModalProvider>
  );
}

function HeaderActions() {
  const { openModal } = useModal();

  return (
    <>
      <Button variant="ghost" onClick={() => openModal("history", {})}>
        Histórico
      </Button>
      <Button onClick={() => openModal("login", {})}>Entrar</Button>
    </>
  );
}
