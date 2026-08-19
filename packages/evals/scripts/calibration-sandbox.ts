/**
 * CALIBRATION SANDBOX RUNNER (free, local, deterministic).
 *
 * Compares candidate benchmark objects against the current model on the
 * three benchmark tasks (scored against confirmatory measured medians) and
 * the three large-plan fixtures, and runs the invariant battery under each
 * candidate. Nothing here changes a production default.
 *
 *   pnpm --filter @cba/evals run calibration:sandbox [-- --out=path.md]
 */
import { writeFileSync } from "node:fs";

import { DEFAULT_AI_USAGE_BENCHMARKS } from "@cba/core";

import { readBenchmarkRecords } from "../src/benchmark/index";
import {
  runCalibrationSandbox,
  type CandidateReport,
  type SandboxCandidate,
} from "../src/calibration/sandbox";

const T = (optimistic: number, expected: number, pessimistic: number) => ({
  optimistic,
  expected,
  pessimistic,
});

/**
 * The initial candidate set. A is a deliberate NEGATIVE CONTROL; B is the
 * minimal joint fix of the shared time anchor; C is the empirical
 * operating-point re-anchor the measurements would suggest if one ignored
 * every generalization warning. The phase's calibration analyst extends or
 * replaces these; the sandbox itself has no opinion.
 */
export const INITIAL_CANDIDATES: SandboxCandidate[] = [
  {
    id: "A-naive-hours-only",
    name: "Naive time-anchor fix (negative control)",
    layer: "A (execution)",
    rationale:
      "Divides agentHoursPerEffortHour by ~100 to match measured session time and touches " +
      "nothing else. Included to DEMONSTRATE the compensating-error structure: tokens route " +
      "through hours x burn, so fixing hours alone should collapse the token forecast ~100x " +
      "below its already-overpredicting level, i.e. ~20x UNDER measurement.",
    benchmarks: {
      ...DEFAULT_AI_USAGE_BENCHMARKS,
      agentHoursPerEffortHour: T(0.012, 0.02, 0.04),
    },
  },
  {
    id: "B-joint-time-reanchor",
    name: "Joint time re-anchor (loops preserved)",
    layer: "A (execution)",
    rationale:
      "Re-anchors the SHARED time constant once, in both places it appears: hours / 100 AND " +
      "loops-per-hour x 100, so loop COUNT (and therefore tokens) is unchanged while agent-hours " +
      "drop to the measured scale. The top-down burn anchor moves with them (x100) since burn is " +
      "tokens over hours. Tests whether the time error can be fixed without touching the token " +
      "chain that measured only ~5x over.",
    benchmarks: {
      ...DEFAULT_AI_USAGE_BENCHMARKS,
      agentHoursPerEffortHour: T(0.012, 0.02, 0.04),
      loopsPerHourByComplexity: { simple: 1000, medium: 800, complex: 600 },
      topDownBurnPerAgentHour: T(30_000_000, 50_000_000, 90_000_000),
    },
  },
  {
    id: "C-measured-operating-point",
    name: "Empirical operating-point re-anchor (over-fit probe)",
    layer: "A (execution)",
    rationale:
      "Sets every execution constant to the confirmatory measured medians (2h feature task): " +
      "hours anchor ~0.0094, ~550 requests/hour, cache-first composition, measured burn band. " +
      "This is the 'fit the benchmark' candidate the mandate warns against - included to show " +
      "WHERE it breaks: it should match the 2h tasks nearly exactly, overpredict the 4h task " +
      "~2x (measured tokens were flat in size), and collide with the un-overridable Layer-3 " +
      "plausibility bounds.",
    benchmarks: {
      ...DEFAULT_AI_USAGE_BENCHMARKS,
      agentHoursPerEffortHour: T(0.005, 0.0094, 0.028),
      loopsPerHourByComplexity: { simple: 600, medium: 550, complex: 400 },
      perLoopTokens: {
        uncachedInput: T(1, 2, 20),
        cachedRead: T(45_000, 55_000, 68_000),
        tool: T(100, 500, 2_000),
        output: T(400, 1_000, 2_000),
      },
      cacheWriteFractionOfCachedRead: 0.113,
      topDownBurnPerAgentHour: T(13_000_000, 22_000_000, 33_000_000),
    },
  },
];

function formatReport(reports: CandidateReport[]): string {
  const lines: string[] = ["# Calibration sandbox report", ""];
  for (const report of reports) {
    lines.push(`## ${report.candidate.id}: ${report.candidate.name}`);
    lines.push("", `Layer: ${report.candidate.layer}`, "", report.candidate.rationale, "");

    lines.push("### Benchmark tasks (vs confirmatory measured medians)", "");
    lines.push(
      "| Task | Effort | Tokens cur | Tokens cand | Measured | Cand/meas | Hours cur | Hours cand | Measured | Validation cur -> cand |",
    );
    lines.push("|---|---|---|---|---|---|---|---|---|---|");
    for (const task of report.tasks) {
      const measured = task.measured;
      lines.push(
        `| ${task.taskId} | ${task.humanEquivalentEffortHours}h | ${task.current.tokensExpected.toLocaleString()} | ` +
          `${task.candidate.tokensExpected.toLocaleString()} | ${measured ? measured.tokens.toLocaleString() : "-"} | ` +
          `${measured ? (task.candidate.tokensExpected / measured.tokens).toFixed(2) + "x" : "-"} | ` +
          `${task.current.agentHoursExpected} | ${task.candidate.agentHoursExpected} | ` +
          `${measured ? measured.hours : "-"} | ${task.current.validationStatus} -> ${task.candidate.validationStatus} |`,
      );
    }
    lines.push("");

    lines.push("### Large-plan fixtures (per comparable plan)", "");
    lines.push("| Fixture | Plan | Metric | Current | Candidate | Ratio |");
    lines.push("|---|---|---|---|---|---|");
    for (const plan of report.plans) {
      for (const row of plan.rows) {
        const ratio =
          row.current === 0 ? (row.candidate === 0 ? "1.00" : "inf") : (row.candidate / row.current).toFixed(2);
        lines.push(
          `| ${plan.fixture} | ${plan.planId} | ${row.metric} | ${row.current.toLocaleString()} | ${row.candidate.toLocaleString()} | ${ratio} |`,
        );
      }
      lines.push(
        `| ${plan.fixture} | ${plan.planId} | routingIdentical | ${plan.routingIdentical} | validation ${plan.validationCurrent ?? "-"} -> ${plan.validationCandidate ?? "-"} | |`,
      );
    }
    lines.push("");

    lines.push("### Invariant battery under the candidate", "");
    for (const entry of report.invariantFailures) {
      lines.push(
        `- ${entry.fixture}: ${entry.failures.length === 0 ? "all checks passed" : entry.failures.join("; ")}`,
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}

function main(): void {
  const outArg = process.argv.slice(2).find((arg) => arg.startsWith("--out="));
  const records = readBenchmarkRecords();
  const reports = runCalibrationSandbox(INITIAL_CANDIDATES, { records });
  const rendered = formatReport(reports);
  if (outArg) {
    const path = outArg.slice("--out=".length);
    writeFileSync(path, rendered, "utf8");
    process.stdout.write(`written: ${path}\n`);
  } else {
    process.stdout.write(rendered);
  }
}

main();
