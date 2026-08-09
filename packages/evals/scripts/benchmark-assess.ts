/**
 * POST-RUN ASSESSMENT — the deterministic validity judge, then the numbers.
 *
 *   pnpm --filter @cba/evals run benchmark:assess -- --run=<runId>
 *
 * Reads the persisted record and applies, in order:
 *
 *   1. the deterministic validity gate (`assessCalibrationValidity`) — every
 *      check named, every failure classed; no model involved;
 *   2. ONLY IF VALID: the forecast comparison, the log-space decomposition of
 *      the token error, the data-quality accounting and the costs.
 *
 * An invalid run gets its diagnostics and NOTHING else: printing forecast
 * error next to an invalid execution is how a blocked run becomes a
 * "measurement" in somebody's notes. Free: reads files, calls nothing.
 */
import { isBenchmarkEvidence } from "@cba/contracts";

import {
  BENCHMARK_RESULTS_DIR,
  assessCalibrationValidity,
  compareBenchmarkRecord,
  describeExperimentBudget,
  describeValidity,
  readBenchmarkRecords,
} from "../src/benchmark/index";

function flag(name: string): string | undefined {
  const argv = process.argv.slice(2);
  const inline = argv.find((arg) => arg.startsWith(`--${name}=`));
  if (inline) return inline.split("=").slice(1).join("=");
  const at = argv.indexOf(`--${name}`);
  return at >= 0 ? argv[at + 1] : undefined;
}

const w = (line = "") => process.stdout.write(`${line}\n`);
const RULE = "=".repeat(78);
const pct = (value: number | null | undefined) =>
  value === null || value === undefined ? "n/a" : `${(value * 100).toFixed(1)}%`;
const num = (value: number | null | undefined) =>
  value === null || value === undefined ? "n/a" : value.toLocaleString("en-US");

function main(): void {
  const runId = flag("run");
  if (!runId) throw new Error("--run=<runId> is required");
  const dir = flag("dir") ?? BENCHMARK_RESULTS_DIR;
  const records = readBenchmarkRecords(dir);
  const record = records.find((candidate) => candidate.runId === runId);
  if (!record) throw new Error(`no record with runId "${runId}" under ${dir}`);

  const validity = assessCalibrationValidity(record);

  w(RULE);
  w(`VALIDITY GATE — ${runId}`);
  w(RULE);
  for (const name of validity.checked) {
    const failure = validity.failures.find((entry) => entry.detail.length > 0 && describeCheckMatch(name, entry.class));
    w(`  [${failure ? "FAIL" : "ok  "}] ${name}`);
  }
  if (validity.failures.length > 0) {
    w();
    w("  failures, classified:");
    for (const failure of validity.failures) w(`    ${failure.class}: ${failure.detail}`);
  }
  w();
  w(describeValidity(validity));
  w();
  w(`validCalibrationEvidence = ${validity.valid}`);
  w(`measuredEvidenceCount (whole store) = ${records.filter(isBenchmarkEvidence).length}`);

  const envelope = record.execution;
  const session = envelope?.session;
  const ledger = envelope?.directUsage;

  // ---- costs are reported for ANY run: money is money -----------------------
  w();
  w(RULE);
  w("COST");
  w(RULE);
  const implementation = ledger?.sessions.find((entry) => entry.role === "implementer")?.reportedCostUsd ?? null;
  const evaluator = ledger?.sessions.find((entry) => entry.role === "evaluator")?.reportedCostUsd ?? null;
  w(`  implementation session: ${implementation === null ? "not captured" : `$${implementation.toFixed(4)}`}`);
  w(`  evaluator session:      ${evaluator === null ? "not captured" : `$${evaluator.toFixed(4)}`}`);
  w(`  combined:               ${ledger?.reportedCostUsd == null ? "not captured" : `$${ledger.reportedCostUsd.toFixed(4)}`}`);
  w();
  for (const line of describeExperimentBudget().split("\n")) w(`  ${line}`);

  if (!validity.valid) {
    w();
    w("No forecast comparison is printed for an INVALID run: a number computed");
    w("against a broken execution reads as a measurement two files later.");
    process.exitCode = 2;
    return;
  }

  // ---- the record is valid: reveal and compare ------------------------------
  const forecast = record.preExecution.forecast;
  const outcome = record.outcome;
  if (outcome.status !== "measured") return; // unreachable when valid; typed narrow

  w();
  w(RULE);
  w("ARCHITECT FORECAST (frozen before execution) vs MEASURED");
  w(RULE);
  const ape = (predicted: number, actual: number) =>
    actual > 0 ? Math.abs(predicted - actual) / actual : null;
  const direction = (predicted: number, actual: number) =>
    predicted > actual ? "OVERestimated" : predicted < actual ? "UNDERestimated" : "exact";

  const rows: Array<[string, number, number]> = [
    ["total tokens", forecast.totalTokens.expected, outcome.actualTotalTokens],
    ["cost (USD)", forecast.costUsd.expected, outcome.actualAiCostUsd],
    ["active agent-hours", forecast.agentHours.expected, outcome.actualActiveAgentHours],
    [
      "tokens per agent-hour",
      forecast.totalTokens.expected / forecast.agentHours.expected,
      outcome.actualActiveAgentHours > 0 ? outcome.actualTotalTokens / outcome.actualActiveAgentHours : 0,
    ],
  ];
  for (const [label, predicted, actual] of rows) {
    w(
      `  ${label.padEnd(22)} predicted ${num(predicted).padStart(14)}  actual ${num(actual).padStart(14)}  APE ${pct(ape(predicted, actual)).padStart(8)}  ${direction(predicted, actual)}`,
    );
  }
  w();
  w(
    `  interval coverage: actual tokens ${num(outcome.actualTotalTokens)} vs practical range ${num(forecast.totalTokens.optimistic)} – ${num(forecast.totalTokens.pessimistic)}: ${
      outcome.actualTotalTokens >= forecast.totalTokens.optimistic && outcome.actualTotalTokens <= forecast.totalTokens.pessimistic ? "INSIDE" : "OUTSIDE"
    }`,
  );
  w(
    `  cost vs pessimistic ceiling: $${outcome.actualAiCostUsd.toFixed(4)} vs $${forecast.costUsd.pessimistic.toFixed(2)}: ${outcome.actualAiCostUsd <= forecast.costUsd.pessimistic ? "UNDER" : "OVER"}`,
  );

  if (outcome.tokensByType) {
    w();
    w("  measured token composition:");
    w(`    uncached input  ${num(outcome.tokensByType.uncachedInput)}`);
    w(`    cache creation  ${num(outcome.tokensByType.cacheWrite)}`);
    w(`    cache read      ${num(outcome.tokensByType.cachedRead)}`);
    w(`    output          ${num(outcome.tokensByType.output)}`);
  }
  if (session) {
    w();
    w(
      `  session: ${session.turnCount ?? "?"} turn(s), ${session.elapsedHours.toFixed(4)}h elapsed, exit ${session.exitStatus}; completion ${pct(outcome.completedScopeFraction)} scope, evaluator taskCompleted=${envelope?.evaluation?.taskCompleted}`,
    );
  }

  w();
  w(RULE);
  w("WHY — the harness's own log-space decomposition of the token error");
  w(RULE);
  const comparison = compareBenchmarkRecord(record);
  const chain = comparison.chains.find((candidate) => candidate.terminal === "tokens");
  for (const factor of chain?.factors ?? []) {
    w(
      `  ${factor.factor.padEnd(24)} logRatio ${factor.logRatio === null ? "     n/a" : factor.logRatio.toFixed(4).padStart(8)}  share of |error| ${pct(factor.shareOfExplainedMagnitude).padStart(8)}`,
    );
  }
  if (chain?.dominant) {
    w();
    w(`  largest contributor: ${chain.dominant.label} (${pct(chain.dominant.share)} of explained magnitude)`);
  }
  w(`  chain closes: ${chain?.closes} (residual ${chain?.residualLogRatio?.toExponential(2) ?? "n/a"})`);
  w();
  for (const statement of comparison.statements) w(`  ${statement}`);
}

/** Map a check name to whether a failure class belongs to it, for display. */
function describeCheckMatch(checkName: string, failureClass: string): boolean {
  const map: Record<string, string[]> = {
    "outcome is measured": ["no_measured_outcome"],
    "record is measured evidence (class + outcome)": ["not_measured_evidence"],
    "record is not superseded": ["superseded_record"],
    "execution envelope exists": ["no_execution_envelope"],
    "mode is live": ["not_a_live_run"],
    "session telemetry exists": ["no_session_telemetry"],
    "executor reached a completed terminal state": ["executor_terminal_state"],
    "every counted response was served by the frozen model": ["wrong_model_served"],
    "no frozen-config tool was refused by the permission system": ["executor_blocked_by_permissions"],
    "change surface within limits and not truncated": ["change_surface_exceeded"],
    "deterministic acceptance ran": ["acceptance_never_ran"],
    "independent evaluator ran": ["evaluator_missing"],
    "per-response ledger exists and is measurable": ["ledger_missing", "ledger_not_measurable"],
    "no API response is counted more than once": ["duplicate_response_accounting"],
    "reconciliation exists and chose the direct measurement": ["reconciliation_missing", "reconciliation_not_direct"],
    "implementation cost captured": ["implementation_cost_missing"],
    "evaluator cost captured": ["evaluator_cost_missing"],
    "elapsed duration captured and positive": ["duration_missing"],
    "envelope has no blockers": ["envelope_blocked"],
    "no pipeline failure is recorded": ["pipeline_failure_recorded"],
  };
  return (map[checkName] ?? []).includes(failureClass);
}

main();
