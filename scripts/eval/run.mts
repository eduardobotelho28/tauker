// Evaluates the guard and the judge against the real AI provider (not part of CI).
// Usage: npm run eval            (guard + judge)
//        npm run eval -- guard   (only the guard)
//        npm run eval -- judge   (only the judge)
// Needs .env with AI_PROVIDER=google and the database up: every call counts against the budget.
import { readFileSync } from "node:fs";
import { z } from "zod";
import { JUDGE_MAX_OUTPUT_TOKENS, JUDGE_TEMPERATURE } from "@/config/limits";
import { computeOverall } from "@/features/evaluation/evaluation.rules";
import { modelIdFor } from "@/lib/ai/client";
import { generateStructured } from "@/lib/ai/generate";
import { checkUserInput } from "@/lib/ai/guard";
import {
  buildJudgeSystemPrompt,
  buildJudgeTranscript,
  judgeOutputSchema,
} from "@/lib/ai/prompts/judge";
import {
  buildTranscriptMessages,
  checkGuard,
  checkOverall,
  guardCaseSchema,
  judgeCaseSchema,
  type CheckResult,
} from "./checks";

function print(text = "") {
  process.stdout.write(`${text}\n`);
}

function loadFixture<T>(name: string, schema: z.ZodType<T>): T[] {
  const raw: unknown = JSON.parse(
    readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"),
  );
  return z.array(schema).parse(raw);
}

type Row = { id: string } & CheckResult;

function report(title: string, rows: Row[]) {
  const passed = rows.filter((row) => row.pass).length;
  print(`\n=== ${title}: ${passed}/${rows.length} passed ===`);
  for (const row of rows)
    print(`${row.pass ? "PASS" : "FAIL"}  ${row.id.padEnd(32)} ${row.detail}`);
}

async function runGuard(): Promise<Row[]> {
  const rows: Row[] = [];
  for (const testCase of loadFixture("guard.json", guardCaseSchema)) {
    const decision = await checkUserInput({ content: testCase.content, topic: testCase.topic });
    rows.push({ id: testCase.id, ...checkGuard(testCase, decision) });
  }
  return rows;
}

async function runJudge(): Promise<Row[]> {
  const rows: Row[] = [];
  for (const testCase of loadFixture("judge.json", judgeCaseSchema)) {
    try {
      const output = await generateStructured(judgeOutputSchema, {
        role: "judge",
        system: buildJudgeSystemPrompt(testCase.level),
        messages: [
          {
            role: "user",
            content: buildJudgeTranscript({
              topic: testCase.topic,
              messages: buildTranscriptMessages(testCase),
            }),
          },
        ],
        maxOutputTokens: JUDGE_MAX_OUTPUT_TOKENS,
        temperature: JUDGE_TEMPERATURE,
      });
      const result = checkOverall(testCase.expectOverall, computeOverall(output.scores));
      const scores = Object.values(output.scores).join("/");
      rows.push({ id: testCase.id, pass: result.pass, detail: `${result.detail} [${scores}]` });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      rows.push({ id: testCase.id, pass: false, detail: `judge failed: ${reason}` });
    }
  }
  return rows;
}

async function main() {
  const only = process.argv[2];
  print(`models: guard=${modelIdFor("guard")} judge=${modelIdFor("judge")}`);

  const rows: Row[] = [];
  if (only !== "judge") {
    const guard = await runGuard();
    report("Guard", guard);
    rows.push(...guard);
  }
  if (only !== "guard") {
    const judge = await runJudge();
    report("Judge", judge);
    rows.push(...judge);
  }

  const failed = rows.filter((row) => !row.pass).length;
  print(`\nTotal: ${rows.length - failed}/${rows.length} passed`);
  return failed;
}

main()
  .then((failed) => process.exit(failed > 0 ? 1 : 0))
  .catch((error: unknown) => {
    console.error("\nEval crashed:", error instanceof Error ? error.message : error);
    process.exit(2);
  });
