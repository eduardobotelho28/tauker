export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

export const DEFAULT_DIFFICULTY: Difficulty = "beginner";

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

const STORAGE_KEY = "tauker:difficulty";

type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

export function isDifficulty(value: unknown): value is Difficulty {
  return DIFFICULTIES.some((difficulty) => difficulty === value);
}

// Storage can throw (private mode, blocked cookies) or hold stale values; both fall back to the default.
export function loadDifficulty(storage: KeyValueStorage): Difficulty {
  try {
    const stored = storage.getItem(STORAGE_KEY);
    return isDifficulty(stored) ? stored : DEFAULT_DIFFICULTY;
  } catch {
    return DEFAULT_DIFFICULTY;
  }
}

export function saveDifficulty(storage: KeyValueStorage, difficulty: Difficulty): void {
  try {
    storage.setItem(STORAGE_KEY, difficulty);
  } catch {
    // Remembering the choice is a convenience; ignore storage failures.
  }
}
