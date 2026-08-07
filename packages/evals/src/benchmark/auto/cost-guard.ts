/**
 * THE PAID-EXECUTION GATE.
 *
 * ===========================================================================
 * WHAT THIS FILE IS
 * ===========================================================================
 *
 * Everything else in `auto/` is machinery for running an agent and measuring
 * what it cost. This file is the thing standing in front of it. Nothing in the
 * automated runner may make a billable call without passing through
 * `authorizePaidExecution`, and the pipeline calls it exactly once, before any
 * process is spawned and before any provider endpoint is contacted.
 *
 * ===========================================================================
 * DRY RUN IS THE DEFAULT, AND IT IS NOT A SIMULATION MODE
 * ===========================================================================
 *
 * `dry_run` is what happens when the caller says nothing. It walks the entire
 * flow — verifies the frozen record, resolves the checkout, builds the exact
 * agent command line, resolves the attribution window, assembles the record —
 * and executes NOTHING that costs money. It is how this harness is developed
 * and tested, and a record produced under it can never be evidence: the
 * contract refuses a measured outcome on a dry-run envelope
 * (`benchmark.ts`, the `execution.mode === "dry_run"` cross-check).
 *
 * ===========================================================================
 * THE FOUR CONDITIONS
 * ===========================================================================
 *
 * A live paid run requires ALL FOUR, and none of them is inferable from
 * another:
 *
 *   1. RUN_PAID_BENCHMARKS=true in the environment.
 *   2. An explicit per-run ceiling in USD.
 *   3. An explicit batch ceiling in USD.
 *   4. A confirmation supplied AFTER the cost estimate exists.
 *
 * Condition 4 is why `authorizePaidExecution` takes the estimate and the
 * confirmation together rather than checking a flag set earlier: a
 * confirmation given before anybody knew the number is not a confirmation of
 * that number. The recommended ceilings are $10 per run and $12 per batch and
 * are exported below, but they are NOT applied as silent defaults — a missing
 * ceiling is a refusal whose message names the recommended value, because a
 * limit the operator never typed is a limit nobody chose.
 *
 * THE BATCH CEILING COVERS THE EVALUATOR TOO. Each run starts two paid
 * sessions: the implementation and the independent evaluation that judges it.
 * `directUsage.harnessTotals` is what the batch actually spent, and the task's
 * own share — the part the forecast is scored on — is smaller.
 *
 * ===========================================================================
 * THE ESTIMATE IS THE PESSIMISTIC BOUND, NOT THE EXPECTED VALUE
 * ===========================================================================
 *
 * The check runs BEFORE execution, so the only useful question is "what is the
 * worst this can bill", not "what do we think it will bill". The estimate
 * passed in is the frozen forecast's PESSIMISTIC cost. Using the expected
 * value would authorise a run whose own forecast says it might cost three
 * times the ceiling.
 *
 * ===========================================================================
 * TWO THINGS THIS FILE REFUSES TO DO QUIETLY
 * ===========================================================================
 *
 * BILLING MODE. Claude Code bills a subscription when no API key is present
 * and API credits when one is. Those are different budgets belonging to
 * different people. The caller must DECLARE which one it intends, and a
 * declaration that contradicts the environment is a refusal — so a run can
 * never silently move from Max usage onto API credits because a key happened
 * to be exported in the shell.
 *
 * CONSOLE SETTINGS. Nothing in this package reads, writes, enables or modifies
 * any provider console setting, auto-reload or top-up configuration. There is
 * no code path to; the absence is asserted by the suite.
 */

/** Recommended ceilings. Named, exported, and never applied silently. */
export const DEFAULT_MAX_COST_PER_RUN_USD = 10;
export const DEFAULT_MAX_COST_PER_BATCH_USD = 12;

/** The environment variable that must be exactly "true" for a live run. */
export const PAID_BENCHMARK_ENV_VAR = "RUN_PAID_BENCHMARKS";

export type BenchmarkRunMode = "dry_run" | "live";

/**
 * Which budget a live run spends.
 *
 * Declared by the caller, checked against the environment. There is no
 * "whichever is available" value, deliberately.
 */
export type BillingMode = "subscription" | "api_credits";

export interface CostLimits {
  /** Ceiling for THIS run, in USD. */
  perRunUsd: number;
  /** Ceiling for the whole batch, in USD. */
  perBatchUsd: number;
}

export interface PaidExecutionRequest {
  mode: BenchmarkRunMode;
  runId: string;
  /**
   * Worst-case cost of this run, in USD — the frozen forecast's PESSIMISTIC
   * value. See the module header for why it is not the expected one.
   */
  estimatedCostUsdPessimistic: number;
  /** USD already authorised earlier in this batch. */
  batchSpentUsd: number;
  limits: Partial<CostLimits>;
  /** Raw value of RUN_PAID_BENCHMARKS, as read from the environment. */
  paidBenchmarksEnvValue: string | undefined;
  /**
   * What the operator typed to confirm, obtained AFTER the estimate above was
   * computed. Must equal the run id exactly — a bare "yes" confirms nothing in
   * particular, and a stale confirmation from an earlier run would pass one.
   */
  confirmation: string | undefined;
  /** Which budget the caller INTENDS to spend. */
  declaredBillingMode: BillingMode | undefined;
  /** Whether an API key is present in the environment. The VALUE is never read. */
  apiKeyPresent: boolean;
}

export interface PaidExecutionDecision {
  authorized: boolean;
  mode: BenchmarkRunMode;
  /** Every reason the request was refused. Empty when authorised. */
  refusals: string[];
  /** Resolved ceilings, present only when the request was authorised. */
  limits: CostLimits | null;
  billingMode: BillingMode | null;
  /** Batch spend if this run bills its pessimistic estimate. */
  projectedBatchSpendUsd: number;
  /** One sentence for a log line. Never contains a credential. */
  summary: string;
}

/**
 * The gate. Pure: it reads no environment, spawns no process, and opens no
 * socket — every input arrives as an argument, so the decision is testable
 * without a shell and cannot depend on ambient state a test forgot to clear.
 */
export function authorizePaidExecution(request: PaidExecutionRequest): PaidExecutionDecision {
  const refusals: string[] = [];

  if (request.mode === "dry_run") {
    return {
      authorized: true,
      mode: "dry_run",
      refusals: [],
      limits: null,
      billingMode: null,
      projectedBatchSpendUsd: request.batchSpentUsd,
      summary:
        "DRY RUN: no agent will execute, no provider will be called, and no record produced by this run can be evidence.",
    };
  }

  // ---- condition 1: the environment flag ---------------------------------
  if (request.paidBenchmarksEnvValue !== "true") {
    refusals.push(
      `${PAID_BENCHMARK_ENV_VAR} is ${request.paidBenchmarksEnvValue === undefined ? "not set" : `"${request.paidBenchmarksEnvValue}"`}; a live paid benchmark requires ${PAID_BENCHMARK_ENV_VAR}=true`,
    );
  }

  // ---- conditions 2 and 3: explicit ceilings -----------------------------
  const perRun = request.limits.perRunUsd;
  const perBatch = request.limits.perBatchUsd;
  if (typeof perRun !== "number" || !Number.isFinite(perRun) || perRun <= 0) {
    refusals.push(
      `no per-run MAX_COST_USD was supplied; pass one explicitly (the recommended value is ${DEFAULT_MAX_COST_PER_RUN_USD}). It is not defaulted, because a limit nobody typed is a limit nobody chose.`,
    );
  }
  if (typeof perBatch !== "number" || !Number.isFinite(perBatch) || perBatch <= 0) {
    refusals.push(
      `no total batch MAX_COST_USD was supplied; pass one explicitly (the recommended value is ${DEFAULT_MAX_COST_PER_BATCH_USD}).`,
    );
  }

  // ---- condition 4: confirmation of THIS run, after the estimate ---------
  if (request.confirmation === undefined || request.confirmation.length === 0) {
    refusals.push(
      `no confirmation was given; a live run must be confirmed immediately before execution by supplying the run id "${request.runId}" verbatim`,
    );
  } else if (request.confirmation !== request.runId) {
    refusals.push(
      `confirmation "${request.confirmation}" does not match run id "${request.runId}"; a confirmation that does not name the run it authorises could have been typed for a different one`,
    );
  }

  // ---- the estimate against the ceilings ---------------------------------
  const estimate = request.estimatedCostUsdPessimistic;
  if (!Number.isFinite(estimate) || estimate < 0) {
    refusals.push(
      "no usable pessimistic cost estimate was supplied; a run whose worst case is unknown cannot be checked against a ceiling",
    );
  } else {
    if (typeof perRun === "number" && estimate > perRun) {
      refusals.push(
        `estimated worst-case cost $${estimate.toFixed(2)} exceeds the per-run ceiling $${perRun.toFixed(2)}`,
      );
    }
    const projected = request.batchSpentUsd + estimate;
    if (typeof perBatch === "number" && projected > perBatch) {
      refusals.push(
        `this run would bring batch spend to $${projected.toFixed(2)}, over the batch ceiling $${perBatch.toFixed(2)} (already authorised: $${request.batchSpentUsd.toFixed(2)})`,
      );
    }
  }

  // ---- billing mode: declared, and consistent with the environment -------
  const declared = request.declaredBillingMode;
  if (declared === undefined) {
    refusals.push(
      "no billing mode was declared; a live run must state whether it spends subscription usage or API credits, because those are different budgets belonging to different people",
    );
  } else if (declared === "subscription" && request.apiKeyPresent) {
    refusals.push(
      "billing mode was declared as subscription, but an Anthropic API key is present in the environment and the agent would bill API credits. Unset the key or declare api_credits; this runner will not switch budgets on your behalf.",
    );
  } else if (declared === "api_credits" && !request.apiKeyPresent) {
    refusals.push(
      "billing mode was declared as api_credits, but no Anthropic API key is present, so the agent would bill subscription usage instead.",
    );
  }

  const projectedBatchSpendUsd =
    Number.isFinite(estimate) && estimate >= 0 ? request.batchSpentUsd + estimate : request.batchSpentUsd;

  if (refusals.length > 0) {
    return {
      authorized: false,
      mode: "live",
      refusals,
      limits: null,
      billingMode: null,
      projectedBatchSpendUsd,
      summary: `REFUSED: ${refusals.length} condition(s) for a live paid run were not met. Nothing was executed.`,
    };
  }

  return {
    authorized: true,
    mode: "live",
    refusals: [],
    limits: { perRunUsd: perRun as number, perBatchUsd: perBatch as number },
    billingMode: declared as BillingMode,
    projectedBatchSpendUsd,
    summary: `AUTHORISED: run "${request.runId}", worst case $${estimate.toFixed(2)} against a $${(perRun as number).toFixed(2)} per-run ceiling; batch would reach $${projectedBatchSpendUsd.toFixed(2)} of $${(perBatch as number).toFixed(2)}. Billing ${declared}.`,
  };
}

/**
 * A batch ledger.
 *
 * The batch ceiling is only meaningful if something remembers what earlier
 * runs authorised. Holding it in an object the caller threads through the loop
 * — rather than in a module-level variable — means two batches in one process
 * cannot contaminate each other's budget, which matters as soon as the suite
 * runs two batches in the same worker.
 */
export class BatchBudget {
  private spent = 0;

  constructor(private readonly ceilingUsd: number) {}

  get spentUsd(): number {
    return this.spent;
  }

  get remainingUsd(): number {
    return Math.max(0, this.ceilingUsd - this.spent);
  }

  /** Record an authorised run's worst case against the batch. */
  charge(estimatedUsd: number): void {
    this.spent += estimatedUsd;
  }

  /**
   * Reconcile against what a run really cost, once it is known.
   *
   * Replaces the worst case with the actual so a conservative estimate on run
   * one does not exhaust the batch before run four. Never lowers the ledger
   * below zero, and never raises the ceiling.
   */
  settle(estimatedUsd: number, actualUsd: number): void {
    this.spent = Math.max(0, this.spent - estimatedUsd + actualUsd);
  }
}
