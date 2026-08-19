/**
 * CAMPAIGN QUOTA GOVERNANCE — the pre-launch gate for the 69-run
 * subscription-backed calibration campaign (owner authorization 2026-08-18;
 * design: docs/review/2026-08-15-calibration-phase/decision/
 * e4-subscription-redesign.md §6).
 *
 * The campaign's binding constraint is QUOTA, not invoice: implementer
 * sessions bill the machine's claude.ai subscription at ~$0 marginal invoice,
 * so a dollar ceiling alone cannot stop a runaway program. This module makes
 * the design's quota rules MECHANICAL — the same structural pattern as
 * `assertDriverIntegrity` and the run-authorization counter: no launch path
 * may bypass the check, and every refusal names its rule.
 *
 * FOUR GATES, checked before EVERY launch:
 *
 *   1. DAILY TOKEN BUDGET (E fix 2, enforced not intended): today's
 *      cumulative `tokensConsumed` from the experiment ledger, PLUS the
 *      candidate's worst-case (its level's adversarial per-run figure), must
 *      stay under 45M. A settle moves the total; the same-day re-check sees
 *      it.
 *   2. BATCH SIZE: at most 6 launches per batch, one batch per day.
 *   3. CAMPAIGN EXECUTION COUNT: the auth entry's counter is checked here
 *      IN ADDITION to the run-authorization guard that consumes it — the
 *      batch runner must refuse before it even reaches for a slot.
 *   4. MANDATORY STOP FLAGS (E fix 3, mechanical): any prior run of THIS
 *      batch showing a throttle/usage-limit signal, a median inter-request
 *      latency above 3x the fitted latency law (1.90 s/req + 115 tok/s), an
 *      authentication/permission event, or an evaluator-audit miss ENDS the
 *      batch: the launch is refused and the flags are surfaced for an
 *      owner-RECORDED decision. Resuming is a human act, not a retry loop.
 *      (The design's 7-day two-trigger program pause is owner bookkeeping on
 *      top of these flags; this gate stops the batch that observed them.)
 *
 * Pure: the caller hands in the ledger, the auth counter, the clock and the
 * prior runs' distilled signals. Every rule is exercised in a unit test with
 * a fixture ledger and no paid call.
 */
import type { ExperimentLedger } from "./experiment-budget";

export const CAMPAIGN_DAILY_TOKEN_BUDGET = 45_000_000;
export const CAMPAIGN_MAX_BATCH_SIZE = 6;

/** The fitted latency law (consolidated report §3): per-request seconds. */
export const LATENCY_LAW_BASE_SECONDS = 1.9;
export const LATENCY_LAW_TOKENS_PER_SECOND = 115;
export const LATENCY_STOP_MULTIPLIER = 3;

/** What the fitted law predicts for a run of this per-request output size. */
export function latencyLawPredictionMs(medianOutputTokensPerRequest: number): number {
  return (
    (LATENCY_LAW_BASE_SECONDS + medianOutputTokensPerRequest / LATENCY_LAW_TOKENS_PER_SECOND) * 1000
  );
}

/**
 * The distilled per-run evidence the stop-flag scan reads. Derived from a
 * finished run's record/gate output by the batch runner; hand-buildable in a
 * test.
 */
export interface CampaignRunSignals {
  runId: string;
  /** Session telemetry's throttleEventCount (stream + stderr detections). */
  throttleEventCount: number;
  /** Median inter-request latency over implementer ledger rows. Null = not measured. */
  medianInterRequestLatencyMs: number | null;
  /** Median output tokens per implementer request, the law's size input. */
  medianOutputTokensPerRequest: number | null;
  /** Any authentication/permission event mid-run (auth failure, route violation, tool denial of a granted tool). */
  authOrPermissionEvent: boolean;
  /** The per-run validity gate / evaluator audit outcome. False = miss. */
  auditPassed: boolean;
}

export interface CampaignLaunchRequest {
  /** The candidate about to launch. */
  runId: string;
  /**
   * The candidate's worst-case token consumption — its LEVEL's adversarial
   * per-run figure from the pre-registration, never a hope.
   */
  worstCaseTokens: number;
  /** The batch day, ISO timestamp from the caller's clock. */
  now: string;
  /** Launches already made in THIS batch (the candidate not included). */
  batchLaunchesSoFar: number;
  /** The experiment ledger (tokensConsumed lives on settled entries). */
  ledger: ExperimentLedger;
  /** The campaign auth entry's counter state. */
  authorization: { maxLiveExecutions: number; consumedCount: number };
  /** Distilled signals from the batch's PRIOR runs, in launch order. */
  priorRunSignals: CampaignRunSignals[];
}

export interface CampaignLaunchDecision {
  allowed: boolean;
  /** Rule violations. Empty when allowed. */
  refusals: string[];
  /**
   * Mandatory-stop flags (design §6.2). Non-empty means the batch is OVER
   * and the program pauses pending an owner-recorded decision — these are
   * surfaced separately from ordinary refusals because clearing them is a
   * human act.
   */
  stopFlags: string[];
  /** Today's settled subscription tokens before this launch. */
  cumulativeTokensToday: number;
  /** What today's total would be if the candidate spends its worst case. */
  projectedTokensToday: number;
}

/** Same UTC day? The daily budget is a calendar rule, so the day is UTC. */
function sameUtcDay(a: string, b: string): boolean {
  return a.slice(0, 10) === b.slice(0, 10);
}

/** Today's cumulative tokensConsumed from the ledger's campaign entries. */
export function cumulativeTokensForDay(ledger: ExperimentLedger, now: string): number {
  return ledger.entries.reduce((sum, entry) => {
    if (typeof entry.tokensConsumed !== "number" || entry.tokensConsumed <= 0) return sum;
    const at = entry.settledAt ?? entry.startedAt;
    return sameUtcDay(at, now) ? sum + entry.tokensConsumed : sum;
  }, 0);
}

/** The stop-flag scan over one finished run's signals. */
export function mandatoryStopFlags(signals: CampaignRunSignals): string[] {
  const flags: string[] = [];
  if (signals.throttleEventCount > 0) {
    flags.push(
      `run ${signals.runId}: ${signals.throttleEventCount} throttle/usage-limit signal(s) — tokens to the event are partial, hours contaminated; the batch ends here (design §6.2)`,
    );
  }
  if (
    signals.medianInterRequestLatencyMs !== null &&
    signals.medianOutputTokensPerRequest !== null
  ) {
    const predicted = latencyLawPredictionMs(signals.medianOutputTokensPerRequest);
    if (signals.medianInterRequestLatencyMs > LATENCY_STOP_MULTIPLIER * predicted) {
      flags.push(
        `run ${signals.runId}: median inter-request latency ${Math.round(signals.medianInterRequestLatencyMs).toLocaleString("en-US")}ms exceeds ${LATENCY_STOP_MULTIPLIER}x the fitted law's ${Math.round(predicted).toLocaleString("en-US")}ms for its size — a shared-plan degradation signal, not noise (design §6.2)`,
      );
    }
  }
  if (signals.authOrPermissionEvent) {
    flags.push(
      `run ${signals.runId}: an authentication/permission event occurred mid-run; the batch ends here (design §6.2)`,
    );
  }
  if (!signals.auditPassed) {
    flags.push(
      `run ${signals.runId}: the per-run gate/evaluator audit did not pass; the batch ends here (design §6.2)`,
    );
  }
  return flags;
}

/**
 * The gate. Refuses loudly, allows silently; never throws.
 *
 * A refusal from gates 1-3 is a QUOTA decision the operator can re-check
 * tomorrow. A non-empty `stopFlags` is different in kind: the batch is over
 * and resumption requires an owner-recorded decision — the caller must not
 * retry its way past it.
 */
export function authorizeCampaignLaunch(request: CampaignLaunchRequest): CampaignLaunchDecision {
  const refusals: string[] = [];
  const stopFlags = request.priorRunSignals.flatMap(mandatoryStopFlags);

  const cumulativeTokensToday = cumulativeTokensForDay(request.ledger, request.now);
  const projectedTokensToday = cumulativeTokensToday + Math.max(0, request.worstCaseTokens);

  if (!Number.isFinite(request.worstCaseTokens) || request.worstCaseTokens <= 0) {
    refusals.push(
      `the candidate run "${request.runId}" declares no positive worst-case token figure; a launch whose worst case is unknown cannot be checked against the daily budget`,
    );
  } else if (projectedTokensToday > CAMPAIGN_DAILY_TOKEN_BUDGET) {
    refusals.push(
      `today's cumulative subscription consumption is ${cumulativeTokensToday.toLocaleString("en-US")} tokens and the candidate's worst case is ${request.worstCaseTokens.toLocaleString("en-US")}; ${projectedTokensToday.toLocaleString("en-US")} would exceed the ${CAMPAIGN_DAILY_TOKEN_BUDGET.toLocaleString("en-US")}/day budget (design §6.1). The budget is enforced, not intended — launch tomorrow.`,
    );
  }

  if (request.batchLaunchesSoFar >= CAMPAIGN_MAX_BATCH_SIZE) {
    refusals.push(
      `this batch has already launched ${request.batchLaunchesSoFar} run(s), the maximum per batch (design §6.1: max ${CAMPAIGN_MAX_BATCH_SIZE}/batch, one batch/day)`,
    );
  }

  if (request.authorization.consumedCount >= request.authorization.maxLiveExecutions) {
    refusals.push(
      `the campaign authorization has consumed ${request.authorization.consumedCount} of ${request.authorization.maxLiveExecutions} executions; execution ${request.authorization.consumedCount + 1} is refused structurally, whatever anyone intends (design §6.6)`,
    );
  }

  if (stopFlags.length > 0) {
    refusals.push(
      `${stopFlags.length} mandatory stop flag(s) from earlier runs of this batch end it here; resumption requires an owner-RECORDED decision, not a retry (design §6.2)`,
    );
  }

  return {
    allowed: refusals.length === 0,
    refusals,
    stopFlags,
    cumulativeTokensToday,
    projectedTokensToday,
  };
}

/**
 * Distill a finished record into stop-flag signals. Tolerant of shape (it
 * reads a committed record, which may predate fields) but fail-closed on the
 * audit: a record whose gate outcome the caller cannot vouch for is a miss.
 */
export function campaignSignalsFromRecord(
  record: {
    runId: string;
    execution?: {
      session?: { throttleEventCount?: number };
      billingRoute?: { violations?: string[] };
      directUsage?: {
        requests: Array<{
          role: string;
          interResponseLatencyMs?: number;
          outputTokens: number;
        }>;
      };
      missingCapabilities?: string[];
    };
  },
  options: { auditPassed: boolean },
): CampaignRunSignals {
  const implementerRows = (record.execution?.directUsage?.requests ?? []).filter(
    (row) => row.role === "implementer",
  );
  const latencies = implementerRows
    .map((row) => row.interResponseLatencyMs)
    .filter((value): value is number => typeof value === "number")
    .sort((a, b) => a - b);
  const outputs = implementerRows.map((row) => row.outputTokens).sort((a, b) => a - b);
  const median = (sorted: number[]): number | null =>
    sorted.length === 0
      ? null
      : sorted.length % 2 === 1
        ? sorted[(sorted.length - 1) / 2]
        : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const authText = [
    ...(record.execution?.missingCapabilities ?? []),
    ...(record.execution?.billingRoute?.violations ?? []),
  ].join(" ");
  return {
    runId: record.runId,
    throttleEventCount: record.execution?.session?.throttleEventCount ?? 0,
    medianInterRequestLatencyMs: median(latencies),
    medianOutputTokensPerRequest: median(outputs),
    authOrPermissionEvent:
      /AUTH FAILURE|authentication|permission event|BILLING ROUTE VIOLATION/i.test(authText) ||
      (record.execution?.billingRoute?.violations?.length ?? 0) > 0,
    auditPassed: options.auditPassed,
  };
}
