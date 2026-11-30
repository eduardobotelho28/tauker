"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { AppShell } from "@/components/layout/AppShell";
import { Header } from "@/components/layout/Header";
import { signOut, type SessionUser } from "@/features/auth/auth-client";
import { UserMenu } from "@/features/auth/components/UserMenu";
import { ChatEmptyState } from "@/features/chat/components/ChatEmptyState";
import { ModalProvider, useModal } from "./ModalProvider";

type AppProps = {
  initialUser: SessionUser | null;
};

// Client root of the SPA: the main screen is always the chat; everything else opens in modals.
export function App({ initialUser }: AppProps) {
  const [user, setUser] = useState(initialUser);

  return (
    <ModalProvider>
      <AppShell header={<Header actions={<HeaderActions user={user} onUserChange={setUser} />} />}>
        <ChatEmptyState />
      </AppShell>
    </ModalProvider>
  );
}

type HeaderActionsProps = {
  user: SessionUser | null;
  onUserChange: (user: SessionUser | null) => void;
};

function HeaderActions({ user, onUserChange }: HeaderActionsProps) {
  const { openModal } = useModal();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    const result = await signOut();
    setSigningOut(false);
    if (result.ok) onUserChange(null);
  }

  if (!user) {
    return (
      <Button onClick={() => openModal("login", { onAuthenticated: onUserChange })}>Entrar</Button>
    );
  }

  return (
    <>
      <Button variant="ghost" onClick={() => openModal("history", {})}>
        Histórico
      </Button>
      <UserMenu user={user} onSignOut={handleSignOut} signingOut={signingOut} />
    </>
  );
}
