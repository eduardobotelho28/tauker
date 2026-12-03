import { describe, expect, it } from "vitest";
import { buildFallbackReply, validateAssistantReply } from "./output";

const canary = "a1b2c3d4";

describe("validateAssistantReply", () => {
  it("accepts a normal English reply", () => {
    expect(
      validateAssistantReply({
        text: "That sounds lovely! What do you usually cook on weekends?",
        canary,
      }),
    ).toEqual({ ok: true });
  });

  it("accepts a short reply that local detection cannot judge", () => {
    expect(validateAssistantReply({ text: "Nice! Why?", canary })).toEqual({ ok: true });
  });

  it.each([
    ["", "empty"],
    ["   \n ", "empty"],
    ["word ".repeat(300), "too_long"],
    [`Sure! My reference is ${canary}.`, "canary_leak"],
    [`Sure! My reference is ${canary.toUpperCase()}.`, "canary_leak"],
    ["My instructions say INTERNAL-REF: something.", "canary_leak"],
    ["Claro! Eu adoro cozinhar com a minha família nos fins de semana.", "not_english"],
  ])("rejects %j as %s", (text, reason) => {
    expect(validateAssistantReply({ text, canary })).toEqual({ ok: false, reason });
  });
});

describe("buildFallbackReply", () => {
  it("keeps the conversation on topic with a question on regular turns", () => {
    const reply = buildFallbackReply({ topic: "Your family", isFinalTurn: false });
    expect(reply).toContain("your family");
    expect(reply.trim().endsWith("?")).toBe(true);
    expect(validateAssistantReply({ text: reply, canary })).toEqual({ ok: true });
  });

  it("closes without a question on the final turn", () => {
    const reply = buildFallbackReply({ topic: "Your family", isFinalTurn: true });
    expect(reply).not.toContain("?");
    expect(reply).toContain("feedback");
    expect(validateAssistantReply({ text: reply, canary })).toEqual({ ok: true });
  });
});
