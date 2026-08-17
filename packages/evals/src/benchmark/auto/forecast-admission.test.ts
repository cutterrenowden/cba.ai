/**
 * THE FORECAST-ADMISSION CEILING — admissibility is not spend authority.
 *
 * Background (docs/review/2026-08-15-calibration-phase/decision/
 * agent-E-relaunch-review.md): semver r1's frozen PESSIMISTIC forecast is
 * $8.17, the owner's real envelope $2.50 impl + $1.50 eval = $4.00. The old
 * guard tested the forecast against the implementation ceiling and the
 * combined budget, so admitting the run required raising REAL spend authority
 * to fit a number nobody intended to spend — the model-under-test's own
 * observation.
 *
 * `--forecast-admission-usd` separates the two questions. The six properties
 * below are the owner's conditions, verbatim, and the seventh is the
 * compatibility guarantee: absent the flag, behavior is EXACTLY the old one
 * (the rest of the suite runs unchanged and proves it).
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { BenchmarkBudget, authorizePaidExecution, type CostLimits } from "./cost-guard";
import { loadExperimentLedger, reserveExperimentSpend } from "../experiment-budget";
import { runBenchmarkPipeline } from "./pipeline";
import { createFakeHost } from "./fake-host";
import { frozenRecordFixture, scriptFor } from "./test-fixtures";
import type { BenchmarkExecutionRecord } from "@cba/contracts";

/** The semver r1 shape: forecast far above the real envelope. */
const PESSIMISTIC = 8.171216;
const REAL_LIMITS: CostLimits = {
  implementationUsd: 2.5,
  evaluatorUsd: 1.5,
  combinedUsd: 4,
  maxLiveRuns: 1,
};
const WITH_ADMISSION: CostLimits = { ...REAL_LIMITS, forecastAdmissionUsd: 10 };

const RUN_ID = "cba-ai-layer1--semver-forecast-inputs--r1";

function liveRequest(limits: Partial<CostLimits>, overrides: Record<string, unknown> = {}) {
  return {
    mode: "live" as const,
    runId: RUN_ID,
    estimatedCostUsdPessimistic: PESSIMISTIC,
    batchSpentUsd: 0,
    limits,
    paidBenchmarksEnvValue: "true",
    confirmation: RUN_ID,
    declaredBillingMode: "api_credits" as const,
    apiKeyPresent: true,
    ...overrides,
  };
}

describe("forecast admission separates admissibility from spend authority", () => {
  it("admits the semver r1 shape that the real ceilings alone refuse twice", () => {
    // Without the flag: both historical clauses fire (the exact two-line
    // refusal from the runner log), and nothing else changed about them.
    const refused = authorizePaidExecution(liveRequest(REAL_LIMITS));
    expect(refused.authorized).toBe(false);
    expect(refused.refusals.join(" ")).toContain("exceeds the implementation ceiling $2.50");
    expect(refused.refusals.join(" ")).toContain("over the combined ceiling $4.00");

    // With it: admitted, while every REAL bound is the same four numbers.
    const admitted = authorizePaidExecution(liveRequest(WITH_ADMISSION));
    expect(admitted.authorized).toBe(true);
    expect(admitted.limits?.implementationUsd).toBe(2.5);
    expect(admitted.limits?.evaluatorUsd).toBe(1.5);
    expect(admitted.limits?.combinedUsd).toBe(4);
    // And the budget-side gate agrees — the inequality lives in two places
    // and they must move together.
    const budget = new BenchmarkBudget(WITH_ADMISSION);
    expect(budget.authorizeRun(PESSIMISTIC).allowed).toBe(true);
  });

  it("still refuses a forecast above the admission ceiling, naming the right ceiling", () => {
    const guard = authorizePaidExecution(
      liveRequest({ ...REAL_LIMITS, forecastAdmissionUsd: 5 }),
    );
    expect(guard.authorized).toBe(false);
    expect(guard.refusals.join(" ")).toContain("forecast-admission ceiling $5.00");
    const budget = new BenchmarkBudget({ ...REAL_LIMITS, maxLiveRuns: 2, forecastAdmissionUsd: 5 });
    const gate = budget.authorizeRun(PESSIMISTIC);
    expect(gate.allowed).toBe(false);
    expect(gate.refusals.join(" ")).toContain("forecast-admission ceiling $5.00");
  });

  it("refuses a mis-typed admission value instead of silently ignoring it", () => {
    const guard = authorizePaidExecution(liveRequest({ ...REAL_LIMITS, forecastAdmissionUsd: 0 }));
    expect(guard.authorized).toBe(false);
    expect(guard.refusals.join(" ")).toContain("not a positive number");
  });

  // ---- owner property 1 ---------------------------------------------------
  it("PROPERTY 1: the admission value authorizes no spend — every reservation and settlement is identical across admission values", () => {
    const limits = { ...REAL_LIMITS, maxLiveRuns: 2 };
    const modest = new BenchmarkBudget({ ...limits, forecastAdmissionUsd: 10 });
    const absurd = new BenchmarkBudget({ ...limits, forecastAdmissionUsd: 10_000 });

    for (const budget of [modest, absurd]) {
      const gate = budget.authorizeRun(PESSIMISTIC);
      expect(gate.allowed).toBe(true);
      // The booking is the REAL ceilings, not the admission value and not the
      // forecast: combined 4.00 minus nothing yet spent.
      expect(gate.ceilingUsd).toBe(2.5);
      expect(gate.remainingCombinedUsd).toBe(4);
      budget.settleImplementation(2.0);
      budget.settleEvaluator(1.2);
    }
    // A thousandfold admission difference moves not one cent of arithmetic.
    expect(modest.spentUsd).toBe(absurd.spentUsd);
    expect(modest.remainingCombinedUsd).toBe(absurd.remainingCombinedUsd);
    expect(modest.batchExhausted).toBe(absurd.batchExhausted);

    // And the experiment ledger's reservation interface has no admission
    // input at all: the exposure booked is the real ceilings' sum.
    const ledgerPath = join(mkdtempSync(join(tmpdir(), "admission-ledger-")), "ledger.json");
    const reservation = reserveExperimentSpend(
      {
        kind: "benchmark",
        runId: RUN_ID,
        maxExposureUsd: limits.implementationUsd + limits.evaluatorUsd,
        at: "2026-08-17T00:00:00.000Z",
        note: "worst case = implementation ceiling + evaluator ceiling",
      },
      ledgerPath,
    );
    expect(reservation.allowed).toBe(true);
    const entry = loadExperimentLedger(ledgerPath).entries.find((e) => e.id === reservation.entryId);
    expect(entry?.maxExposureUsd).toBe(4);
  });

  // ---- owner property 2 ---------------------------------------------------
  it("PROPERTY 2: the implementation session cannot exceed $2.50 under admission $10", () => {
    const budget = new BenchmarkBudget(WITH_ADMISSION);
    expect(budget.authorizeRun(PESSIMISTIC).allowed).toBe(true);
    const settlement = budget.settleImplementation(2.51);
    expect(settlement.withinLimit).toBe(false);
    expect(settlement.ceilingUsd).toBe(2.5);
    expect(settlement.batchExhausted).toBe(true);
    // The breach stops the run's own evaluator — terminal enforcement is
    // untouched by admission.
    expect(budget.authorizeEvaluator().allowed).toBe(false);
  });

  // ---- owner property 3 ---------------------------------------------------
  it("PROPERTY 3: the evaluator cannot exceed $1.50 under admission $10", () => {
    const budget = new BenchmarkBudget(WITH_ADMISSION);
    expect(budget.authorizeRun(PESSIMISTIC).allowed).toBe(true);
    expect(budget.settleImplementation(2.0).withinLimit).toBe(true);
    expect(budget.authorizeEvaluator().allowed).toBe(true);
    const settlement = budget.settleEvaluator(1.51);
    expect(settlement.withinLimit).toBe(false);
    expect(settlement.ceilingUsd).toBe(1.5);
    expect(settlement.batchExhausted).toBe(true);
  });

  // ---- owner property 4 ---------------------------------------------------
  it("PROPERTY 4: settled-plus-reserved exposure stays within $4.00 with admission $10 — the aggregate math books ceilings, never the admission", () => {
    // The run's worst-case booking is exactly impl + eval = $4.00: it FITS a
    // $4.00 combined budget with the $8.17 forecast admitted...
    const exact = new BenchmarkBudget(WITH_ADMISSION);
    expect(exact.authorizeRun(PESSIMISTIC).allowed).toBe(true);
    exact.settleImplementation(2.5);
    exact.settleEvaluator(1.5);
    expect(exact.spentUsd).toBe(4);
    expect(exact.batchExhausted).toBe(false); // ceilings met exactly, not breached

    // ...and one cent less of combined budget refuses the run BEFORE spend,
    // naming the $4.00 booking — not $8.17, not $10.
    const tight = new BenchmarkBudget({ ...WITH_ADMISSION, combinedUsd: 3.99 });
    const gate = tight.authorizeRun(PESSIMISTIC);
    expect(gate.allowed).toBe(false);
    expect(gate.refusals.join(" ")).toContain("$4.00");
    expect(gate.refusals.join(" ")).not.toContain("8.17");
    expect(gate.refusals.join(" ")).not.toContain("$10.00");
  });

  // ---- owner property 5 ---------------------------------------------------
  it("PROPERTY 5: a refused attempt reserves nothing, and a retry books exactly once", () => {
    // Admission 5 refuses the 8.17 forecast: nothing is consumed or reserved.
    const budget = new BenchmarkBudget({ ...REAL_LIMITS, maxLiveRuns: 2, forecastAdmissionUsd: 5 });
    expect(budget.authorizeRun(PESSIMISTIC).allowed).toBe(false);
    expect(budget.authorizeRun(PESSIMISTIC).allowed).toBe(false); // refuse twice, book zero
    expect(budget.liveRunsStarted).toBe(0);
    expect(budget.spentUsd).toBe(0);
    expect(budget.remainingCombinedUsd).toBe(4);

    // The retried attempt (an admissible forecast this time) consumes ONE run
    // slot and settles ONE implementation — no double booking from the
    // earlier refusals.
    expect(budget.authorizeRun(1.9).allowed).toBe(true);
    expect(budget.liveRunsStarted).toBe(1);
    budget.settleImplementation(1.2);
    expect(budget.spentUsd).toBe(1.2);
  });

  // ---- owner property 6 ---------------------------------------------------
  it("PROPERTY 6: dry run and live print the same admission ceiling, marked as authorizing no spend", () => {
    const dry = authorizePaidExecution(liveRequest(WITH_ADMISSION, { mode: "dry_run" }));
    const live = authorizePaidExecution(liveRequest(WITH_ADMISSION));
    for (const decision of [dry, live]) {
      expect(decision.summary.toLowerCase()).toContain("forecast-admission");
      expect(decision.summary).toContain("$10.00");
      expect(decision.summary).toContain("authorizes no spend");
    }
    // The live summary states the REAL bounds beside it.
    expect(live.summary).toContain("$2.50");
    expect(live.summary).toContain("$1.50");
  });

  it("PROPERTY 6 (threading): a pipeline dry run carries the admission line into its plan log", async () => {
    const record = frozenRecordFixture();
    const RECORD_PATH = "/repo/results/run.json";
    const host = createFakeHost({
      files: { [RECORD_PATH]: JSON.stringify(record as BenchmarkExecutionRecord) },
      commands: scriptFor({ gitClean: true }),
    });
    const result = await runBenchmarkPipeline(host, {
      mode: "dry_run",
      recordPath: RECORD_PATH,
      repoRoot: "/repo",
      checkoutSource: "/repo",
      checkoutDestination: "/tmp/bench",
      limits: { ...REAL_LIMITS, forecastAdmissionUsd: 10 },
    });
    expect(result.abortedBecause).toBeNull();
    expect(result.log.join("\n")).toContain("Forecast-admission ceiling $10.00");
    expect(result.log.join("\n")).toContain("authorizes no spend");
  });
});
