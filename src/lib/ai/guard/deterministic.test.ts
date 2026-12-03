import { describe, expect, it } from "vitest";
import { checkDeterministic } from "./deterministic";

describe("checkDeterministic", () => {
  it.each([
    "Hi",
    "I love pizza, especially with mushrooms!",
    "I was born in 1990.",
    "Have you seen https://example.com? It's great.",
    "Sooo good",
  ])("accepts %j", (text) => {
    expect(checkDeterministic(text)).toEqual({ ok: true });
  });

  it.each([
    ["", "too_short"],
    ["   ", "too_short"],
    [" a ", "too_short"],
    ["a".repeat(250) + " " + "b".repeat(251), "too_long"],
    ["aaaaaaaa", "repetition"],
    ["noooooooo way", "repetition"],
    ["!!!!!!!", "repetition"],
    ["123 456 ?!", "gibberish"],
    [":) :( ;)", "gibberish"],
    ["see http://a.com and www.b.com", "spam"],
  ])("rejects %j as %s", (text, reason) => {
    expect(checkDeterministic(text)).toEqual({ ok: false, reason });
  });
});
