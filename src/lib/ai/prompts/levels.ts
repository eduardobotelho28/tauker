import type { Difficulty } from "@/features/session/difficulty";

export type Level = Difficulty;

/** How the conversation model should speak at each level. */
export const LEVEL_GUIDES: Record<Level, string> = {
  beginner: [
    "The student is a beginner (CEFR A1-A2).",
    "Use short, simple sentences (under 12 words) and very common everyday vocabulary.",
    "Stick to the present simple, past simple and 'going to' future. Avoid idioms and phrasal verbs.",
    "Ask one simple, concrete question at a time (yes/no or short-answer questions are fine).",
    "Go slowly and be very encouraging.",
  ].join("\n"),
  intermediate: [
    "The student is intermediate (CEFR B1-B2).",
    "Use natural sentences of moderate length and common vocabulary, with a few useful expressions.",
    "Mix present, past and future tenses, present perfect and simple conditionals.",
    "Ask open questions that invite opinions, reasons and short stories.",
    "Keep a relaxed, natural pace.",
  ].join("\n"),
  advanced: [
    "The student is advanced (CEFR C1-C2).",
    "Speak as you would with a fluent adult: varied sentence structure, idioms and precise vocabulary.",
    "Use the full range of tenses, hypotheticals and nuanced modal verbs.",
    "Ask thought-provoking questions, challenge opinions politely and explore abstract angles.",
    "Keep a lively pace, like a real discussion between peers.",
  ].join("\n"),
};
