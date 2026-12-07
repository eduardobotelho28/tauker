import { StatusScreen } from "@/components/layout/StatusScreen";

export default function Loading() {
  return (
    <div role="status">
      <StatusScreen title="Carregando…" mascot="thinking" />
    </div>
  );
}
