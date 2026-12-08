export function streakDaysLabel(days: number): string {
  return days === 1 ? "1 dia" : `${days} dias`;
}

/** Mascot's line in the streak modal: grows with the streak. */
export function streakCheer(days: number): string {
  if (days >= 30) return "Lendário! Isso já virou estilo de vida!";
  if (days >= 7) return "Uma semana ou mais sem falhar? Você tá on fire!";
  if (days >= 3) return "Parabéns! Tá pegando o ritmo!";
  return "Parabéns! Toda sequência começa assim!";
}
