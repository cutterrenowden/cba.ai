/**
 * ONE COMMAND: PREPARE, EXECUTE, MEASURE, EVALUATE.
 *
 * ===========================================================================
 * IT IS A DRY RUN UNLESS YOU SAY OTHERWISE
 * ===========================================================================
 *
 *   pnpm --filter @cba/evals run benchmark:run -- \
 *     --run=cba-ai-layer1--cba-globtoregexp-test-expansion--r1
 *
 * That walks the whole flow — verifies the frozen record is committed and
 * unmodified, plans the isolated checkout, builds the exact agent argv,
 * resolves the attribution window, plans the acceptance commands, plans the
 * evaluator session, and writes an `unavailable` record listing every blocker
 * — and spawns nothing, calls nothing, and bills nothing.
 *
 * READ THE PRINTED ARGV BEFORE PAYING FOR IT. Flag spellings drift between CLI
 * versions and this repository cannot verify them against an installed binary.
 * The dry run prints the command; check it against your `claude --help`.
 *
 * ===========================================================================
 * A LIVE RUN NEEDS ALL FOUR
 * ===========================================================================
 *
 *   RUN_PAID_BENCHMARKS=true \
 *   pnpm --filter @cba/evals run benchmark:run -- \
 *     --run=cba-ai-layer1--cba-globtoregexp-test-expansion--r1 \
 *     --live \
 *     --max-cost-usd=10 \
 *     --batch-max-cost-usd=12 \
 *     --billing=api_credits \
 *     --confirm=cba-ai-layer1--cba-globtoregexp-test-expansion--r1
 *
 * The confirmation is the run id typed back, and it is checked against the
 * cost estimate that was computed from the frozen forecast's PESSIMISTIC
 * value. There is no `--yes`.
 *
 * ===========================================================================
 * NO ADMIN API KEY IS NEEDED
 * ===========================================================================
 *
 * The run measures itself: every model response it controls is counted at the
 * response, associated with the run id, and checked against the runtime's own
 * roll-up so a call the harness could not see is a REFUSAL rather than a
 * quietly smaller number. `ANTHROPIC_ADMIN_KEY` and the two attribution
 * identifiers add a provider-side second opinion when they exist — and an
 * Individual Console account cannot create them, which no longer matters.
 *
 * Check what is set, without printing anything:
 *
 *   pnpm --filter @cba/evals run benchmark:preflight
 *
 * ===========================================================================
 * REPEATED RUNS
 * ===========================================================================
 *
 * `--run` may be given more than once, or as a comma-separated list. Each id
 * is a SEPARATE frozen record with its own file, its own fresh checkout, and
 * its own outcome; nothing is averaged and nothing is overwritten. The batch
 * ceiling is shared across them, and a run that would breach it aborts the
 * batch rather than being trimmed.
 */
import { join } from "node:path";

import {
  AUTO_RUNNER_VERSION,
  BatchBudget,
  BENCHMARK_RESULTS_DIR,
  buildBenchmarkIndex,
  compareBenchmarkRecord,
  DEFAULT_MAX_COST_PER_BATCH_USD,
  DEFAULT_MAX_COST_PER_RUN_USD,
  describeEnvFileApplication,
  envFileWarnings,
  loadBenchmarkEnvFile,
  nodeRunnerHost,
  readBenchmarkRecords,
  recordRelativePath,
  renderStep,
  runBenchmarkPipeline,
  serializeBenchmarkRecord,
  writeBenchmarkIndex,
  writeBenchmarkRecord,
  type BillingMode,
} from "../src/benchmark/index";

function parseArgs(argv: string[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const arg of argv) {
    if (arg === "--") continue;
    if (!arg.startsWith("--")) throw new Error(`unrecognised argument "${arg}"`);
    const eq = arg.indexOf("=");
    const key = eq < 0 ? arg.slice(2) : arg.slice(2, eq);
    const value = eq < 0 ? "true" : arg.slice(eq + 1);
    map.set(key, [...(map.get(key) ?? []), value]);
  }
  return map;
}

function one(map: Map<string, string[]>, key: string): string | undefined {
  return map.get(key)?.[0];
}

function numberOrUndefined(map: Map<string, string[]>, key: string): number | undefined {
  const raw = one(map, key);
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`--${key} must be a number`);
  return value;
}

async function main(): Promise<void> {
  const map = parseArgs(process.argv.slice(2));
  const dir = one(map, "dir") ?? BENCHMARK_RESULTS_DIR;
  const repoRoot = one(map, "repo-root") ?? process.cwd();

  // Credentials are loaded BEFORE anything reads the environment: the host,
  // the cost guard and the Admin query all read `process.env` at the moment
  // they need it, so filling gaps here reaches all three. This cannot turn a
  // dry run into a paid one — the file may carry credentials and nothing else,
  // and `RUN_PAID_BENCHMARKS` in it is refused loudly rather than applied.
  const envFile = loadBenchmarkEnvFile(repoRoot);
  for (const warning of envFileWarnings(envFile)) process.stderr.write(`${warning}\n`);

  const live = map.has("live");
  const mode = live ? ("live" as const) : ("dry_run" as const);

  const runIds = (map.get("run") ?? [])
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  if (runIds.length === 0) {
    throw new Error(
      "--run=<runId> is required (repeat it, or comma-separate, to run a batch). Each id is a separate frozen record with its own file; nothing is averaged and nothing is overwritten.",
    );
  }

  const perRunUsd = numberOrUndefined(map, "max-cost-usd");
  const batchUsd = numberOrUndefined(map, "batch-max-cost-usd");
  if (live && (perRunUsd === undefined || batchUsd === undefined)) {
    throw new Error(
      `a live run requires --max-cost-usd and --batch-max-cost-usd explicitly. The recommended values are ${DEFAULT_MAX_COST_PER_RUN_USD} and ${DEFAULT_MAX_COST_PER_BATCH_USD}; they are not applied for you, because a limit nobody typed is a limit nobody chose.`,
    );
  }

  const billing = one(map, "billing");
  if (billing !== undefined && billing !== "subscription" && billing !== "api_credits") {
    throw new Error("--billing must be subscription or api_credits");
  }

  const host = nodeRunnerHost();
  const budget = new BatchBudget(batchUsd ?? Number.POSITIVE_INFINITY);
  const records = readBenchmarkRecords(dir);
  const checkoutRoot = one(map, "checkout-root") ?? join(repoRoot, ".benchmark-checkouts");

  process.stdout.write(
    [
      "",
      `MODE: ${mode.toUpperCase()}${live ? "" : "  (nothing will be executed, called, or billed)"}`,
      `runs: ${runIds.join(", ")}`,
      `runner: ${AUTO_RUNNER_VERSION}`,
      describeEnvFileApplication(envFile),
      "",
    ].join("\n"),
  );

  let failures = 0;

  for (const runId of runIds) {
    const frozen = records.find((record) => record.runId === runId);
    if (!frozen) {
      process.stderr.write(`no frozen record with runId "${runId}" under ${dir}\n`);
      failures += 1;
      continue;
    }
    const recordPath = join(dir, recordRelativePath(frozen));

    process.stdout.write(`\n${"=".repeat(78)}\n${runId}\n${"=".repeat(78)}\n`);

    const result = await runBenchmarkPipeline(host, {
      mode,
      recordPath,
      repoRoot,
      checkoutSource: one(map, "checkout-source") ?? repoRoot,
      // A fresh directory per run. Repeated executions of the same task never
      // share a checkout: the second one would start from the first one's
      // edits, and its token count would describe a different task.
      checkoutDestination: join(checkoutRoot, runId),
      limits: { perRunUsd, perBatchUsd: batchUsd },
      confirmation: one(map, "confirm"),
      declaredBillingMode: billing as BillingMode | undefined,
      batchSpentUsd: budget.spentUsd,
      maxTurns: numberOrUndefined(map, "max-turns"),
      agentBinary: one(map, "agent-binary"),
      evaluatorModelId: one(map, "evaluator-model"),
    });

    for (const line of result.log) process.stdout.write(`  ${line}\n`);

    if (!live && map.has("print-steps")) {
      process.stdout.write("\n  planned steps:\n");
      for (const step of result.steps) process.stdout.write(`    ${renderStep(step)}\n`);
    }

    if (result.abortedBecause) {
      process.stderr.write(`\n  ABORTED: ${result.abortedBecause}\n`);
      failures += 1;
      continue;
    }

    if (result.record === null) {
      failures += 1;
      continue;
    }

    budget.charge(frozen.preExecution.forecast.costUsd.pessimistic);
    if (result.record.outcome.status === "measured") {
      budget.settle(
        frozen.preExecution.forecast.costUsd.pessimistic,
        result.record.outcome.actualAiCostUsd,
      );
    }

    if (map.has("dry-write") || !live) {
      // A dry run does not overwrite the frozen record on disk. Printing it is
      // enough to see what would have been written, and rewriting a committed
      // frozen forecast from a run that executed nothing is exactly the thing
      // the whole freeze/verify mechanism exists to prevent.
      process.stdout.write(`\n  (dry run: the record below was NOT written to ${recordPath})\n`);
      if (map.has("print-record")) {
        process.stdout.write(serializeBenchmarkRecord(result.record));
      }
    } else {
      const written = writeBenchmarkRecord(result.record, { dir });
      writeBenchmarkIndex(buildBenchmarkIndex(readBenchmarkRecords(dir)), { dir });
      process.stdout.write(`\n  written: ${written}\n`);
    }

    const comparison = compareBenchmarkRecord(result.record);
    process.stdout.write("\n  predicted against actual:\n");
    for (const statement of comparison.statements) {
      process.stdout.write(`    ${statement}\n`);
    }

    if (result.record.outcome.status !== "measured") failures += 1;
  }

  process.stdout.write(
    `\n${"=".repeat(78)}\nbatch spend (authorised worst case, settled to actual where known): $${budget.spentUsd.toFixed(2)}\n`,
  );

  if (failures > 0) {
    process.stderr.write(
      `\n${failures} run(s) produced no measurement. In dry-run mode that is the expected outcome: a dry run measures nothing by design.\n`,
    );
    if (live) process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
});
