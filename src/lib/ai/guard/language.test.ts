import { describe, expect, it } from "vitest";
import { detectLanguage } from "./language";

describe("detectLanguage", () => {
  it.each([
    "I usually wake up at seven and drink a cup of coffee.",
    "My favorite food is pizza because it is delicious.",
    "i think its good but i dont like when it rain alot",
  ])("detects English: %j", (text) => {
    expect(detectLanguage(text)).toBe("english");
  });

  it.each([
    "Eu acordo cedo todos os dias e tomo café com leite.",
    "Minha comida favorita é feijoada com arroz e farofa.",
    "Me gusta mucho viajar con mis amigos en verano.",
    "Mi comida favorita es la paella que hace mi abuela.",
  ])("detects non-English: %j", (text) => {
    expect(detectLanguage(text)).toBe("not_english");
  });

  it.each(["Yes, I do.", "Olá, tudo bem?", "Hola amigo"])(
    "leaves short text to the LLM: %j",
    (text) => {
      expect(detectLanguage(text)).toBe("unknown");
    },
  );
});
