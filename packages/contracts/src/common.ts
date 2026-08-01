import { z } from "zod";

/**
 * Provenance model: every context value the planning engine consumes is
 * classified by where it came from. Missing information is never treated as
 * fact; contradictions are represented, never silently merged; LLM-inferred
 * values never overwrite company-provided or integration-imported facts.
 */
export const ProvenanceSchema = z.enum([
  "company_provided",
  "integration_imported",
  "historical_measurement",
  "configured_assumption",
  "llm_inferred",
  "calculated",
]);
export type Provenance = z.infer<typeof ProvenanceSchema>;

export const FactStatusSchema = z.enum(["present", "missing", "contradictory"]);
export type FactStatus = z.infer<typeof FactStatusSchema>;

/**
 * Metadata attached to a context value, keyed by dotted path in
 * CompanyContext.factMeta (e.g. "org.riskTolerance", "work.items.PROJ-1").
 */
export const FactMetaSchema = z.object({
  provenance: ProvenanceSchema,
  status: FactStatusSchema,
  /** 0-1. llm_inferred facts are always < 1. */
  confidence: z.number().min(0).max(1),
  /** Source references: doc ids, Jira keys, Slack permalinks, snapshot dates. */
  evidence: z.array(z.string()).optional(),
  /** Conflicting values are kept and surfaced, never silently merged. */
  contradictions: z
    .array(z.object({ valueJson: z.string(), source: z.string() }))
    .optional(),
  /** Freshness timestamp (ISO 8601). */
  asOf: z.string().optional(),
});
export type FactMeta = z.infer<typeof FactMetaSchema>;

/**
 * Deterministic estimate range. All engine numerics are triplets; single
 * values are widened by a configured uncertainty multiplier at the boundary.
 * Invariant: optimistic <= expected <= pessimistic.
 */
export const TripletSchema = z
  .object({
    optimistic: z.number(),
    expected: z.number(),
    pessimistic: z.number(),
  })
  .refine(
    (t) => t.optimistic <= t.expected && t.expected <= t.pessimistic,
    { message: "Triplet must satisfy optimistic <= expected <= pessimistic" },
  );
export type Triplet = z.infer<typeof TripletSchema>;

export const SensitivityLevelSchema = z.enum(["none", "low", "medium", "high"]);
export type SensitivityLevel = z.infer<typeof SensitivityLevelSchema>;

export const RiskToleranceSchema = z.enum(["low", "medium", "high"]);
export type RiskTolerance = z.infer<typeof RiskToleranceSchema>;

/**
 * Deterministic what-if overrides applied by
 * POST /api/v1/analyses/:id/recompute (which never calls the LLM). Defined
 * here (not in api.ts) because both the recompute request and read-side
 * surfaces (AnalysisResponse lineage, the review queue) reference it.
 */
export const RecomputeOverridesSchema = z.object({
  laborRateMultiplier: z.number().gt(0).optional(),
  effortMultiplier: z.number().gt(0).optional(),
  aiSuitabilityMultiplier: z.number().min(0).optional(),
  aiPriceMultiplier: z.number().gt(0).optional(),
  reviewerCapacityMultiplier: z.number().min(0).optional(),
  mentorCapacityMultiplier: z.number().min(0).optional(),
  uncertaintyMultiplier: z.number().gt(0).optional(),
  scopePct: z.number().gt(0).max(1).optional(),
  budgetUsd: z.number().min(0).nullable().optional(),
  deadlineWeeks: z.number().gt(0).nullable().optional(),
  riskTolerance: RiskToleranceSchema.optional(),
  /** false removes ai_agent profiles from candidate generation. */
  aiToolingAvailable: z.boolean().optional(),
  /**
   * Answer-driven overrides (added in 1.8.0), applied deterministically on
   * recompute. Keys are work-item external keys; values replace the item's
   * expected effort hours (range re-derived at ±30%).
   */
  itemEffortHours: z.record(z.number().min(0).max(10_000)).optional(),
  /** Declared weekly review capacity (replaces the unconfigured default). */
  reviewCapacityHoursPerWeek: z.number().min(0).max(1_000).optional(),
  /** Confirmed dependencies to add to the packet DAG (from answers). */
  addDependencies: z
    .array(z.object({ itemKey: z.string(), dependsOnKey: z.string() }))
    .max(500)
    .optional(),
  /**
   * Metadata only (never feeds a computation): how many saved question
   * answers were applied to this recompute, so the lineage banner can
   * account for answers (including free-text ones) that produce no
   * numeric override.
   */
  answersApplied: z.number().int().min(0).optional(),
  /**
   * Metadata only: saved answers that are RECORDED for reviewers but do
   * not feed any computation (free-text answers). Split from
   * answersApplied so the lineage never overclaims what moved the numbers.
   */
  answersRecorded: z.number().int().min(0).optional(),
});
export type RecomputeOverrides = z.infer<typeof RecomputeOverridesSchema>;
