"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TextArea } from "@/components/ui/TextArea";
import { TextField } from "@/components/ui/TextField";

// Temporary UI preview for the design-system PR; removed before the block ends.
const levels = [
  { value: "beginner", label: "Iniciante" },
  { value: "intermediate", label: "Intermediário" },
  { value: "advanced", label: "Avançado" },
] as const;

export default function PreviewPage() {
  const [level, setLevel] = useState<(typeof levels)[number]["value"]>("beginner");
  const [message, setMessage] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main
      style={{
        display: "grid",
        gap: "var(--space-8)",
        maxWidth: 640,
        margin: "0 auto",
        padding: "var(--space-8) var(--space-4)",
      }}
    >
      <h1 style={{ fontFamily: "var(--font-brand)" }}>Tauker · preview</h1>

      <section style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
        <Button>Primary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button loading>Loading</Button>
        <Button disabled>Disabled</Button>
      </section>

      <section style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
        <Badge>Neutral</Badge>
        <Badge tone="primary">Primary</Badge>
        <Badge tone="accent">8.5</Badge>
        <Badge tone="warning">6.2</Badge>
        <Badge tone="danger">3.9</Badge>
      </section>

      <SegmentedControl label="Dificuldade" options={levels} value={level} onChange={setLevel} />

      <section style={{ display: "grid", gap: "var(--space-4)" }}>
        <TextField label="Email" type="email" placeholder="voce@exemplo.com" />
        <TextField label="Senha" type="password" error="Senha incorreta." />
        <TextArea
          label="Mensagem"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={500}
          showCount
        />
      </section>

      <div>
        <Button onClick={() => setModalOpen(true)}>Abrir modal</Button>
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Entrar">
        <TextField label="Email" type="email" />
        <Button onClick={() => setModalOpen(false)}>Confirmar</Button>
      </Modal>
    </main>
  );
}
