/** `HH:MM:SS` for the time left; never negative. */
export function formatCountdown(msLeft: number): string {
  const totalSeconds = Math.max(0, Math.ceil(msLeft / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

/** Clock time the countdown ends, for screen readers ("às 00:00"), in the browser's timezone. */
export function formatTargetTime(target: Date, timeZone?: string): string {
  const time = target.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone });
  return `às ${time}`;
}
