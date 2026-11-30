import { describe, expect, it } from "vitest";
import { DEFAULT_DIFFICULTY, loadDifficulty, saveDifficulty } from "./difficulty";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const throwingStorage = {
  getItem: (): string | null => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

describe("difficulty storage", () => {
  it("round-trips a saved difficulty", () => {
    const storage = memoryStorage();
    saveDifficulty(storage, "advanced");
    expect(loadDifficulty(storage)).toBe("advanced");
  });

  it("falls back to the default when nothing or garbage is stored", () => {
    const storage = memoryStorage();
    expect(loadDifficulty(storage)).toBe(DEFAULT_DIFFICULTY);
    storage.setItem("tauker:difficulty", "expert");
    expect(loadDifficulty(storage)).toBe(DEFAULT_DIFFICULTY);
  });

  it("never throws when storage is unavailable", () => {
    expect(loadDifficulty(throwingStorage)).toBe(DEFAULT_DIFFICULTY);
    expect(() => saveDifficulty(throwingStorage, "beginner")).not.toThrow();
  });
});
