/**
 * CALIBRATION OBSERVATIONS — one row per measured execution, per driver.
 *
 * ===========================================================================
 * WHY THE INTERMEDIATE DRIVERS AND NOT THE TOTAL
 * ===========================================================================
 *
 * Fitting a correction to the token total would produce one number that made
 * the corpus fit and explained nothing. The previous pass's log-space
 * attribution showed the error concentrated in ONE link — operating hours per
 * effort-hour carried up to 93% of the token error on 9 of 10 records — and a
 * total-level correction would have spread that across every term including
 * the ones that were already right.
 *
 * So calibration targets the links:
 *
 *   active agent-hours                how long agents run
 *   tokens per active agent-hour      how hard they burn while running
 *   retry intensity                   how much of that is repetition
 *   repository-context tokens/loop    how much codebase they carry per turn
 *
 * Each is separately measurable, separately wrong, and separately fixable.
 *
 * ===========================================================================
 * TWO KINDS OF EVIDENCE, KEPT APART
 * ===========================================================================
 *
 * A CORRECTION observation has both a predicted and an actual, and can say
 * "the forecast was 1.6x high on this link". Only a run with a frozen
 * ARCHITECT forecast in front of it can produce one — which means, by
 * construction, only our own runs and a customer's.
 *
 * A LEVEL observation has an actual and no prediction, and can only say "this
 * link came out at 815,000 tokens per agent-hour somewhere in the world". Every
 * public run is one of these. It is a prior on where the quantity sits; it is
 * not evidence that our forecast of it is wrong, because there was no forecast.
 *
 * Merging the two would let a published SWE-agent trajectory vote on whether
 * OUR estimator is biased, which it cannot know. `DriverObservation.predicted`
 * is nullable precisely so the two stay distinguishable at every downstream
 * step, and `fitDriverCorrection` refuses level-only rows outright.
 *
 * ===========================================================================
 * SYNTHETIC IS EXCLUDED, NOT DOWN-WEIGHTED
 * ===========================================================================
 *
 * `synthetic_invariant` carries weight 0 AND is filtered before weighting.
 * Both, because a weight is a number somebody can change and a filter is not.
 */
import {
  isPredictiveAccuracyTier,
  isBenchmarkEvidence,
  type BenchmarkEvidenceTier,
  type BenchmarkExecutionRecord,
  type ExternalAgentRunRecord,
} from "@cba/contracts";

import { assessCalibrationValidity } from "../benchmark/validity";
import { evidenceEligibility, type EvidenceScope } from "../benchmark/evidence-eligibility";

export const CALIBRATION_DRIVERS = [
  "active_agent_hours",
  "tokens_per_active_agent_hour",
  "retry_intensity",
  "repository_context_tokens_per_loop",
] as const;
export type CalibrationDriver = (typeof CALIBRATION_DRIVERS)[number];

export const CALIBRATION_DRIVER_LABELS: Record<CalibrationDriver, string> = {
  active_agent_hours: "Active agent-hours",
  tokens_per_active_agent_hour: "Tokens per active agent-hour",
  retry_intensity: "Retry intensity (repeated attempts per attempt)",
  repository_context_tokens_per_loop: "Repository-context tokens per loop",
};

/**
 * How much a tier's evidence counts.
 *
 * The gap between `local_same_agent` and `public_different_agent` is a factor
 * of ten, and it is a factor of ten because a different scaffold differs in
 * stopping rule, tool surface, caching policy and prompt structure — four
 * confounds, each of which moves tokens per turn by more than the correction
 * being fitted.
 */
export const TIER_WEIGHTS: Record<BenchmarkEvidenceTier, number> = {
  local_same_agent: 1,
  customer_measured: 0.7,
  public_same_agent: 0.25,
  public_different_agent: 0.1,
  synthetic_invariant: 0,
};

export interface DriverObservation {
  observationId: string;
  driver: CalibrationDriver;
  tier: BenchmarkEvidenceTier;
  /**
   * Repeated executions of the SAME task share this. The holdout splitter
   * keeps a group whole, so a second run of a task the model was fitted on
   * cannot turn up in the test set.
   */
  groupId: string;
  repositoryId: string;
  taskId: string;
  /** ISO day. Null when the record does not carry a usable date. */
  observedOn: string | null;
  /** Null on a LEVEL observation; present on a CORRECTION observation. */
  predicted: number | null;
  actual: number;
  weight: number;
  /** Where this row came from, in a clause. Rendered in the report. */
  provenance: string;
}

export function isCorrectionObservation(observation: DriverObservation): boolean {
  return observation.predicted !== null && observation.predicted > 0;
}

// ---------------------------------------------------------------------------
// From a benchmark record
// ---------------------------------------------------------------------------

function isoDay(timestamp: string): string | null {
  const parsed = Date.parse(timestamp);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString().slice(0, 10) : null;
}

function positive(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * Rows from one measured benchmark record.
 *
 * Refuses anything that is not `isBenchmarkEvidence` — a synthetic fixture or
 * an unavailable outcome contributes nothing, and returns an empty array
 * rather than a row with holes.
 *
 * An UNCLASSIFIED record (no `evidenceTier`) is also refused. Defaulting it to
 * `local_same_agent` would be assuming the most heavily weighted tier for a
 * record nobody classified.
 */
export function observationsFromRecord(record: BenchmarkExecutionRecord): DriverObservation[] {
  if (!isBenchmarkEvidence(record)) return [];
  const tier = record.evidenceTier;
  if (tier === undefined || !isPredictiveAccuracyTier(tier)) return [];
  if (record.outcome.status !== "measured") return [];
  // THE VALIDITY GATE, HERE, where records become calibration input — not only
  // in the human-run assessment command. A measured, tiered, parseable record
  // can still describe an execution the harness broke (executor blocked by
  // permissions, wrong model served, truncated change surface): every one of
  // those is a beautifully consistent record of an experiment nobody ran, and
  // this is the line it must not cross.
  //
  // Scoped to records CARRYING an execution envelope: the gate's checklist
  // encodes the automated runner's obligations, and a customer-measured or
  // console-transcribed record legitimately has no envelope to check. Its
  // honesty rests on the record contract itself — and on the tier weights.
  if (record.execution !== undefined && !assessCalibrationValidity(record).valid) return [];

  const outcome = record.outcome;
  const forecast = record.preExecution.forecast;
  const repositoryId = record.preExecution.repository.id;
  const taskId = record.preExecution.task.id;
  // Every repetition of one task shares a group. `runId` is per repetition and
  // would put run 1 in training and run 2 in testing.
  const groupId = `${repositoryId}:${taskId}`;
  const observedOn = isoDay(record.recordedAt);
  const weight = TIER_WEIGHTS[tier];

  const rows: DriverObservation[] = [];
  const push = (
    driver: CalibrationDriver,
    predicted: number | null,
    actual: number | null,
    provenance: string,
  ) => {
    if (!positive(actual)) return;
    rows.push({
      observationId: `${record.runId}:${driver}`,
      driver,
      tier,
      groupId,
      repositoryId,
      taskId,
      observedOn,
      predicted: positive(predicted) ? predicted : null,
      actual,
      weight,
      provenance,
    });
  };

  push(
    "active_agent_hours",
    forecast.agentHours.expected,
    outcome.actualActiveAgentHours,
    "frozen forecast agentHours.expected against outcome.actualActiveAgentHours",
  );

  const predictedBurn = positive(forecast.agentHours.expected)
    ? forecast.totalTokens.expected / forecast.agentHours.expected
    : null;
  const actualBurn = positive(outcome.actualActiveAgentHours)
    ? outcome.actualTotalTokens / outcome.actualActiveAgentHours
    : null;
  push(
    "tokens_per_active_agent_hour",
    predictedBurn,
    actualBurn,
    "forecast tokens/agent-hour against the same ratio of two recorded quantities",
  );

  // Retry intensity: repeated attempts per attempt. LEVEL only — a benchmark
  // forecast does not publish a retry term of its own, so there is nothing to
  // correct, only a level to learn.
  const attempts = outcome.attempts;
  if (attempts && attempts.totalAttempts > 0 && attempts.retriedAttempts !== undefined) {
    push(
      "retry_intensity",
      null,
      attempts.retriedAttempts / attempts.totalAttempts,
      "outcome.attempts.retriedAttempts / totalAttempts (level only; the frozen forecast carries no retry term to correct)",
    );
  }

  // Repository context per loop, using the runtime's turn count as the loop
  // analogue. LEVEL only, and the provenance says the unit is not the
  // estimator's own — see comparison.ts on why turns and loops are not the
  // same quantity.
  const turns = record.execution?.session?.turnCount;
  const byType = outcome.tokensByType;
  if (positive(turns) && byType?.cachedRead !== undefined && byType.cacheWrite !== undefined) {
    push(
      "repository_context_tokens_per_loop",
      null,
      (byType.cachedRead + byType.cacheWrite) / turns,
      "(cached read + cache write) per runtime turn. LEVEL only, and a turn is not the estimator's loop: this sizes where the quantity sits, not whether the forecast of it was wrong",
    );
  }

  return rows;
}

// ---------------------------------------------------------------------------
// From an imported public run
// ---------------------------------------------------------------------------

/**
 * Rows from one public run.
 *
 * Every row is LEVEL-only, always, with no exception path — there was no
 * ARCHITECT forecast in front of somebody else's run, so `predicted` is
 * structurally null here rather than conditionally null.
 */
export function observationsFromExternalRun(
  record: ExternalAgentRunRecord,
): DriverObservation[] {
  if (!isPredictiveAccuracyTier(record.evidenceTier)) return [];
  const weight = TIER_WEIGHTS[record.evidenceTier];
  const observedOn = isoDay(record.importedAt);
  const rows: DriverObservation[] = [];

  const push = (driver: CalibrationDriver, actual: number | null, provenance: string) => {
    if (!positive(actual)) return;
    rows.push({
      observationId: `${record.sourceId}:${record.taskId}:${driver}`,
      driver,
      tier: record.evidenceTier,
      groupId: record.repetitionGroupId,
      repositoryId: record.repositoryName,
      taskId: record.taskId,
      observedOn,
      predicted: null,
      actual,
      weight,
      provenance,
    });
  };

  const hours = record.outcome.activeAgentHours;
  push(
    "active_agent_hours",
    hours ?? null,
    `${record.sourceId} published active agent-hours for this run`,
  );
  if (positive(hours)) {
    push(
      "tokens_per_active_agent_hour",
      record.outcome.totalTokens / hours,
      `${record.sourceId} tokens divided by its own published agent-hours`,
    );
  }

  if (positive(record.outcome.attemptCount) && record.outcome.attemptCount > 1) {
    push(
      "retry_intensity",
      (record.outcome.attemptCount - 1) / record.outcome.attemptCount,
      `${record.sourceId} published ${record.outcome.attemptCount} attempts at this task`,
    );
  }

  return rows;
}

// ---------------------------------------------------------------------------
// The dataset
// ---------------------------------------------------------------------------

export interface CalibrationDataset {
  observations: DriverObservation[];
  /** Counts by tier, so a reader sees the mixture before any number. */
  byTier: Record<BenchmarkEvidenceTier, number>;
  byDriver: Record<CalibrationDriver, { correction: number; level: number }>;
  /** Records that were offered and refused, with why. */
  excluded: Array<{ id: string; reason: string }>;
  /**
   * Which eligibility scope built this dataset. "confirmatory" (the default)
   * excludes measurements whose execution was not authorization-compliant;
   * "exploratory" includes them. Carried on the dataset so anything derived
   * from it can state its scope on its own face.
   */
  scope: EvidenceScope;
}

export function buildCalibrationDataset(input: {
  records?: BenchmarkExecutionRecord[];
  externalRuns?: ExternalAgentRunRecord[];
  /** Defaults to "confirmatory": governance-ineligible runs are excluded with reasons. */
  scope?: EvidenceScope;
}): CalibrationDataset {
  const scope: EvidenceScope = input.scope ?? "confirmatory";
  const observations: DriverObservation[] = [];
  const excluded: CalibrationDataset["excluded"] = [];

  for (const record of input.records ?? []) {
    // Governance overlay before measurement: a sound measurement whose
    // execution was not authorized may not determine a confirmatory
    // conclusion. It is excluded HERE, loudly, rather than deep in a fit.
    const eligibility = evidenceEligibility(record.runId);
    if (scope === "confirmatory" && !eligibility.confirmatoryEligible) {
      excluded.push({ id: record.runId, reason: eligibility.reason });
      continue;
    }
    const rows = observationsFromRecord(record);
    if (rows.length === 0) {
      const validity = assessCalibrationValidity(record);
      excluded.push({
        id: record.runId,
        reason: record.evidenceClass === "synthetic_fixture"
          ? "a synthetic fixture: its numbers were authored to exercise the harness and are never evidence about a forecast, at any sample size"
          : record.outcome.status !== "measured"
            ? `the run has no measured outcome (${record.outcome.status}); the forecast was frozen and nothing has been run against it yet`
            : record.evidenceTier === undefined
            ? "no evidenceTier: the record does not say whose execution produced it, and defaulting it would assume the most heavily weighted tier"
            : !validity.valid
              ? `refused by the validity gate: ${validity.failures.map((failure) => failure.class).join(", ")} — a measured record of a broken execution is not evidence about the forecast`
              : "measured, but carries none of the driver quantities",
      });
      continue;
    }
    observations.push(...rows);
  }

  for (const run of input.externalRuns ?? []) {
    const rows = observationsFromExternalRun(run);
    if (rows.length === 0) {
      excluded.push({
        id: `${run.sourceId}:${run.taskId}`,
        reason:
          "the source publishes no agent-hours and no attempt count, so it supports no driver in this experiment (its token total alone cannot be turned into a rate)",
      });
      continue;
    }
    observations.push(...rows);
  }

  const byTier = Object.fromEntries(
    (Object.keys(TIER_WEIGHTS) as BenchmarkEvidenceTier[]).map((tier) => [
      tier,
      observations.filter((row) => row.tier === tier).length,
    ]),
  ) as Record<BenchmarkEvidenceTier, number>;

  const byDriver = Object.fromEntries(
    CALIBRATION_DRIVERS.map((driver) => {
      const rows = observations.filter((row) => row.driver === driver);
      return [
        driver,
        {
          correction: rows.filter(isCorrectionObservation).length,
          level: rows.filter((row) => !isCorrectionObservation(row)).length,
        },
      ];
    }),
  ) as CalibrationDataset["byDriver"];

  return {
    observations: observations.sort((a, b) =>
      a.observationId < b.observationId ? -1 : a.observationId > b.observationId ? 1 : 0,
    ),
    byTier,
    byDriver,
    excluded,
    scope,
  };
}
