/**
 * THE EXPERIMENT BUDGET — a hard ceiling enforced by code, not by prompt.
 *
 * ===========================================================================
 * WHAT THIS IS AND IS NOT
 * ===========================================================================
 *
 * The per-run cost guard (`cost-guard.ts`) bounds ONE run: implementation
 * ceiling, evaluator ceiling, combined ceiling, live-run count. What nothing
 * bounded until now is the EXPERIMENT: a sequence of paid attempts across
 * process invocations, where each individual run is inside its limits and the
 * sum quietly is not. This module is that bound.
 *
 * The rule is reservation-based, because provider accounting is delayed and a
 * gate that waits for an invoice has already overspent:
 *
 *   RESERVE the operation's MAXIMUM exposure before anything is spent.
 *   The reservation is written to disk BEFORE the paid call — a crash after
 *   the call leaves the worst case booked, never nothing.
 *   SETTLE to the actual afterwards. An unknown actual keeps the worst case.
 *
 *   committed = Σ (settled actual, or reserved maximum where unsettled)
 *   a new reservation is REFUSED when committed + its maximum > the budget.
 *
 * There is no code path that spends without a reservation and no path that
 * lowers `committed` below what was measured. The refusal happens in
 * `reserveExperimentSpend`, which the runner calls before the cost guard —
 * an LLM's judgement is not in the loop.
 *
 * ===========================================================================
 * HISTORICAL SPEND IS REPORTED, NOT LAUNDERED
 * ===========================================================================
 *
 * Spend from before this experiment's budget existed (the r2 execution) is
 * carried in `historical`, visible in every report, and deliberately not
 * charged against the new allowance — charging it would rewrite the terms
 * after the fact, and dropping it would pretend it never happened.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { BENCHMARK_RESULTS_DIR } from "./store";

export const TOTAL_EXPERIMENT_BUDGET_USD = 50;

/**
 * One directory ABOVE the record store, deliberately: `readBenchmarkRecords`
 * treats every non-index JSON under the results directory as a record, and a
 * ledger sitting there would be parsed as one — the first freeze attempted
 * after the ledger existed failed exactly that way.
 */
export const EXPERIMENT_LEDGER_PATH = join(BENCHMARK_RESULTS_DIR, "..", "experiment-ledger.json");

export interface HistoricalSpend {
  runId: string;
  /** Best estimate, with the basis written down. */
  estimatedUsd: number;
  /** A bound the truth is provably under. */
  upperBoundUsd: number;
  basis: string;
  countsAgainstBudget: false;
}

export interface ExperimentLedgerEntry {
  id: string;
  kind: "benchmark" | "smoke";
  runId?: string;
  /** Worst-case exposure reserved BEFORE the paid call. */
  maxExposureUsd: number;
  /** The measured actual. Null while unsettled — the maximum stays booked. */
  actualUsd: number | null;
  status: "reserved" | "settled";
  startedAt: string;
  settledAt?: string;
  note?: string;
  /**
   * TRUE for a `claude_subscription` run: the marginal invoice is ~zero by
   * construction (the child sessions run without the API key), so the entry
   * books $0 of DOLLAR exposure while still occupying a ledger line — the
   * run-count quota it consumed is real even though the invoice is not.
   */
  invoiceFree?: true;
  /**
   * Tokens the run consumed, recorded at settle for invoice-free entries:
   * the quota governance for the subscription regime is denominated in
   * tokens and run counts, not dollars. Null when the run's own accounting
   * was lost.
   */
  tokensConsumed?: number | null;
  quotaNote?: string;
}

export interface ExperimentLedger {
  experimentId: string;
  budgetUsd: number;
  historical: HistoricalSpend[];
  entries: ExperimentLedgerEntry[];
}

export function defaultExperimentLedger(): ExperimentLedger {
  return {
    experimentId: "layer1-first-measured-benchmark",
    budgetUsd: TOTAL_EXPERIMENT_BUDGET_USD,
    historical: [
      {
        runId: "cba-ai-layer1--cba-globtoregexp-test-expansion--r2",
        estimatedUsd: 1.12,
        upperBoundUsd: 3.99,
        basis:
          "Recovered from the Claude Code session transcript (21 responses: 42 uncached input, 73,732 cache-creation, 1,084,190 cache-read, 34,727 output tokens). Estimate prices cache writes at 1.25x and cache reads at 0.1x the $3/M input rate, output at $15/M; the upper bound charges every input token at the full input rate. The harness's own accounting was lost when the pipeline threw.",
        countsAgainstBudget: false,
      },
    ],
    entries: [],
  };
}

export function loadExperimentLedger(path: string = EXPERIMENT_LEDGER_PATH): ExperimentLedger {
  if (!existsSync(path)) return defaultExperimentLedger();
  return JSON.parse(readFileSync(path, "utf8")) as ExperimentLedger;
}

function saveExperimentLedger(ledger: ExperimentLedger, path: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(ledger, null, 2)}\n`, "utf8");
}

/** Actual where settled, reserved maximum where not. Never less than measured. */
export function committedSpendUsd(ledger: ExperimentLedger): number {
  return ledger.entries.reduce(
    (sum, entry) => sum + (entry.status === "settled" && entry.actualUsd !== null ? entry.actualUsd : entry.maxExposureUsd),
    0,
  );
}

export interface SpendReservation {
  allowed: boolean;
  entryId: string | null;
  committedBeforeUsd: number;
  remainingAfterUsd: number;
  reason: string;
}

/**
 * The gate. Refuses, or books the worst case and PERSISTS it, atomically from
 * the caller's point of view: by the time this returns `allowed`, the
 * reservation is on disk and a crash cannot unbook it.
 */
export function reserveExperimentSpend(
  request: {
    kind: "benchmark" | "smoke";
    runId?: string;
    maxExposureUsd: number;
    at: string;
    note?: string;
    /**
     * A `claude_subscription` run: books exactly $0 of invoice exposure (and
     * REQUIRES the stated exposure to be exactly 0 — an invoice-free flag on
     * a nonzero exposure is a contradiction, refused). The entry still lands
     * on the ledger: run-count quota and token consumption are governed even
     * where dollars are not.
     */
    invoiceFree?: boolean;
  },
  path: string = EXPERIMENT_LEDGER_PATH,
): SpendReservation {
  const ledger = loadExperimentLedger(path);
  const committed = committedSpendUsd(ledger);

  if (request.invoiceFree === true) {
    if (request.maxExposureUsd !== 0) {
      return {
        allowed: false,
        entryId: null,
        committedBeforeUsd: committed,
        remainingAfterUsd: ledger.budgetUsd - committed,
        reason: `an invoice-free reservation must book exactly $0, got $${request.maxExposureUsd}; a subscription run with dollar exposure is declaring two regimes at once.`,
      };
    }
  } else if (!Number.isFinite(request.maxExposureUsd) || request.maxExposureUsd <= 0) {
    return {
      allowed: false,
      entryId: null,
      committedBeforeUsd: committed,
      remainingAfterUsd: ledger.budgetUsd - committed,
      reason: `a paid operation must state a finite positive maximum exposure; got ${request.maxExposureUsd}. An operation whose worst case is unknown cannot be checked against a budget.`,
    };
  }

  if (committed + request.maxExposureUsd > ledger.budgetUsd) {
    return {
      allowed: false,
      entryId: null,
      committedBeforeUsd: committed,
      remainingAfterUsd: ledger.budgetUsd - committed,
      reason: `BLOCKED by the experiment budget: $${committed.toFixed(2)} is already committed (settled actuals plus unsettled reservations) and this operation's worst case is $${request.maxExposureUsd.toFixed(2)}, which would exceed the $${ledger.budgetUsd.toFixed(2)} experiment ceiling. No paid call was made. Further paid work needs explicit re-authorization.`,
    };
  }

  const entryId = `${request.kind}-${ledger.entries.length + 1}-${request.runId ?? "unnamed"}`;
  ledger.entries.push({
    id: entryId,
    kind: request.kind,
    ...(request.runId ? { runId: request.runId } : {}),
    maxExposureUsd: request.maxExposureUsd,
    actualUsd: null,
    status: "reserved",
    startedAt: request.at,
    ...(request.note ? { note: request.note } : {}),
    ...(request.invoiceFree === true ? { invoiceFree: true as const } : {}),
  });
  saveExperimentLedger(ledger, path);

  return {
    allowed: true,
    entryId,
    committedBeforeUsd: committed,
    remainingAfterUsd: ledger.budgetUsd - committed - request.maxExposureUsd,
    reason: `reserved $${request.maxExposureUsd.toFixed(2)} against the experiment budget; $${(ledger.budgetUsd - committed - request.maxExposureUsd).toFixed(2)} of $${ledger.budgetUsd.toFixed(2)} would remain if the worst case is spent`,
  };
}

/**
 * Replace a reservation's worst case with what was actually spent.
 *
 * `actualUsd: null` means the actual is UNKNOWN — the reservation stays booked
 * at its maximum, which is the conservative direction. Zero means measured
 * zero (the run was refused before anything spawned), and only a caller that
 * can prove that should pass it.
 */
export function settleExperimentSpend(
  entryId: string,
  actualUsd: number | null,
  at: string,
  path: string = EXPERIMENT_LEDGER_PATH,
  /**
   * The quota note for invoice-free (subscription) settles: the tokens the
   * run consumed, which is what the subscription regime's governance counts.
   * Recorded verbatim on the entry; never summed into any dollar figure.
   */
  quota?: { tokensConsumed: number | null; note?: string },
): { settled: boolean; reason: string } {
  const ledger = loadExperimentLedger(path);
  const entry = ledger.entries.find((candidate) => candidate.id === entryId);
  if (entry === undefined) {
    return { settled: false, reason: `no ledger entry "${entryId}"` };
  }
  if (actualUsd === null) {
    return {
      settled: false,
      reason: `entry "${entryId}" left reserved at its $${entry.maxExposureUsd.toFixed(2)} maximum: the actual is unknown, and unknown settles conservative`,
    };
  }
  entry.actualUsd = actualUsd;
  entry.status = "settled";
  entry.settledAt = at;
  if (quota !== undefined) {
    entry.tokensConsumed = quota.tokensConsumed;
    if (quota.note !== undefined) entry.quotaNote = quota.note;
  }
  saveExperimentLedger(ledger, path);
  return {
    settled: true,
    reason: `entry "${entryId}" settled at $${actualUsd.toFixed(2)} (was reserved at $${entry.maxExposureUsd.toFixed(2)})${quota !== undefined ? `; quota note: ${quota.tokensConsumed === null ? "tokens unknown" : `${quota.tokensConsumed.toLocaleString("en-US")} token(s) consumed`}` : ""}`,
  };
}

/** The whole position, for reports. */
export function describeExperimentBudget(path: string = EXPERIMENT_LEDGER_PATH): string {
  const ledger = loadExperimentLedger(path);
  const committed = committedSpendUsd(ledger);
  const historical = ledger.historical
    .map((entry) => `${entry.runId}: ~$${entry.estimatedUsd.toFixed(2)} (≤$${entry.upperBoundUsd.toFixed(2)})`)
    .join("; ");
  return [
    `experiment budget: $${ledger.budgetUsd.toFixed(2)}`,
    `committed (actuals + unsettled reservations): $${committed.toFixed(2)}`,
    `remaining: $${(ledger.budgetUsd - committed).toFixed(2)}`,
    `paid operations so far: ${ledger.entries.length}`,
    `historical spend, reported separately and not charged here: ${historical || "(none)"}`,
  ].join("\n");
}
