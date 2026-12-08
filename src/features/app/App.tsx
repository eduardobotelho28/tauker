"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Header } from "@/components/layout/Header";
import { signOut, type SessionUser } from "@/features/auth/auth-client";
import { AnonymousBadge } from "@/features/auth/components/AnonymousBadge";
import { UserMenu } from "@/features/auth/components/UserMenu";
import type { TodayResponse } from "@/features/session/session.schemas";
import { ChatScreen } from "@/features/chat/components/ChatScreen";
import { fetchToday } from "@/features/session/api";
import { HistoryButton } from "@/features/history/components/HistoryButton";
import { StreakBadge } from "@/features/session/components/StreakBadge";
import { ModalProvider, useModal } from "./ModalProvider";

type AppProps = {
  initialUser: SessionUser | null;
  /** Today's session state, loaded by the server with the same service as the API. */
  initialToday: TodayResponse;
};

// Client root of the SPA: the main screen is always the chat; everything else opens in modals.
export function App({ initialUser, initialToday }: AppProps) {
  const [user, setUser] = useState(initialUser);
  const [today, setToday] = useState(initialToday);

  // Logging in or out changes who "today" belongs to: reload it, then swap both together.
  async function handleUserChange(nextUser: SessionUser | null) {
    const nextToday = await fetchToday().catch(() => null);
    setUser(nextUser);
    if (nextToday) setToday(nextToday);
  }

  return (
    <ModalProvider>
      <ChatScreen
        key={user?.id ?? "anon"}
        initialToday={today}
        isLoggedIn={user !== null}
        onAuthenticated={handleUserChange}
        renderHeader={(streak) => (
          <Header
            actions={<HeaderActions user={user} streak={streak} onUserChange={handleUserChange} />}
          />
        )}
      />
    </ModalProvider>
  );
}

type HeaderActionsProps = {
  user: SessionUser | null;
  streak: number | undefined;
  onUserChange: (user: SessionUser | null) => void;
};

function HeaderActions({ user, streak, onUserChange }: HeaderActionsProps) {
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
      <>
        <AnonymousBadge />
        <Button onClick={() => openModal("login", { onAuthenticated: onUserChange })}>
          Entrar
        </Button>
      </>
    );
  }

  return (
    <>
      {streak ? (
        <StreakBadge days={streak} onClick={() => openModal("streak", { days: streak })} />
      ) : null}
      <HistoryButton onClick={() => openModal("history", {})} />
      <UserMenu user={user} onSignOut={handleSignOut} signingOut={signingOut} />
    </>
  );
}
