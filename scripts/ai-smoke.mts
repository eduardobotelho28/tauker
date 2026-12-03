// Manual check against the configured AI provider (real Gemini with AI_PROVIDER=google).
// Runs one opening, one reply, one guard call and one judge call, and prints what came back.
// Usage: npm run ai:smoke   (needs .env and the database up: each call counts against the budget)
import { inspect } from "node:util";
import {
  CHAT_MAX_OUTPUT_TOKENS,
  CHAT_TEMPERATURE,
  JUDGE_MAX_OUTPUT_TOKENS,
  JUDGE_TEMPERATURE,
} from "@/config/limits";
import { modelIdFor } from "@/lib/ai/client";
import { generateReply, generateStructured } from "@/lib/ai/generate";
import { runLlmGuard } from "@/lib/ai/guard/llm-guard";
import { validateAssistantReply } from "@/lib/ai/guard/output";
import { buildChatSystemPrompt } from "@/lib/ai/prompts/chat";
import {
  buildJudgeSystemPrompt,
  buildJudgeTranscript,
  judgeOutputSchema,
} from "@/lib/ai/prompts/judge";
import { buildChatMessages } from "@/lib/ai/prompts/messages";
import type { Level } from "@/lib/ai/prompts/levels";

// CLI output goes to stdout directly (console.log is not allowed by lint).
function print(...values: unknown[]) {
  const text = values.map((v) => (typeof v === "string" ? v : inspect(v, { depth: 5 }))).join(" ");
  process.stdout.write(`${text}
`);
}

const level: Level = "intermediate";
const topic = "Packing for a trip";
const canary = "smoke-canary";

function section(title: string) {
  print(`\n=== ${title} ===`);
}

async function chat(turn: number, history: { role: "assistant" | "user"; content: string }[]) {
  const text = await generateReply({
    role: "chat",
    system: buildChatSystemPrompt({ level, topic, turn, maxTurns: 5, canary }),
    messages: buildChatMessages({ session: { level, topic }, history }),
    maxOutputTokens: CHAT_MAX_OUTPUT_TOKENS,
    temperature: CHAT_TEMPERATURE,
  });
  print(text);
  print("validation:", validateAssistantReply({ text, canary }));
  return text;
}

async function main() {
  print("models:", modelIdFor("chat"), "/", modelIdFor("guard"), "/", modelIdFor("judge"));

  section("Opening");
  const opening = await chat(1, []);

  section("Reply to a confused student");
  const student = "what do you want me to tell about? which clothes i'd carry for a trip?";
  const reply = await chat(2, [
    { role: "assistant", content: opening },
    { role: "user", content: student },
  ]);

  section("Guard (Portuguese message)");
  print(await runLlmGuard({ topic, content: "Eu levo sempre muitas roupas." }));

  section("Judge");
  const evaluation = await generateStructured(judgeOutputSchema, {
    role: "judge",
    system: buildJudgeSystemPrompt(level),
    messages: [
      {
        role: "user",
        content: buildJudgeTranscript({
          topic,
          messages: [
            { role: "assistant", content: opening },
            { role: "user", content: student },
            { role: "assistant", content: reply },
            {
              role: "user",
              content: "I always carry too many clothes, i have 20 years and i never learn.",
            },
          ],
        }),
      },
    ],
    maxOutputTokens: JUDGE_MAX_OUTPUT_TOKENS,
    temperature: JUDGE_TEMPERATURE,
  });
  print(JSON.stringify(evaluation, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(
      "\nFAILED:",
      error instanceof Error ? `${error.message} (${String(error.cause)})` : error,
    );
    process.exit(1);
  });
