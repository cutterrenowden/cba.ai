/**
 * Outcome (actuals) logging, forecast-vs-actual accuracy reporting, and
 * versioned company calibration parameters. Added in 1.7.0.
 *
 * Semantics that matter to consumers:
 * - Optional actual fields left blank stay NULL end-to-end; missing is
 *   never coerced to zero and never enters a ratio.
 * - Outcomes are append-only; the latest record per analysis supersedes
 *   earlier ones for calibration and reporting.
 * - Calibration parameters are proposed deterministically and applied to
 *   future analyses only after human approval; rollback restores the
 *   previous approved version.
 */
import { z } from "zod";

import {
  AiUsageActualsRecordSchema,
  AiUsageActualsSchema,
} from "./ai-usage-actuals";

export const OutcomeStatusSchema = z.enum([
  "delivered",
  "partially_delivered",
  "abandoned",
]);
export type OutcomeStatus = z.infer<typeof OutcomeStatusSchema>;

export const OutcomeInputSchema = z
  .object({
    /**
     * All-in delivery cost: labor + AI/provider spend + contractors.
     * Omit when unknown — an unknown cost is honest; an invented one
     * corrupts calibration. Never coerced to 0.
     */
    actualCostUsd: z.number().finite().nonnegative().optional(),
    /**
     * Total person-hours across everyone who worked on the delivery,
     * including AI supervision and review time — not elapsed calendar
     * time. This is the field the effort correction is computed from.
     */
    actualTimeHours: z.number().finite().positive(),
    status: OutcomeStatusSchema.default("delivered"),
    /** Stored candidate plan id actually executed; omit if unsure. */
    executedPlanId: z.string().min(1).optional(),
    actualQualityScore: z.number().finite().min(0).max(1).optional(),
    actualReworkHours: z.number().finite().nonnegative().optional(),
    actualReviewHours: z.number().finite().nonnegative().optional(),
    /** Hours spent directing/steering AI work, excluding formal review. */
    actualSupervisionHours: z.number().finite().nonnegative().optional(),
    /** Metered/billed AI provider spend, if known. */
    actualAiSpendUsd: z.number().finite().nonnegative().optional(),
    /** Hours spent on work outside the planned scope. */
    unplannedHours: z.number().finite().nonnegative().optional(),
    /** Planned packet/work-item ids that were NOT delivered. */
    undeliveredPacketIds: z.array(z.string().min(1)).max(500).optional(),
    /** true = met, false = missed, omitted/null = unknown. */
    deadlineMet: z.boolean().nullable().optional(),
    /**
     * Recorded ACTUAL AI usage for the delivery (workspace/analysis-level
     * aggregates only; source is manual entry or a synthetic export
     * fixture — no live tracking exists). Additive in 1.9.0.
     */
    aiUsageActuals: AiUsageActualsSchema.optional(),
    notes: z.string().max(4000).optional(),
  })
  // Strict: a typo'd optional field name must fail loudly, not vanish.
  .strict();
export type OutcomeInput = z.infer<typeof OutcomeInputSchema>;

export const OutcomeRecordSchema = z.object({
  id: z.string(),
  analysisId: z.string(),
  status: OutcomeStatusSchema,
  executedPlanId: z.string().nullable(),
  /** Null = not provided (unknown), never zero. */
  actualCostUsd: z.number().nullable(),
  actualTimeHours: z.number(),
  actualQualityScore: z.number().nullable(),
  actualReworkHours: z.number().nullable(),
  actualReviewHours: z.number().nullable(),
  actualSupervisionHours: z.number().nullable(),
  actualAiSpendUsd: z.number().nullable(),
  unplannedHours: z.number().nullable(),
  undeliveredPacketIds: z.array(z.string()).nullable(),
  deadlineMet: z.boolean().nullable(),
  /**
   * Recorded AI-usage actuals with the derived tokensPerAgentHour. Null =
   * none recorded. Optional so payloads produced before 1.9.0 still parse.
   */
  aiUsageActuals: AiUsageActualsRecordSchema.nullable().optional(),
  notes: z.string().nullable(),
  loggedBy: z.object({ name: z.string(), email: z.string() }).nullable(),
  createdAt: z.string(),
  /** True when a later outcome for the same analysis supersedes this one. */
  superseded: z.boolean(),
});
export type OutcomeRecordView = z.infer<typeof OutcomeRecordSchema>;

// ---------------------------------------------------------------------------
// Accuracy report
// ---------------------------------------------------------------------------

export const AccuracyMetricSummarySchema = z.object({
  n: z.number().int(),
  medianRatio: z.number(),
  minRatio: z.number(),
  maxRatio: z.number(),
  above: z.number().int(),
  below: z.number().int(),
  coverageInside: z.number().int(),
  coverageN: z.number().int(),
});

export const AccuracyStandingSchema = z.enum([
  "no_evidence",
  "early_evidence",
  "observed",
  "provisional",
  "established",
]);

export const AccuracyRowSchema = z.object({
  analysisId: z.string(),
  goal: z.string(),
  status: OutcomeStatusSchema,
  loggedAt: z.string(),
  effortRatio: z.number().nullable(),
  costRatio: z.number().nullable(),
  withinEffortRange: z.boolean().nullable(),
  withinCostRange: z.boolean().nullable(),
  supervisionShareObserved: z.number().nullable(),
  supervisionSharePredicted: z.number().nullable(),
  notes: z.array(z.string()),
});

export const AccuracyReportSchema = z.object({
  rows: z.array(AccuracyRowSchema),
  totals: z.object({
    withOutcomes: z.number().int(),
    delivered: z.number().int(),
    partiallyDelivered: z.number().int(),
    abandoned: z.number().int(),
  }),
  effort: AccuracyMetricSummarySchema.nullable(),
  cost: AccuracyMetricSummarySchema.nullable(),
  supervision: z
    .object({
      n: z.number().int(),
      medianObservedShare: z.number(),
      medianPredictedShare: z.number().nullable(),
    })
    .nullable(),
  standing: AccuracyStandingSchema,
  statements: z.array(z.string()),
});
export type AccuracyReportView = z.infer<typeof AccuracyReportSchema>;

// ---------------------------------------------------------------------------
// Versioned company calibration parameters
// ---------------------------------------------------------------------------

export const CalibrationParameterStatusSchema = z.enum([
  "proposed",
  "approved",
  "rejected",
  "superseded",
  "rolled_back",
]);

export const CalibrationParameterSchema = z.object({
  id: z.string(),
  key: z.string(),
  baselineValue: z.number(),
  proposedValue: z.number(),
  appliedValue: z.number().nullable(),
  method: z.string(),
  sampleCount: z.number().int(),
  status: CalibrationParameterStatusSchema,
  version: z.number().int(),
  previousId: z.string().nullable(),
  proposedAt: z.string(),
  /** Null on rows proposed before proposer tracking (repair cycle 1). */
  proposedBy: z.object({ name: z.string(), email: z.string() }).nullable().optional(),
  decidedAt: z.string().nullable(),
  decidedBy: z.object({ name: z.string(), email: z.string() }).nullable(),
  effectiveAt: z.string().nullable(),
  evidence: z.object({
    medianRatio: z.number().nullable(),
    clampApplied: z.boolean(),
    signCounts: z.object({ above: z.number().int(), below: z.number().int() }),
    ratios: z.array(z.number()),
  }),
});
export type CalibrationParameterView = z.infer<typeof CalibrationParameterSchema>;

/**
 * The calibration overview surface: accuracy report + parameter state +
 * the deterministic proposal candidate (when the evidence clears the bar).
 */
export const CalibrationOverviewSchema = z.object({
  report: AccuracyReportSchema,
  /** Analyses in this company with no logged outcome (denominator). */
  analysesWithoutOutcome: z.number().int(),
  /** Currently applied (approved) parameter, if any. */
  currentParameter: CalibrationParameterSchema.nullable(),
  /**
   * Deterministic proposal the current evidence supports, or null. Never
   * applied without approval.
   */
  proposalCandidate: z
    .object({
      key: z.string(),
      value: z.number(),
      sampleCount: z.number().int(),
      eligible: z.boolean(),
      /** Why the proposal is or is not offered (counts-first sentence). */
      basis: z.string(),
    })
    .nullable(),
  parameterHistory: z.array(CalibrationParameterSchema),
  /**
   * Observed cost bias (median actual/predicted cost; shown for
   * transparency, never applied — effort correction already moves cost).
   */
  costBiasFactor: z.number().nullable().optional(),
  /**
   * Cost deviation effort error alone does not explain (median of
   * per-sample costRatio/effortRatio); diagnostic only.
   */
  costResidualFactor: z.number().nullable().optional(),
  /**
   * OBSERVED AI-usage calibration derived from recorded actuals on logged
   * outcomes (additive in 1.9.0). Observation only — nothing here is
   * applied to estimates automatically; application follows the same
   * approval-gated company-parameter path as the effort correction.
   * Metrics stay null below the minimum sample gate.
   */
  aiCalibration: z
    .object({
      tokensPerAgentHour: z.number().nullable(),
      retryFactor: z.number().nullable(),
      loopsPerHour: z.number().nullable(),
      sampleSize: z.number().int().nonnegative(),
      confidenceNote: z.string(),
    })
    .nullable()
    .optional(),
});
export type CalibrationOverview = z.infer<typeof CalibrationOverviewSchema>;

export const CalibrationDecisionRequestSchema = z.object({
  action: z.enum(["approve", "reject", "rollback"]),
  /** Required for approve/reject: the proposal being decided. */
  parameterId: z.string().min(1).optional(),
  /** Rollback only: parameter key; defaults to the effort correction. */
  key: z.string().min(1).optional(),
  reason: z.string().max(2000).optional(),
});
export type CalibrationDecisionRequest = z.infer<typeof CalibrationDecisionRequestSchema>;
