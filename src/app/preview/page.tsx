import { Logo } from "@/components/brand/Logo";
import { Mascot } from "@/components/brand/Mascot";
import { Wordmark } from "@/components/brand/Wordmark";

// Temporary brand preview for the PR; removed before the block ends.
export default function PreviewPage() {
  return (
    <main style={{ display: "grid", gap: "var(--space-8)", padding: "var(--space-8)" }}>
      <Logo size={32} />
      <Wordmark size={48} />
      <div style={{ display: "flex", gap: "var(--space-8)", alignItems: "end" }}>
        <Mascot size={96} label="Mascote parado" />
        <Mascot size={96} state="thinking" label="Mascote pensando" />
        <Mascot size={32} state="thinking" />
      </div>
    </main>
  );
}
