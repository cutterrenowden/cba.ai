/**
 * ATTACH A MEASURED OUTCOME TO A FROZEN BENCHMARK RUN.
 *
 * ===========================================================================
 * THIS SCRIPT INVENTS NOTHING
 * ===========================================================================
 *
 * It reads the frozen record `benchmark:freeze` wrote, takes the measurements
 * a human supplies, and writes the record back with an outcome. Everything it
 * is not given, it refuses to guess:
 *
 *   - a missing required measurement is not defaulted. The script re-writes
 *     the record as `unavailable` with a `blockedOn` naming exactly which of
 *     the six is missing, which is a more useful artifact than a record with
 *     a zero in it.
 *   - the forecast is COPIED from the frozen record, never recomputed. There
 *     is no code path in this script that calls the estimator, so a forecast
 *     cannot be quietly re-derived once the outcome is known.
 *   - the frozen record must already be committed to git. "We forecast that
 *     beforehand" is only checkable if the beforehand version is in history,
 *     and a frozen file that is still uncommitted when the outcome arrives
 *     could have been written at any point. The refusal is the guarantee.
 *
 * ===========================================================================
 * WHAT A PROVIDER EXPORT GIVES YOU, AND WHAT IT DOES NOT
 * ===========================================================================
 *
 * With `--usage-export`, `--window-from` and `--window-to`, the script
 * ingests a provider usage export and fills total tokens, tokens by type,
 * tokens by model, and cost when the export carries a cost column. It
 * attributes those, and only those, to `provider_usage_export`.
 *
 * It fills NO agent-hours, NO duration, NO scope and NO success flag from an
 * export, because an export does not contain them. Those four are `manual_*`
 * arguments, and they are the reason the six-field minimum is six fields and
 * not two.
 *
 * ===========================================================================
 * USAGE
 * ===========================================================================
 *
 *   pnpm --filter @cba/evals run benchmark:record -- \
 *     --run=cba-ai-layer1--cba-globtoregexp-test-expansion--r1 \
 *     --recorded-at=2026-08-11T18:00:00Z \
 *     --usage-export=./usage.json --window-from=2026-08-11 --window-to=2026-08-11 \
 *     --agent-hours=0.4 --duration-hours=0.6 --scope-fraction=1 \
 *     --task-completed=true --verified-by=tests_passing
 *
 * Without `--usage-export`, supply `--total-tokens` and `--cost-usd` by hand
 * and the whole record is attributed to `manual_entry`.
 *
 * `--dry-run` prints the record it would write and writes nothing.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  BenchmarkExecutionRecordSchema,
  type BenchmarkExecutionRecord,
  type BenchmarkMeasuredOutcome,
} from "@cba/contracts";

import {
  BENCHMARK_RESULTS_DIR,
  buildBenchmarkIndex,
  ingestProviderUsageExport,
  parseBenchmarkRecord,
  readBenchmarkRecords,
  recordRelativePath,
  serializeBenchmarkRecord,
  writeBenchmarkIndex,
  writeBenchmarkRecord,
} from "../src/benchmark/index";

function parseArgs(argv: string[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const arg of argv) {
    if (arg === "--") continue;
    if (!arg.startsWith("--")) throw new Error(`unrecognised argument "${arg}"`);
    const eq = arg.indexOf("=");
    if (eq < 0) map.set(arg.slice(2), "true");
    else map.set(arg.slice(2, eq), arg.slice(eq + 1));
  }
  return map;
}

function num(map: Map<string, string>, key: string): number | undefined {
  const raw = map.get(key);
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`--${key} must be a number`);
  return value;
}

/** Find the frozen record by run id, or by an explicit path. */
function loadFrozen(map: Map<string, string>, dir: string): { record: BenchmarkExecutionRecord; path: string } {
  const explicit = map.get("record");
  if (explicit) {
    return { record: parseBenchmarkRecord(readFileSync(explicit, "utf8")), path: explicit };
  }
  const runId = map.get("run");
  if (!runId) throw new Error("--run=<runId> or --record=<path to the frozen record> is required");
  const found = readBenchmarkRecords(dir).find((r) => r.runId === runId);
  if (!found) throw new Error(`no record with runId "${runId}" under ${dir}`);
  return { record: found, path: join(dir, recordRelativePath(found)) };
}

/**
 * The frozen record must be in git history, unmodified.
 *
 * `git status --porcelain <path>` printing nothing means the file on disk is
 * the file git has. An untracked or modified frozen record could have been
 * written after the run, which is precisely the thing the whole
 * forecast-before-execution mechanism exists to rule out.
 */
function assertFrozenIsCommitted(path: string): void {
  let status: string;
  try {
    status = execFileSync("git", ["status", "--porcelain", "--", path], {
      encoding: "utf8",
    }).trim();
  } catch {
    throw new Error(
      `could not ask git about ${path}. The frozen forecast has to be in version control before an outcome is attached to it; without that, "forecast before execution" is an assertion rather than a fact.`,
    );
  }
  if (status.length > 0) {
    throw new Error(
      `the frozen record ${path} is uncommitted or modified (git says: ${status}).\n` +
        "Commit it as it was BEFORE the run, then re-run this script. A frozen forecast that is not in history could have been written after the outcome was known.",
    );
  }
}

async function main(): Promise<void> {
  const map = parseArgs(process.argv.slice(2));
  const dir = map.get("dir") ?? BENCHMARK_RESULTS_DIR;
  const dryRun = map.has("dry-run");

  const { record: frozen, path } = loadFrozen(map, dir);
  if (frozen.outcome.status === "measured") {
    throw new Error(
      `run "${frozen.runId}" already carries a measured outcome. Attaching a second one would overwrite a measurement; write a new repetition instead.`,
    );
  }
  if (!dryRun) assertFrozenIsCommitted(path);

  const recordedAt = map.get("recorded-at");
  if (!recordedAt) throw new Error("--recorded-at=<ISO timestamp> is required");

  // ---- what a usage export can give ---------------------------------------
  let totalTokens = num(map, "total-tokens");
  let costUsd = num(map, "cost-usd");
  let tokensByType: BenchmarkMeasuredOutcome["tokensByType"];
  let tokensByModel: BenchmarkMeasuredOutcome["tokensByModel"];
  const sourceByField: Record<string, string> = {};
  const measurementNotes: string[] = [];
  let source: BenchmarkMeasuredOutcome["source"] = "manual_entry";

  const exportPath = map.get("usage-export");
  if (exportPath) {
    const from = map.get("window-from");
    const to = map.get("window-to");
    if (!from || !to) {
      throw new Error("--usage-export requires --window-from=YYYY-MM-DD and --window-to=YYYY-MM-DD");
    }
    const usage = ingestProviderUsageExport(JSON.parse(readFileSync(exportPath, "utf8")), {
      from,
      to,
    });
    if (usage.rowsUsed === 0) {
      throw new Error(
        `no row of ${exportPath} falls inside ${from}..${to}. That is a mis-set window or the wrong export, not a zero-token run.`,
      );
    }
    totalTokens = usage.totalTokens;
    tokensByType = usage.tokensByType;
    tokensByModel = usage.tokensByModel;
    if (usage.costUsd !== null) costUsd = usage.costUsd;
    source = "provider_usage_export";
    sourceByField.tokensByType = usage.source;
    sourceByField.tokensByModel = usage.source;
    measurementNotes.push(...usage.notes);
  }

  // ---- what only a human can give -----------------------------------------
  const agentHours = num(map, "agent-hours");
  const durationHours = num(map, "duration-hours");
  const scopeFraction = num(map, "scope-fraction");

  const missing: string[] = [];
  if (totalTokens === undefined) missing.push("actualTotalTokens (--total-tokens or --usage-export)");
  if (costUsd === undefined) missing.push("actualAiCostUsd (--cost-usd, or an export with a cost column)");
  if (agentHours === undefined) missing.push("actualActiveAgentHours (--agent-hours; MANUAL, no export contains it)");
  if (durationHours === undefined) missing.push("actualDurationHours (--duration-hours; MANUAL)");
  if (scopeFraction === undefined) missing.push("completedScopeFraction (--scope-fraction; MANUAL)");

  if (missing.length > 0) {
    // The honest outcome, not a partial measurement with holes filled in.
    const stillBlocked: BenchmarkExecutionRecord = BenchmarkExecutionRecordSchema.parse({
      ...frozen,
      recordedAt,
      outcome: {
        status: "unavailable",
        reason:
          "An outcome was attempted and could not be completed: one or more of the six required measurements was not supplied. Nothing was defaulted; a record with an invented number in it is worse than a record that says it is missing one.",
        blockedOn: missing.map((entry) => `supply ${entry}`),
        attemptedSources: exportPath ? ["provider_usage_export"] : ["manual_entry"],
      },
    });
    if (dryRun) {
      process.stdout.write(serializeBenchmarkRecord(stillBlocked));
    } else {
      writeBenchmarkRecord(stillBlocked, { dir });
      writeBenchmarkIndex(buildBenchmarkIndex(readBenchmarkRecords(dir)), { dir });
    }
    process.stderr.write(
      `outcome NOT recorded as measured. Missing:\n  ${missing.join("\n  ")}\n`,
    );
    process.exitCode = 1;
    return;
  }

  const taskCompleted = map.get("task-completed");
  const verifiedBy = map.get("verified-by");
  const success =
    taskCompleted === undefined
      ? undefined
      : {
          taskCompleted: taskCompleted === "true",
          verifiedBy: (verifiedBy ?? "not_verified") as
            | "tests_passing"
            | "acceptance_criteria"
            | "human_review"
            | "not_verified",
        };
  if (success) sourceByField.success = "manual_entry";

  measurementNotes.push(
    "Active agent-hours, elapsed duration and completed scope were supplied by hand. No provider usage export contains any of them.",
  );

  const outcome: BenchmarkMeasuredOutcome = {
    status: "measured",
    actualTotalTokens: totalTokens!,
    actualAiCostUsd: costUsd!,
    actualActiveAgentHours: agentHours!,
    actualDurationHours: durationHours!,
    completedScopeFraction: scopeFraction!,
    source,
    ...(tokensByType ? { tokensByType } : {}),
    ...(tokensByModel ? { tokensByModel } : {}),
    ...(success ? { success } : {}),
    ...(Object.keys(sourceByField).length > 0
      ? { sourceByField: sourceByField as BenchmarkMeasuredOutcome["sourceByField"] }
      : {}),
    measurementNotes,
  };

  // preExecution is copied VERBATIM. Nothing here recomputes a forecast.
  const measured = BenchmarkExecutionRecordSchema.parse({
    ...frozen,
    recordedAt,
    preExecution: frozen.preExecution,
    outcome,
  });

  if (dryRun) {
    process.stdout.write(serializeBenchmarkRecord(measured));
    return;
  }

  const written = writeBenchmarkRecord(measured, { dir });
  const index = buildBenchmarkIndex(readBenchmarkRecords(dir));
  writeBenchmarkIndex(index, { dir });

  process.stdout.write(
    [
      `recorded: ${written}`,
      `measuredEvidenceCount is now ${index.measuredEvidenceCount}`,
      "",
      "The harness test \"holds no measured record today\" will now FAIL. That failure is",
      "deliberate: a human has to look at what this corpus may claim now that it holds",
      "measured evidence, and update the assertion knowingly.",
      "",
    ].join("\n"),
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
});
