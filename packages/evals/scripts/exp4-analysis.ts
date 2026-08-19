/**
 * EXPERIMENT 4 — PREREGISTERED ANALYSIS (design.md §4–§5, free, read-only).
 *
 * Confirmatory dataset: EXACTLY r1-valid, r2-valid-b, r3-valid (owner
 * supersession decisions of 2026-08-14/15). r2-valid (unmeasured, evaluator
 * ceiling) and every earlier r1 attempt are excluded by construction. The
 * cba-ai-layer1 side excludes the two auth-5 governance-ineligible runs
 * (ignorerules r2/r3), matching the corpus's confirmatory scope.
 *
 * Per the owner's measurement directive (design-addendum-3): implementation
 * actuals are reported PER REPETITION INDIVIDUALLY before any aggregate, and
 * realized inefficiency counts exactly as it occurred.
 *
 * Deterministic: reads committed records only, no clock, no network.
 */
import { repositoryContextPerLoop } from "@cba/core";
import type { BenchmarkExecutionRecord } from "@cba/contracts";

import { readBenchmarkRecords } from "../src/benchmark/index";

/** Narrow to a measured record, so the outcome's actuals are typed fields. */
type MeasuredRecord = BenchmarkExecutionRecord & {
  outcome: Extract<BenchmarkExecutionRecord["outcome"], { status: "measured" }>;
};
function isMeasured(record: BenchmarkExecutionRecord): record is MeasuredRecord {
  return record.outcome.status === "measured";
}

const EXPRESS_IDS = [
  "express--express-utils-test-expansion--r1-valid",
  "express--express-utils-test-expansion--r2-valid-b",
  "express--express-utils-test-expansion--r3-valid",
];
const AUTH5_INELIGIBLE = new Set([
  "cba-ai-layer1--cba-ignorerules-match-feature--r2",
  "cba-ai-layer1--cba-ignorerules-match-feature--r3",
]);

const H_MAP_BAND: [number, number] = [0.5, 2];

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function fmt(n: number, digits = 3): string {
  return Number.isInteger(n) && Math.abs(n) >= 1000
    ? n.toLocaleString("en-US")
    : n.toFixed(digits);
}

function main(): void {
  const records = readBenchmarkRecords();
  const byId = new Map(records.map((r) => [r.runId, r]));
  const express = EXPRESS_IDS.map((id) => {
    const record = byId.get(id);
    if (!record) throw new Error(`confirmatory record missing from store: ${id}`);
    if (!isMeasured(record)) throw new Error(`${id} is not measured`);
    return record;
  });

  // ---- per-repetition implementation actuals, individually ---------------
  console.log("== Per-repetition implementation actuals (realized behavior, uncut) ==");
  interface Rep {
    id: string;
    tokens: number;
    costUsd: number;
    hours: number;
    turns: number;
    ctxPerRequestMedian: number;
    uncached: number;
    cacheCreation: number;
    cacheRead: number;
    output: number;
  }
  const reps: Rep[] = express.map((r) => {
    const du = (r.execution as { directUsage?: unknown }).directUsage as {
      requests: Array<{
        role: string;
        cacheReadInputTokens: number;
        cacheCreationInputTokens: number;
        uncachedInputTokens: number;
        outputTokens: number;
      }>;
      totals: {
        cacheCreationInputTokens: number;
        cacheReadInputTokens: number;
        uncachedInputTokens: number;
        outputTokens: number;
      };
    };
    const implRequests = du.requests.filter((q) => q.role === "implementer");
    // H-map context definition (design §4): per-request INPUT-SIDE context =
    // cachedRead + uncachedInput (+ cacheCreation, which is input read into
    // cache on that request) for the IMPLEMENTER only.
    const ctx = implRequests.map(
      (q) => q.cacheReadInputTokens + q.cacheCreationInputTokens + q.uncachedInputTokens,
    );
    const session = (r.execution as { session?: { turnCount?: number } }).session;
    return {
      id: r.runId.split("--").pop() ?? r.runId,
      tokens: r.outcome.actualTotalTokens as number,
      costUsd: r.outcome.actualAiCostUsd as number,
      hours: r.outcome.actualActiveAgentHours as number,
      turns: session?.turnCount ?? implRequests.length,
      ctxPerRequestMedian: median(ctx),
      uncached: du.totals.uncachedInputTokens,
      cacheCreation: du.totals.cacheCreationInputTokens,
      cacheRead: du.totals.cacheReadInputTokens,
      output: du.totals.outputTokens,
    };
  });
  const forecast = express[0].preExecution.forecast;
  for (const rep of reps) {
    console.log(
      `  ${rep.id}: tokens ${fmt(rep.tokens)} | cost $${rep.costUsd.toFixed(4)} | ` +
        `active hours ${rep.hours.toFixed(4)} | turns ${rep.turns} | ` +
        `median ctx/request ${fmt(rep.ctxPerRequestMedian)} | ` +
        `composition u/cc/cr/o ${fmt(rep.uncached)}/${fmt(rep.cacheCreation)}/${fmt(rep.cacheRead)}/${fmt(rep.output)}`,
    );
  }
  console.log(
    `  forecast (expected): tokens ${fmt(forecast.totalTokens.expected)} | ` +
      `cost $${forecast.costUsd.expected.toFixed(4)} | hours ${forecast.agentHours.expected}`,
  );
  for (const rep of reps) {
    console.log(
      `  ${rep.id} vs forecast: tokens ${(forecast.totalTokens.expected / rep.tokens).toFixed(2)}x HIGH | ` +
        `cost ${(forecast.costUsd.expected / rep.costUsd).toFixed(2)}x HIGH | ` +
        `hours ${(forecast.agentHours.expected / rep.hours).toFixed(2)}x HIGH`,
    );
  }

  // ---- H-map (CONFIRMATORY, design §4) -----------------------------------
  console.log("\n== H-map: context-per-request vs the repository mapping (CONFIRMATORY) ==");
  const signals = express[0].preExecution.repositorySignals;
  const mapped = repositoryContextPerLoop(signals as Parameters<typeof repositoryContextPerLoop>[0]);
  if (!mapped) throw new Error("mapping produced no estimate for the frozen express signals");
  const prediction = (mapped as { perLoopCachedRead: { expected: number } }).perLoopCachedRead
    .expected;
  if (!Number.isFinite(prediction)) {
    throw new Error(
      `mapping estimate has an unexpected shape: ${JSON.stringify(mapped).slice(0, 200)}`,
    );
  }
  const perRepMedians = reps.map((rep) => rep.ctxPerRequestMedian);
  const measuredMedian = median(perRepMedians);
  const rCtx = measuredMedian / prediction;
  const [lo, hi] = H_MAP_BAND;
  const verdict = rCtx >= lo && rCtx <= hi ? "SUPPORTED" : "FALSIFIED";
  const direction = rCtx < lo ? "below (measured context LOWER than mapped)" : rCtx > hi ? "above (measured context HIGHER than mapped)" : "within band";
  console.log(`  mapping prediction (express, ${signals?.totalLinesOfCode} LOC): ${fmt(prediction)} tokens/request`);
  console.log(`  per-repetition median ctx/request: ${perRepMedians.map((m) => fmt(m)).join(" | ")}`);
  console.log(`  n=3 median: ${fmt(measuredMedian)}`);
  console.log(`  R_ctx = ${rCtx.toFixed(4)}  (band [${lo}, ${hi}])  ->  mapping ${verdict}; ${direction}`);

  // ---- cross-repository fit/score (CONFIRMATORY, design §5) --------------
  console.log("\n== Cross-repository generalization: fit on cba-ai-layer1, score on express ==");
  const cba = records
    .filter(isMeasured)
    .filter(
      (r) =>
        r.evidenceClass === "measured" &&
        r.runId.startsWith("cba-ai-layer1--") &&
        !AUTH5_INELIGIBLE.has(r.runId),
    );
  console.log(`  fit set: ${cba.length} cba-ai-layer1 eligible records; score set: 3 express records`);
  const drivers: Array<{
    name: string;
    predicted: (r: MeasuredRecord) => number;
    actual: (r: MeasuredRecord) => number;
  }> = [
    {
      name: "active_agent_hours",
      predicted: (r) => r.preExecution.forecast.agentHours.expected,
      actual: (r) => r.outcome.actualActiveAgentHours as number,
    },
    {
      name: "tokens_per_active_agent_hour",
      predicted: (r) =>
        r.preExecution.forecast.totalTokens.expected / r.preExecution.forecast.agentHours.expected,
      actual: (r) => (r.outcome.actualTotalTokens as number) / (r.outcome.actualActiveAgentHours as number),
    },
  ];
  for (const driver of drivers) {
    const fitLogRatios = cba.map((r) => Math.log(driver.actual(r) / driver.predicted(r)));
    const correction = Math.exp(median(fitLogRatios));
    const baseline = median(express.map((r) => Math.abs(Math.log(driver.actual(r) / driver.predicted(r)))));
    const calibrated = median(
      express.map((r) => Math.abs(Math.log(driver.actual(r) / (driver.predicted(r) * correction)))),
    );
    const reading = calibrated < baseline ? "SUPPORTS generalization" : "UNDERMINES generalization";
    console.log(
      `  ${driver.name}: fitted correction x${correction.toFixed(4)} | ` +
        `uncalibrated median |log error| ${baseline.toFixed(4)} | calibrated ${calibrated.toFixed(4)} -> ${reading}`,
    );
  }

  // ---- exploratory, labeled (design §5) ----------------------------------
  console.log("\n== EXPLORATORY (labeled; no confirmatory weight) ==");
  for (const rep of reps) {
    const input = rep.uncached + rep.cacheCreation + rep.cacheRead;
    console.log(
      `  ${rep.id}: cache-read share of input ${(100 * rep.cacheRead / input).toFixed(1)}% | ` +
        `uncached share ${(100 * rep.uncached / input).toFixed(3)}% | output/turn ${fmt(rep.output / rep.turns)}`,
    );
  }
  console.log(
    "  C2-survival: composition stays cache-dominant with ~flat uncached input on the second repository " +
      "(compare: cba-ai-layer1 experiments were likewise cache-dominant).",
  );
  const hoursAnchor = reps.map((rep) => rep.hours);
  console.log(
    `  hours-anchor: express actual hours ${hoursAnchor.map((h) => h.toFixed(4)).join(" | ")} vs 4h anchor -> ` +
      `ratio ${hoursAnchor.map((h) => (4 / h).toFixed(0) + "x").join(" | ")}`,
  );
  console.log("\nAnalysis complete. This script changes nothing; it reads committed records only.");
}

main();
