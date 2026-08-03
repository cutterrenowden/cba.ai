import { z } from "zod";

import { RecomputeOverridesSchema, RiskToleranceSchema } from "./common";
import { ContextImportSchema, WorkItemInputSchema } from "./context";
import { WorkItemSourceSchema } from "./integrations";
import {
  AnalysisErrorSchema,
  AnalysisProgressSchema,
  AssumptionSchema,
  ClarificationQuestionSchema,
  PlanningQuestionSchema,
  QuestionAnswerSchema,
  ScenarioSetSchema,
  SensitivityResultSchema,
} from "./plan";
import { ResourceTypeSchema, RoleLevelSchema } from "./resources";
import { ReviewDecisionSummarySchema } from "./reviews";

// NOTE: RecomputeOverridesSchema historically lived in this module; it now
// sits in common.ts so reviews.ts can reference it without an import cycle.
// The package barrel re-exports common.ts, so consumers importing it from
// "@cba/contracts" are unaffected. Do not re-export it here as well - two
// `export *` sources for one name would make the barrel binding ambiguous.

// ---------------------------------------------------------------------------
// POST /api/v1/analyses
// ---------------------------------------------------------------------------

export const AnalysisConstraintsSchema = z.object({
  budgetUsd: z.number().min(0).nullable().default(null),
  deadlineWeeks: z.number().gt(0).nullable().default(null),
  riskTolerance: RiskToleranceSchema.optional(),
});

// Upper bounds guard against request-size / collection-size denial of service.
// The workItems path is fully deterministic (never hits the LLM) so it bypasses
// per-tenant usage metering; without a cap an authenticated user could drive
// the planning engine to CPU/memory exhaustion. Bounds are generous — far above
// any realistic planning input — so they never reject legitimate use.
export const MAX_GOAL_CHARS = 5_000;
export const MAX_BACKLOG_TEXT_CHARS = 500_000;
export const MAX_WORK_ITEMS = 2_000;

export const CreateAnalysisRequestSchema = z
  .object({
    goal: z.string().min(1).max(MAX_GOAL_CHARS),
    /**
     * Pasted raw backlog; normalized by the LLM backlog normalizer.
     * Control characters (except tab/newline) are stripped: Postgres JSONB
     * rejects U+0000, so a binary-garbage paste used to 500 at storage
     * instead of degrading to a readable "nothing to plan" result.
     */
    backlogText: z
      .string()
      .max(MAX_BACKLOG_TEXT_CHARS)
      .transform((text) => text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""))
      .optional(),
    /** Pre-structured items; used as-is (no LLM normalization needed). */
    workItems: z.array(WorkItemInputSchema).max(MAX_WORK_ITEMS).optional(),
    /**
     * Server-side reference to synced tracker items (canonical Jira path):
     * the backend loads stored normalized items itself. Deterministic - no
     * LLM normalization.
     */
    workItemSource: WorkItemSourceSchema.optional(),
    constraints: AnalysisConstraintsSchema.default({ budgetUsd: null, deadlineWeeks: null }),
  })
  .refine(
    (r) =>
      (r.backlogText !== undefined && r.backlogText.trim().length > 0) ||
      (r.workItems?.length ?? 0) > 0 ||
      r.workItemSource !== undefined,
    { message: "Provide backlogText, workItems, or workItemSource" },
  )
  // An empty or whitespace-only paste is caught HERE, instantly — it used
  // to round-trip the LLM and come back as a confusing "no work packets"
  // failure (rescue baseline: 3.1 s + 2 questions for an empty string).
  .refine((r) => r.backlogText === undefined || r.backlogText.trim().length > 0, {
    message: "The pasted backlog is empty. Paste ticket titles or notes, or use structured items.",
    path: ["backlogText"],
  });
export type CreateAnalysisRequest = z.infer<typeof CreateAnalysisRequestSchema>;

/**
 * "running" and "error" were added in 1.8.0 with the asynchronous pipeline:
 * a run is created immediately (status "running", live progress) and either
 * completes ("complete"/"review_required"/"failed") or terminates with a
 * plain-language, retryable "error". "failed" remains the engine outcome
 * "nothing plannable" (no packets / cycles / all plans hard-blocked) — it is
 * NOT a technical failure.
 */
export const AnalysisStatusSchema = z.enum([
  "running",
  "complete",
  "review_required",
  "failed",
  "error",
]);

/**
 * Evidence summary (added in 1.6.0): what actually supports the analysis,
 * derived deterministically from stored state. This is the honest
 * replacement for presenting the internal confidence heuristic as a
 * probability-like decimal: it says where estimates came from, whether
 * forecasts are calibrated by real outcomes, whether the recommendation
 * survives the tested sensitivity range, and what to confirm before
 * approval. Presentation metadata only — nothing here feeds a computation.
 */
export const EvidenceSummarySchema = z.object({
  /** "provisional" when material inputs are defaulted or missing. */
  standing: z.enum(["grounded", "provisional"]),
  /** One-sentence basis statement for the primary surface. */
  basis: z.string(),
  effortSources: z.object({
    declared: z.number().int().min(0),
    storyPoints: z.number().int().min(0),
    defaulted: z.number().int().min(0),
    /** Analyses stored before effort provenance existed. */
    unknown: z.number().int().min(0),
  }),
  profileSources: z.object({
    llmInferred: z.number().int().min(0),
    declared: z.number().int().min(0),
    defaulted: z.number().int().min(0),
  }),
  calibration: z.object({
    calibrated: z.boolean(),
    /** Logged outcomes counted toward calibration; null when calibrated. */
    loggedOutcomes: z.number().int().min(0).nullable(),
    /** Applied company-parameter correction factor (additive 1.7.0). */
    appliedFactor: z.number().nullable().optional(),
    /** Version of the applied company parameter (additive 1.7.0). */
    parameterVersion: z.number().int().nullable().optional(),
    /** Distinct outcomes behind the applied factor (additive 1.7.0). */
    sampleCount: z.number().int().nullable().optional(),
  }),
  reviewCapacityDeclared: z.boolean(),
  /** Whether the recommendation survives the tested sensitivity range. */
  robustness: z.enum(["holds", "flips", "unknown"]),
  flipSummary: z.string().nullable(),
  /** At most three actions that would most change the numbers. */
  confirmBeforeApproval: z.array(z.string()).max(3),
});
export type EvidenceSummary = z.infer<typeof EvidenceSummarySchema>;

/**
 * The editable planning inputs THIS analysis version actually ran on
 * (added in 1.9.0).
 *
 * `constraints` already carried budget/deadline/risk, but scope and AI
 * availability had no read-side representation at all — so the edit panel
 * hard-coded "Full scope (current)" and "Available (current)" as its first
 * options. A 70%-scope analysis headed "RECOMMENDED PLAN — REDUCED SCOPE —
 * 70% SCOPE" therefore offered "Full scope (current)" pre-selected, and
 * picking the genuinely-current 70% (or the genuinely-different full scope)
 * registered as no change: "Change at least one input before recomputing."
 * (evaluator P1, reproduced on the rendered app.)
 *
 * Everything here is derived from stored inputs — the post-override policy
 * and pinned scope ladder the engines ran with. Presentation of stored
 * state only; nothing here feeds a computation.
 */
export const AnalysisInputsUsedSchema = z.object({
  budgetUsd: z.number().nullable(),
  deadlineWeeks: z.number().nullable(),
  riskTolerance: RiskToleranceSchema,
  /** Scope target this version planned to; 1 = the full backlog. */
  scopePct: z.number().gt(0).max(1),
  /** True when a customer declared the target (vs the engine's own ladder). */
  scopeDeclared: z.boolean(),
  /** Whether AI-assisted plans were eligible in this version's comparison. */
  aiToolingAvailable: z.boolean(),
  /** Whether an AI agent profile is stored with this analysis to staff. */
  aiToolingConfigured: z.boolean(),
  /** Declared weekly review capacity; null when none was ever declared. */
  reviewCapacityHoursPerWeek: z.number().nullable(),
});
export type AnalysisInputsUsed = z.infer<typeof AnalysisInputsUsedSchema>;

export const AnalysisResponseSchema = z.object({
  id: z.string(),
  goal: z.string(),
  status: AnalysisStatusSchema,
  scenarioSet: ScenarioSetSchema,
  sensitivity: z.array(SensitivityResultSchema),
  clarifications: z.array(ClarificationQuestionSchema),
  assumptions: z.array(AssumptionSchema),
  warnings: z.array(z.string()),
  /** Plan confidence combining context completeness and estimate spread. */
  confidence: z.number().min(0).max(1),
  completenessScore: z.number().min(0).max(1),
  contextSnapshotAt: z.string(),
  /** Null when pricing was unavailable (fallback rates used, warned). */
  pricingFetchedAt: z.string().nullable(),
  /** Data categories included in LLM prompts (data-minimization record). */
  includedDataCategories: z.array(z.string()),
  requiresHumanReview: z.boolean(),
  reviewStatus: z.enum(["not_required", "pending", "approved", "rejected", "overridden", "info_requested"]),
  createdAt: z.string(),
  /**
   * Version lineage (added in 1.4.0). Non-null when this analysis is a
   * deterministic recompute of another: `parentId` names the source
   * analysis, `overrides` records exactly the what-if overrides applied
   * (an empty object = a blank-override replay). Optional so pre-1.4.0
   * payloads remain valid.
   */
  parentId: z.string().nullable().optional(),
  overrides: RecomputeOverridesSchema.nullable().optional(),
  /**
   * The effective constraints this analysis was evaluated against (added in
   * 1.5.0): the stored values after any recompute overrides were applied.
   * Presentation surfacing of stored inputs — display layers use it to
   * relate scenario durations/costs to the deadline and budget the engine
   * enforced (audit BL-51); nothing here feeds a computation. Optional so
   * pre-1.5.0 payloads remain valid.
   */
  constraints: AnalysisConstraintsSchema.nullable().optional(),
  /**
   * Every editable input this version actually used (added in 1.9.0), so
   * edit surfaces can preselect the real value instead of guessing a
   * default. Optional/nullable so pre-1.9.0 payloads remain valid; readers
   * must treat absence as "unknown", never as "the default".
   */
  inputsUsed: AnalysisInputsUsedSchema.nullable().optional(),
  /**
   * The most recent recorded review decision (added in 1.4.0), so decision
   * surfaces can show who decided, when, and why without a separate query.
   * Null when no decision has been recorded yet.
   */
  latestReviewDecision: ReviewDecisionSummarySchema.nullable().optional(),
  /**
   * Evidence summary (added in 1.6.0). Optional so pre-1.6.0 payloads
   * remain valid; readers must treat absence as "derive it or omit the
   * evidence panel", never as "grounded".
   */
  evidence: EvidenceSummarySchema.optional(),
  /**
   * Triaged, answerable planning questions (added in 1.8.0): deduplicated
   * across work items and ranked by materiality. `clarifications` remains
   * the raw per-source audit trail. Optional on legacy payloads.
   */
  questions: z.array(PlanningQuestionSchema).optional(),
  /** Saved answers keyed by question id (added in 1.8.0). */
  answers: z.array(QuestionAnswerSchema).optional(),
  /** Live pipeline progress; non-null exactly while status === "running". */
  progress: AnalysisProgressSchema.nullable().optional(),
  /** Terminal failure detail; non-null exactly when status === "error". */
  error: AnalysisErrorSchema.nullable().optional(),
  /**
   * The submitted request as stored (added in 1.8.0): lets "Back to
   * backlog" / "Edit inputs" restore the FULL composer state (backlog
   * text, items, constraints), not just the goal. Same-tenant data the
   * caller already submitted; absent on legacy rows.
   */
  rawInput: z.unknown().optional(),
  /**
   * Work-item key → human title (added in 1.8.0): every surface that
   * mentions an item id ("defers: ITEM-2") can name the actual work.
   * Absent on legacy rows.
   */
  itemTitles: z.record(z.string()).optional(),
  /**
   * The capacity facts THIS analysis was evaluated against (added in
   * 1.8.0), from the stored policy — so edit surfaces can prefill actual
   * values and capacity numbers render consistently with the plans.
   * Absent on legacy rows.
   */
  /**
   * Evidence chain for security-sensitivity raises (added in 1.8.0): the
   * profiler's verbatim quotes + rationale per raised item, so a "kept
   * human-owned per policy" decision is auditable from the page.
   */
  sensitivityFindings: z
    .array(
      z.object({
        key: z.string(),
        title: z.string(),
        declared: z.string(),
        assessed: z.string(),
        evidence: z.array(z.string()),
        rationale: z.string(),
      }),
    )
    .optional(),
  capacityContext: z
    .object({
      reviewerHoursPerWeekAvailable: z.number(),
      reviewCapacityDeclared: z.boolean(),
      mentorHoursPerWeekAvailable: z.number(),
      maxSupportedInterns: z.number().int(),
      internLimitReason: z.enum(["mentor_capacity", "work_volume"]).optional(),
    })
    .nullable()
    .optional(),
});
export type AnalysisResponse = z.infer<typeof AnalysisResponseSchema>;

// ---------------------------------------------------------------------------
// POST /api/v1/analyses/:id/answers — save question answers (no recompute);
// the follow-up "update analysis" recompute applies them deterministically.
// ---------------------------------------------------------------------------

export const AnswerQuestionsRequestSchema = z.object({
  answers: z.array(QuestionAnswerSchema).min(1).max(200),
});
export type AnswerQuestionsRequest = z.infer<typeof AnswerQuestionsRequestSchema>;

// ---------------------------------------------------------------------------
// POST /api/v1/analyses/:id/recompute — deterministic, never calls the LLM
// ---------------------------------------------------------------------------

export const RecomputeRequestSchema = z.object({
  overrides: RecomputeOverridesSchema,
});
export type RecomputeRequest = z.infer<typeof RecomputeRequestSchema>;

// ---------------------------------------------------------------------------
// Context endpoints
// ---------------------------------------------------------------------------

/** POST /api/v1/context/import — body is ContextImportSchema (see context.ts). */
export const ContextImportRequestSchema = ContextImportSchema;

// ---------------------------------------------------------------------------
// GET /api/v1/capacity
// ---------------------------------------------------------------------------

export const CapacityReportResponseSchema = z.object({
  utilization: z.array(
    z.object({
      label: z.string(),
      resourceType: ResourceTypeSchema,
      roleLevel: RoleLevelSchema,
      availableHoursPerWeek: z.number(),
      assignedHoursPerWeek: z.number(),
      utilization: z.number(),
      flag: z.enum(["over_allocated", "at_risk", "healthy", "under_utilized"]),
    }),
  ),
  bottlenecks: z.array(
    z.object({
      kind: z.enum(["mentor_capacity", "reviewer_capacity", "resource_over_allocation"]),
      message: z.string(),
      bindingConstraint: z.string(),
    }),
  ),
  internPlanning: z.object({
    mentorHoursPerWeekAvailable: z.number(),
    supportedByMentorCapacity: z.number().int(),
    internSuitableHours: z.number(),
    supportedByWorkVolume: z.number().int(),
    recommendedInternRange: z.tuple([z.number().int(), z.number().int()]),
    notes: z.array(z.string()),
  }),
  reviewer: z.object({
    availableHoursPerWeek: z.number(),
    requiredHoursPerWeek: z.number(),
    maxAiPacketsPerWeek: z.number().int(),
  }),
  /**
   * The absorption ceiling (added in 1.3.0): how much AI-agent output the
   * org's review capacity can merge, computed deterministically from
   * resource profiles and the synced backlog.
   */
  absorptionCeiling: z.object({
    reviewHoursPerWeekAvailable: z.number(),
    reviewHoursPerWeekRequiredAtFullAi: z.number(),
    /** < 1 = reviewer-bound; null = no AI-suitable work in the backlog. */
    maxAiThroughputMultiplier: z.number().nullable(),
    bindingConstraint: z.enum(["reviewer_capacity", "ai_suitable_work_volume"]),
    notes: z.array(z.string()),
  }),
  requiresHumanReview: z.literal(true),
});
export type CapacityReportResponse = z.infer<typeof CapacityReportResponseSchema>;

// ---------------------------------------------------------------------------
// GET /api/v1/usage
// ---------------------------------------------------------------------------

export const UsageSummaryResponseSchema = z.object({
  policy: z.object({
    monthlyIncludedUsd: z.number(),
    hardCapUsd: z.number(),
    ratePerMinute: z.number().int(),
    overagesEnabled: z.boolean(),
  }),
  monthToDateSuccessfulCostUsd: z.number(),
  remainingIncludedUsd: z.number(),
  successfulCalls: z.number().int(),
  failedCalls: z.number().int(),
});
export type UsageSummaryResponse = z.infer<typeof UsageSummaryResponseSchema>;

// ---------------------------------------------------------------------------
// GET /api/v1/pricing/models
// ---------------------------------------------------------------------------

export const PricingModelsResponseSchema = z.object({
  available: z.boolean(),
  fetchedAt: z.string().nullable(),
  isStale: z.boolean(),
  models: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      provider: z.string(),
      inputPer1M: z.number().nullable(),
      outputPer1M: z.number().nullable(),
      contextLength: z.number().nullable(),
    }),
  ),
});
export type PricingModelsResponse = z.infer<typeof PricingModelsResponseSchema>;
