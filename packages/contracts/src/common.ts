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
