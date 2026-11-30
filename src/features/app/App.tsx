"use client";

import { Button } from "@/components/ui/Button";
import { AppShell } from "@/components/layout/AppShell";
import { Header } from "@/components/layout/Header";

// Client root of the SPA: the main screen is always the chat; everything else opens in modals.
export function App() {
  return (
    <AppShell
      header={
        <Header
          actions={
            <>
              <Button variant="ghost">Histórico</Button>
              <Button>Entrar</Button>
            </>
          }
        />
      }
    >
      <p>Em breve.</p>
    </AppShell>
  );
}
