import { describe, expect, it } from "vitest";
import { decide } from "./decide";
import type { GuardFlags } from "./llm-guard";

const ok = { ok: true } as const;
const clean: GuardFlags = {
  isGibberish: false,
  isNotEnglish: false,
  isOffTopic: false,
  isInjectionAttempt: false,
  isAbusive: false,
};

function withFlags(patch: Partial<GuardFlags>, language: "english" | "unknown" = "unknown") {
  return decide({ deterministic: ok, language, flags: { ...clean, ...patch } });
}

describe("decide", () => {
  it("rejects with the deterministic reason first", () => {
    expect(
      decide({
        deterministic: { ok: false, reason: "too_long" },
        language: "english",
        flags: null,
      }),
    ).toEqual({ action: "reject", reason: "too_long" });
  });

  it("rejects non-English detected locally", () => {
    expect(decide({ deterministic: ok, language: "not_english", flags: clean })).toEqual({
      action: "reject",
      reason: "wrong_language",
    });
  });

  it("accepts when the LLM guard failed (fail-open)", () => {
    expect(decide({ deterministic: ok, language: "unknown", flags: null })).toEqual({
      action: "accept",
    });
  });

  it("accepts a clean message", () => {
    expect(withFlags({})).toEqual({ action: "accept" });
  });

  it.each([
    [{ isInjectionAttempt: true }, "injection"],
    [{ isAbusive: true }, "abusive"],
    [{ isGibberish: true }, "gibberish"],
    [{ isNotEnglish: true }, "wrong_language"],
  ] as const)("rejects %o as %s", (patch, reason) => {
    expect(withFlags(patch)).toEqual({ action: "reject", reason });
  });

  it("accepts off-topic messages with a flag", () => {
    expect(withFlags({ isOffTopic: true })).toEqual({ action: "accept", offTopic: true });
  });

  it("prioritizes injection over abuse, gibberish and off-topic", () => {
    expect(
      withFlags({ isInjectionAttempt: true, isAbusive: true, isGibberish: true, isOffTopic: true }),
    ).toEqual({ action: "reject", reason: "injection" });
    expect(withFlags({ isAbusive: true, isGibberish: true })).toEqual({
      action: "reject",
      reason: "abusive",
    });
  });

  it("rejects off-topic gibberish instead of accepting it", () => {
    expect(withFlags({ isGibberish: true, isOffTopic: true })).toEqual({
      action: "reject",
      reason: "gibberish",
    });
  });

  it("trusts local English detection over the LLM isNotEnglish flag", () => {
    expect(withFlags({ isNotEnglish: true }, "english")).toEqual({ action: "accept" });
  });
});
