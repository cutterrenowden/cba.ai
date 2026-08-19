/**
 * SMOKE TEST: prove the tool grants work before trusting them with a benchmark.
 *
 *   RUN_PAID_BENCHMARKS=true pnpm --filter @cba/evals run benchmark:smoke -- \
 *     --confirm=smoke-tools
 *
 * The first paid execution was lost to tool identifiers the CLI's permission
 * system did not recognise, and the cheapest possible proof that the corrected
 * identifiers work is a tiny agent session that must READ a file, WRITE a
 * file, and RUN a command under exactly the grants the next frozen record will
 * carry. This script is that proof.
 *
 * IT IS A PAID CALL, and it is treated like one:
 *   - refuses without RUN_PAID_BENCHMARKS=true and --confirm=smoke-tools;
 *   - reserves its worst case against the experiment budget ledger BEFORE
 *     spawning, and settles to the actual afterwards;
 *   - uses the cheapest model on the key (haiku) and a hard turn ceiling —
 *     the permission machinery it exercises is CLI-level, not model-level;
 *   - runs in a throwaway sandbox under the gitignored checkout directory.
 *
 * The verdict is DETERMINISTIC: files the agent must have created either
 * exist with the expected content or they do not, and the stream either
 * carries permission denials for granted tools or it does not. No model
 * judges whether the model succeeded.
 */
import { mkdirSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  findRepoRoot,
  loadBenchmarkEnvFile,
  nodeRunnerHost,
  parseStreamJson,
  consumePaidRunAuthorization,
  reserveExperimentSpend,
  settleExperimentSpend,
} from "../src/benchmark/index";

/** The exact grant the next frozen benchmark record will carry. */
export const IMPLEMENTATION_GRANT = "Read,Edit,Write,Bash,Grep,Glob";
/** The evaluator-style grant: read-only tools plus ONE exact command. */
const EVALUATOR_GRANT = "Read,Grep,Glob,Bash(node smoke.js)";

const SMOKE_MODEL = "claude-haiku-4-5-20251001";
const MAX_TURNS = 8;
/** Worst case booked against the experiment ledger, per session. */
const MAX_EXPOSURE_USD = 1;

interface SmokeCase {
  name: string;
  grant: string;
  prompt: string;
  /** Files that must exist afterwards, with the content each must contain. */
  expect: Array<{ file: string; contains: string }>;
}

async function runCase(
  sandbox: string,
  smokeCase: SmokeCase,
): Promise<{ passed: boolean; lines: string[]; costUsd: number | null }> {
  const lines: string[] = [];
  const host = nodeRunnerHost();

  const result = await host.run({
    command: "claude",
    args: [
      "-p",
      smokeCase.prompt,
      "--output-format",
      "stream-json",
      "--verbose",
      "--model",
      SMOKE_MODEL,
      "--allowedTools",
      smokeCase.grant,
      "--max-turns",
      String(MAX_TURNS),
    ],
    cwd: sandbox,
    timeoutMs: 5 * 60 * 1000,
  });

  const parsed = parseStreamJson(result.stdout, {
    exitCode: result.exitCode,
    timedOut: result.timedOut,
  });

  let passed = true;
  const say = (ok: boolean, text: string) => {
    if (!ok) passed = false;
    lines.push(`  [${ok ? "PASS" : "FAIL"}] ${text}`);
  };

  say(result.exitCode === 0 && !result.timedOut, `session exited ${result.exitCode}${result.timedOut ? " (TIMED OUT)" : ""}`);
  say(parsed.sessionId !== null, `session id ${parsed.sessionId ?? "MISSING"}`);
  say(
    parsed.toolDenialCount === 0,
    parsed.toolDenialCount === 0
      ? "zero permission denials"
      : `${parsed.toolDenialCount} permission denial(s): ${JSON.stringify(parsed.toolDenialsByName)}`,
  );
  for (const expectation of smokeCase.expect) {
    const path = join(sandbox, expectation.file);
    const exists = existsSync(path);
    const content = exists ? readFileSync(path, "utf8") : "";
    say(
      exists && content.includes(expectation.contains),
      `${expectation.file} ${exists ? `exists and ${content.includes(expectation.contains) ? "carries" : "MISSES"} "${expectation.contains}"` : "DOES NOT EXIST"}`,
    );
  }
  lines.push(
    `  tools used: ${JSON.stringify(parsed.toolCallsByName ?? {})}; ${parsed.responses.length} response(s); cost ${parsed.reportedCostUsd === null ? "unreported" : `$${parsed.reportedCostUsd.toFixed(4)}`}`,
  );

  return { passed, lines, costUsd: parsed.reportedCostUsd };
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const confirm = argv.find((arg) => arg.startsWith("--confirm="))?.split("=")[1];

  if (process.env.RUN_PAID_BENCHMARKS !== "true" || confirm !== "smoke-tools") {
    process.stdout.write(
      "REFUSED: this smoke test makes two small paid model calls. It requires RUN_PAID_BENCHMARKS=true and --confirm=smoke-tools, typed deliberately.\n",
    );
    process.exitCode = 1;
    return;
  }

  const repoRoot = findRepoRoot(process.cwd(), existsSync) ?? process.cwd();
  loadBenchmarkEnvFile(repoRoot);
  if (!process.env.ANTHROPIC_API_KEY) {
    process.stdout.write("REFUSED: ANTHROPIC_API_KEY is not set; the smoke session would bill the subscription.\n");
    process.exitCode = 1;
    return;
  }

  // ---- the run-count grant, before anything can spend ----------------------
  // The smoke is a paid call like any other and consumes committed quota
  // (auth-6-smoke for experiment 4). What this smoke proves: the INSTALLED
  // CLI still honors the frozen tool-grant identifiers and stream-json shape.
  // The express-toolchain proof was obtained free (host-spawned npm test /
  // lint at the pin), and this consumption note records that division.
  const smokeRunId = argv.includes("--semver")
    ? "smoke-tools-semver"
    : argv.includes("--second-repo")
      ? "smoke-tools-second-repo"
      : "smoke-tools";
  const grant = consumePaidRunAuthorization({
    taskId: smokeRunId,
    runId: smokeRunId,
    startedAt: new Date().toISOString(),
  });
  if (!grant.allowed) {
    process.stdout.write(`REFUSED: ${grant.refusal}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write(
    `paid-run authorization: consumed one slot of "${grant.authorizationId}" (${grant.remainingAfter} remaining)\n`,
  );

  // ---- the budget gate, before anything can spend --------------------------
  const reservation = reserveExperimentSpend({
    kind: "smoke",
    runId: smokeRunId,
    maxExposureUsd: MAX_EXPOSURE_USD * 2,
    at: new Date().toISOString(),
    note: `two ${SMOKE_MODEL} sessions, ${MAX_TURNS}-turn ceiling each, proving the ${IMPLEMENTATION_GRANT} and evaluator-style grants on the installed CLI`,
  });
  process.stdout.write(`experiment budget: ${reservation.reason}\n\n`);
  if (!reservation.allowed) {
    process.exitCode = 1;
    return;
  }

  const sandbox = join(repoRoot, ".benchmark-checkouts", "smoke-tools");
  rmSync(sandbox, { recursive: true, force: true });
  mkdirSync(sandbox, { recursive: true });
  const nonce = `nonce-${process.pid}`;
  writeFileSync(join(sandbox, "notes.txt"), `${nonce}\n`, "utf8");
  writeFileSync(
    join(sandbox, "smoke.js"),
    `require("node:fs").writeFileSync("proof.txt", "smoke-exec-ok\\n"); console.log("smoke-exec-ok");\n`,
    "utf8",
  );

  const cases: SmokeCase[] = [
    {
      name: `implementation grant: ${IMPLEMENTATION_GRANT}`,
      grant: IMPLEMENTATION_GRANT,
      prompt: [
        "Do exactly these three things in the current directory, then stop:",
        "1. Read the file notes.txt.",
        "2. Create a file named result.txt whose entire content is the single line: SMOKE-OK-<the value you read from notes.txt>",
        "3. Run the command `node smoke.js` using your Bash tool.",
      ].join("\n"),
      expect: [
        { file: "result.txt", contains: `SMOKE-OK-${nonce}` },
        { file: "proof.txt", contains: "smoke-exec-ok" },
      ],
    },
    {
      name: `evaluator-style grant: ${EVALUATOR_GRANT}`,
      grant: EVALUATOR_GRANT,
      prompt: [
        "Do exactly these two things in the current directory, then stop:",
        "1. Read the file notes.txt and tell me its content.",
        "2. Run the command `node smoke.js` using your Bash tool.",
      ].join("\n"),
      expect: [{ file: "proof.txt", contains: "smoke-exec-ok" }],
    },
  ];

  let allPassed = true;
  let totalCost = 0;
  let costKnown = true;

  for (const smokeCase of cases) {
    // proof.txt is deleted between cases so each proves its own execution.
    rmSync(join(sandbox, "proof.txt"), { force: true });
    process.stdout.write(`${smokeCase.name}\n`);
    const outcome = await runCase(sandbox, smokeCase);
    for (const line of outcome.lines) process.stdout.write(`${line}\n`);
    process.stdout.write("\n");
    allPassed = allPassed && outcome.passed;
    if (outcome.costUsd === null) costKnown = false;
    else totalCost += outcome.costUsd;
  }

  const settlement = settleExperimentSpend(
    reservation.entryId as string,
    costKnown ? totalCost : null,
    new Date().toISOString(),
  );
  process.stdout.write(`experiment budget: ${settlement.reason}\n`);

  process.stdout.write(
    allPassed
      ? "\nVERDICT: the grants work. Reading, writing and command execution all succeeded with zero permission denials under the exact identifiers the next frozen record will carry.\n"
      : "\nVERDICT: FAILED. Do not freeze a record with these grants; diagnose first.\n",
  );
  if (!allPassed) process.exitCode = 1;
}

main().catch((error: unknown) => {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
});
