import { z } from "zod";

import { SensitivityLevelSchema, TripletSchema } from "./common";
import { ResourceTypeSchema, RoleLevelSchema } from "./resources";

/** Public mirror of the engine's work packet. */
export const WorkPacketSchema = z.object({
  id: z.string(),
  taskRefs: z.array(z.string()),
  category: z.string(),
  effortHours: TripletSchema,
  aiSuitability: z.number().min(0).max(1),
  requiredSkills: z.array(z.string()),
  securitySensitivity: SensitivityLevelSchema,
  blastRadius: z.enum(["low", "medium", "high"]).optional(),
  dependencies: z.array(z.string()),
  /** Added in 1.8.0: lets the UI say WHY something was deferred honestly. */
  priority: z.enum(["critical", "high", "medium", "low"]).optional(),
});
export type PublicWorkPacket = z.infer<typeof WorkPacketSchema>;

export const PlanResourceSchema = z.object({
  ref: z.string(),
  label: z.string(),
  type: ResourceTypeSchema,
  level: RoleLevelSchema,
  quantity: z.number().int().min(1),
});

export const PlanAssignmentSchema = z.object({
  packetId: z.string(),
  resourceRef: z.string(),
  share: z.number().gt(0).max(1),
  executionMode: z.enum(["human", "ai_generation"]),
});

export const ReviewStepSchema = z.object({
  resourceRef: z.string(),
  hours: TripletSchema,
  kind: z.enum(["code_review", "qa", "security_review", "approval"]),
});

export const MentorshipSchema = z.object({
  menteeRef: z.string(),
  mentorRef: z.string(),
  hoursPerWeek: z.number().min(0),
});

export const PlanCostBreakdownSchema = z.object({
  labor: TripletSchema,
  ai: TripletSchema,
  mentor: TripletSchema,
  reviewer: TripletSchema,
  qa: TripletSchema,
  securityReview: TripletSchema,
  coordination: TripletSchema,
  rework: TripletSchema,
  total: TripletSchema,
  /**
   * Per-packet cost rollup (added in 1.9.0): each packet's labor + review
   * + qa + security review + rework, plus its allocated share of the
   * plan-level AI bucket (proportional to AI share-hours). Sum over
   * packets + coordination + mentor = total (within rounding). Optional
   * so pre-1.9.0 stored payloads remain valid.
   */
  packetCosts: z.record(TripletSchema).optional(),
  assumptions: z.array(z.string()),
  warnings: z.array(z.string()),
});

// ---------------------------------------------------------------------------
// AI usage estimation (added in 1.9.0) — the three-layer operating model
// that replaced the retired tokens-per-effort-hour AI cost formula. The
// engine infers an agent OPERATING workload (Layer 1), prices it per token
// type against an AI cost profile (Layer 2), and validates the result
// independently with a bounded revision loop (Layer 3).
// ---------------------------------------------------------------------------

/**
 * Optional company AI-cost economics (org.aiCostProfile). Every field is
 * optional: absent rates fall back to the pricing snapshot, with cache
 * rates derived from the input rate (10% read / 125% write).
 */
export const AiCostProfileSchema = z.object({
  source: z.enum(["customer_input", "pricing_snapshot_default"]).optional(),
  rates: z
    .object({
      inputPer1M: z.number().min(0).optional(),
      outputPer1M: z.number().min(0).optional(),
      cacheReadPer1M: z.number().min(0).optional(),
      cacheWritePer1M: z.number().min(0).optional(),
    })
    .optional(),
  /** 0-1 enterprise discount applied to provider token spend. */
  discountPct: z.number().min(0).max(1).optional(),
  /** $/active agent-hour for internally hosted inference, when used. */
  internalComputePerAgentHourUsd: z.number().min(0).optional(),
  /** Fixed monthly platform/seat subscription attributable to AI delivery. */
  subscriptionMonthlyUsd: z.number().min(0).optional(),
  /** Share of the subscription attributed to this project (0-1). */
  subscriptionAttributionPct: z.number().min(0).max(1).optional(),
  /** Provider tokens ride an existing committed-spend agreement. */
  committedSpend: z.boolean().optional(),
});
export type AiCostProfile = z.infer<typeof AiCostProfileSchema>;

export const AiUsageAssumptionSourceSchema = z.enum([
  "benchmark",
  "company_history",
  "customer_input",
  "derived",
  "pricing_snapshot",
]);

/**
 * One independent method Layer 3 attempted against the SCALE question — was
 * the inferred token consumption itself defensible — plus whether the data to
 * run it existed at all (added within 1.10.0).
 *
 * `unavailable` is a first-class status, not an error. Publishing only
 * `validation.status: "passed"` let an exact arithmetic reconciliation read as
 * a validated forecast; a reader deciding on a budget has to be able to see
 * which checks could not run and why.
 *
 * `independentOfEffortEstimate` is the field that separates a real scale check
 * from a ratio that cannot move: most methods multiply the same agent-hours on
 * both sides, so an order-of-magnitude error in the upstream AI effort
 * estimate propagates straight into the forecast without moving them.
 */
export const AiScaleCheckSchema = z.object({
  method: z.string(),
  status: z.enum(["passed", "failed", "unavailable"]),
  /** False = validates the token model only; blind to a mis-scaled effort estimate. */
  independentOfEffortEstimate: z.boolean(),
  detail: z.string(),
});
export type PublicAiScaleCheck = z.infer<typeof AiScaleCheckSchema>;

/**
 * The displayed price, partitioned into the billed token categories that
 * produce it (added within 1.10.0). Answers the arithmetic question — and
 * ONLY the arithmetic question — in a form a reviewer can re-add by hand
 * against an invoice.
 */
export const AiReconciliationSchema = z.object({
  lines: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      /** What this category covers, and why it does not overlap the others. */
      covers: z.string(),
      /** Provider usage field this maps onto; two categories share one line. */
      providerLine: z.string(),
      ratePer1M: z.number(),
      tokensExpected: z.number(),
      usdExpected: z.number(),
    }),
  ),
  /** The provider's single input line: fresh input PLUS tool traffic. */
  billedInputTokens: z.number(),
  totalTokens: z.number(),
  providerTotalUsd: z.number(),
  /** Lines re-add to the reported totals exactly. */
  reconciles: z.boolean(),
  /**
   * Whether tool and test-output tokens are billed as their own category or
   * already sit inside fresh/cached context — stated in one sentence because
   * counting them both ways is a correctness bug in either direction.
   */
  toolTokenTreatment: z.string(),
});
export type PublicAiReconciliation = z.infer<typeof AiReconciliationSchema>;

/**
 * One Layer-1 workload driver with the value used and where that value came
 * from (added within 1.10.0). A value with no origin is a defect, and a
 * benchmark presented as company history is a worse one — so the origin
 * travels with the number rather than living in prose beside it.
 */
export const AiWorkloadDriverSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.number(),
  unit: z.string(),
  origin: AiUsageAssumptionSourceSchema,
  /** Why this value for this project. */
  reason: z.string(),
});
export type PublicAiWorkloadDriver = z.infer<typeof AiWorkloadDriverSchema>;

/**
 * Where an inferred value came from, ordered strongest evidence first (added
 * within 1.11.0).
 *
 * Distinct from `AiUsageAssumptionSourceSchema`, which labels the prose
 * assumptions and has five broad values. This one is finer because the
 * distinctions matter to a reader deciding whether to trust a number:
 * "measured from our provider bill" and "a benchmark our own outcomes have
 * adjusted" are both company-specific and are not remotely the same claim.
 */
export const DriverOriginSchema = z.enum([
  "measured_provider_data",
  "company_history",
  "connected_repository",
  "customer_input",
  "workspace_configuration",
  "calibrated_benchmark",
  "generic_benchmark",
  "unresolved",
]);
export type PublicDriverOrigin = z.infer<typeof DriverOriginSchema>;

/**
 * A Layer-1 driver with its full provenance (added within 1.11.0).
 *
 * `AiWorkloadDriverSchema` above carries a scalar and a one-line reason and is
 * kept for readers written against 1.10.0. This carries what the standard
 * actually requires of an inferred value: a RANGE rather than a point, the
 * source and its date, whether the value says anything about this company in
 * particular, and the one factor most likely to move it.
 *
 * `companySpecific` is derived from `origin` at the engine, never set
 * independently, so a benchmark cannot be presented as company history.
 */
export const AiInferredDriverSchema = z.object({
  key: z.string(),
  label: z.string(),
  unit: z.string(),
  range: TripletSchema,
  origin: DriverOriginSchema,
  /** What produced it: the benchmark's name, the export, the repository. */
  source: z.string(),
  /** Why this value for this project. Empty only when unresolved. */
  reason: z.string(),
  /** Date or version of the source, where one exists. */
  asOf: z.string().optional(),
  companySpecific: z.boolean(),
  /** The single factor most likely to move this value, in plain words. */
  swingFactor: z.string(),
  /** Present when the value could not be inferred; render this, not the number. */
  unresolvedReason: z.string().optional(),
});
export type PublicAiInferredDriver = z.infer<typeof AiInferredDriverSchema>;

/**
 * The AI workload for ONE execution phase (added within 1.11.0), over the same
 * phase partition `phases` is drawn from — so the AI table and the cost table
 * beside it always describe the same phases.
 *
 * These sum to the plan-level workload EXACTLY, per token category and per
 * band. They decompose the plan total rather than determining it: phase bands
 * come from the schedule, and nothing derived from the schedule may change
 * what agents consume.
 */
export const AiPhaseWorkloadSchema = z.object({
  index: z.number().int().min(0),
  name: z.string(),
  startWeek: z.number(),
  finishWeek: z.number(),
  workingDays: z.number(),
  aiItemCount: z.number(),
  aiEffortHours: z.number(),
  humanOwnedEffortHours: z.number(),
  concurrentAgents: z.number(),
  agentHours: z.number(),
  complexityBand: z.enum(["simple", "medium", "complex"]),
  loopsPerHour: z.number(),
  loops: z.number(),
  totalTokens: TripletSchema,
  /** Only the drivers that genuinely differ between phases. */
  drivers: z.array(AiInferredDriverSchema),
});
export type PublicAiPhaseWorkload = z.infer<typeof AiPhaseWorkloadSchema>;

/**
 * One INDEPENDENT top-down route and what it concluded (added within 1.11.0).
 *
 * The difference between this and `AiScaleCheckSchema` is that a scale check
 * reports a verdict and this reports a NUMBER. "Two independent methods put
 * this between 200M and 900M tokens" is evidence a reader can weigh; "check
 * passed" is not.
 */
export const AiTopDownRouteSchema = z.object({
  method: z.string(),
  status: z.enum(["passed", "failed", "unavailable"]),
  independentOfEffortEstimate: z.boolean(),
  /** The token band this route implies on its own. Null when it could not run. */
  impliedTokens: TripletSchema.nullable(),
  /** How far the bottom-up forecast sits from this route. */
  ratio: z.number().nullable(),
  detail: z.string(),
  /** `over` means the bottom-up forecast is larger than this route supports. */
  direction: z.enum(["over", "under"]).optional(),
});
export type PublicAiTopDownRoute = z.infer<typeof AiTopDownRouteSchema>;

/** What the repository said about the codebase agents work in (1.11.0). */
export const AiRepositoryReadingSchema = z.object({
  scale: z.enum(["unknown", "small", "medium", "large", "very_large"]),
  linesOfCode: z.number().nullable(),
  /** True when repository metadata sized the per-loop codebase context. */
  sizedTheContext: z.boolean(),
  basis: z.string(),
});
export type PublicAiRepositoryReading = z.infer<typeof AiRepositoryReadingSchema>;

export const AiUsageEstimateSchema = z.object({
  /** Layer 1 — inferred agent operating workload. */
  workload: z.object({
    /** Concurrent agents in sustained operation (capped). */
    agents: z.number(),
    activeHoursPerDay: z.number(),
    workingDays: z.number(),
    agentHours: z.number(),
    /** Agentic execution loops (edit/test/inspect cycles). */
    loops: z.number(),
    /** Billed tokens by type over the whole plan. */
    tokensByType: z.object({
      uncachedInput: TripletSchema,
      cachedRead: TripletSchema,
      cacheWrite: TripletSchema,
      tool: TripletSchema,
      output: TripletSchema,
    }),
    totalTokens: TripletSchema,
    /**
     * Human-equivalent effort-hours of the AI-assigned work (added within
     * 1.10.0). The driver the whole forecast is proportional to, and the one
     * almost no check can see an error in — published so it can be argued
     * with instead of inferred.
     */
    aiEffortHours: z.number().optional(),
    /**
     * Distinct AI-assigned work items. Comes from the customer's backlog
     * rather than from an estimate, which is why it is the one scale axis
     * that moves when the effort estimate is wrong by an order of magnitude.
     */
    aiItemCount: z.number().optional(),
    /** Expected input tokens carried by ONE model request. */
    contextPerRequestTokens: z.number().optional(),
    /** Expected cached share of input-side tokens (0-1). */
    cacheHitShareOfInput: z.number().optional(),
    /** Effective retry × review-response multiplier on non-cached tokens. */
    iterationMultiplier: TripletSchema.optional(),
    /** Per-LOOP token sizes actually used, after any calibration or revision. */
    perLoopTokens: z
      .object({
        uncachedInput: TripletSchema,
        cachedRead: TripletSchema,
        cacheWrite: TripletSchema,
        tool: TripletSchema,
        output: TripletSchema,
      })
      .optional(),
  }),
  /** Layer 2 — deterministic token-type × rate pricing. */
  cost: z.object({
    byType: z.record(TripletSchema),
    providerTotal: TripletSchema,
    internalComputeUsd: TripletSchema,
    subscriptionAllocationUsd: TripletSchema,
    /** Everything the plan consumes: provider + internal + subscription. */
    attributedTotal: TripletSchema,
    /** New spend the plan causes (committed spend absorbs provider tokens). */
    incrementalTotal: TripletSchema,
  }),
  modelMix: z.array(z.object({ modelId: z.string(), share: z.number().min(0).max(1) })),
  /** Every operating assumption, labeled with where it came from. */
  assumptions: z.array(
    z.object({ text: z.string(), source: AiUsageAssumptionSourceSchema }),
  ),
  /**
   * The Layer-1 drivers behind the token figures, each labeled with where its
   * value came from (added within 1.10.0). Optional so pre-1.10.0 stored
   * payloads remain valid; absent means the run predates the ledger, NOT that
   * the drivers were measured.
   */
  workloadDrivers: z.array(AiWorkloadDriverSchema).optional(),
  /**
   * The same drivers with their full provenance — range, source, date,
   * company-specificity, and the factor that would move them (added within
   * 1.11.0). This is what Layer 1 emits; `workloadDrivers` above is the
   * flattened 1.10.0 view of it, kept for readers written against that shape.
   *
   * Belongs in structured evidence, not on the primary surface: nineteen rows
   * is a reference table, and a customer needs the two or three that matter.
   */
  inferredDrivers: z.array(AiInferredDriverSchema).optional(),
  /**
   * Per-phase AI workload over the same phase partition as `phases` (added
   * within 1.11.0). Sums to the plan workload exactly, per category and per
   * band.
   */
  phaseWorkloads: z.array(AiPhaseWorkloadSchema).optional(),
  /**
   * What the repository said about the codebase this work lands in (added
   * within 1.11.0). `sizedTheContext: false` means the largest single term in
   * the forecast is a flat benchmark that no project attribute varied — the
   * normal state until a repository is connected, and one the surfaces are
   * required to state rather than leave a reader to assume otherwise.
   */
  repository: AiRepositoryReadingSchema.optional(),
  /**
   * The arithmetic ledger: price partitioned into billed token categories
   * (added within 1.10.0). Optional for the same reason.
   */
  reconciliation: AiReconciliationSchema.optional(),
  /**
   * What measurement, if any, stands behind the token VOLUME (added within
   * 1.10.0). Separate from `validation` because a passing validation says
   * nothing about whether anything was measured.
   */
  evidence: z
    .object({
      /** Measured company history scaled Layer 1's per-loop token sizes. */
      calibrationApplied: z.boolean(),
      /** Recorded outcomes behind the measurement (0 = none recorded). */
      recordedSampleSize: z.number().int().min(0),
      /** What the records said, and why it was or was not applied. */
      note: z.string(),
    })
    .optional(),
  /** Layer 3 — independent validation with a bounded revision loop. */
  validation: z.object({
    status: z.enum(["passed", "revised", "unresolved"]),
    revisions: z.number().int().min(0),
    unresolved: z.array(z.string()),
    /**
     * Per-method record of the SCALE question, `unavailable` included (added
     * within 1.10.0). Optional so pre-1.10.0 stored payloads remain valid;
     * readers MUST treat absence as "not recorded", never as "all checks
     * passed" — the whole point of the ledger is that a status of "passed"
     * on the arithmetic never implied a validated scale.
     */
    scaleChecks: z.array(AiScaleCheckSchema).optional(),
    /**
     * The independent top-down forecast (added within 1.11.0): the routes that
     * arrived at a token band WITHOUT going through Layer 1's operating-hours
     * estimate, and whether the published figure agrees with them.
     *
     * `independentRouteCount: 0` with `agrees: null` is the honest state of a
     * workspace with no repository connected and nothing recorded, and must be
     * rendered as "nothing could check this" rather than omitted.
     */
    topDown: z
      .object({
        routes: z.array(AiTopDownRouteSchema),
        independentBand: TripletSchema.nullable(),
        independentRouteCount: z.number().int().min(0),
        agrees: z.boolean().nullable(),
      })
      .optional(),
    /**
     * The single most valuable input that would settle an unresolved estimate,
     * chosen by what actually failed (added within 1.11.0). Absent when
     * nothing failed.
     *
     * `unresolved` above carries plain-language sentences and no failure
     * codes: those strings are rendered, and prefixing them with the enum put
     * "Provide INDEPENDENT_SCALE_MISMATCH: …" in front of a customer. Codes
     * stay server-side on the failure records.
     */
    highestValueMissingInput: z.string().optional(),
  }),
});
export type PublicAiUsageEstimate = z.infer<typeof AiUsageEstimateSchema>;

export const ScheduleEntrySchema = z.object({
  packetId: z.string(),
  startWeek: z.number(),
  finishWeek: z.number(),
  slackWeeks: z.number(),
  onCriticalPath: z.boolean(),
  waitedForResources: z.boolean(),
});

/**
 * Typed capacity-wait facts for a plan's expected-pass schedule (added
 * within 1.9.0). `reviewerBound` is the ONLY sanctioned signal for "review
 * capacity limits this plan": surfaces that inferred it by pattern-matching
 * warning prose claimed a reviewer bottleneck on plans whose schedule had no
 * review queueing, and then offered "add review capacity" as a fix that
 * changed nothing. Optional so pre-existing stored payloads remain valid;
 * readers MUST treat absence as "not reviewer-bound", never as "assume it
 * is".
 *
 * Within 1.9.0, `reviewerBound` stopped being a wait RATIO and became a
 * counterfactual (see `moreReviewCapacity`): the ratio was wrong at both
 * extremes — it called a plan with 200 declared review h/week reviewer-bound
 * on queueing artifacts, and missed a plan stretched 22x by review scarcity
 * because a dependency chain puts review on the critical path without ever
 * queueing. `moreReviewCapacity` / `reviewConstrainedPacketIds` are optional
 * for the same backward-compatibility reason.
 */
export const CapacityWaitSchema = z.object({
  /** Total resource-wait weeks across items (expected pass). */
  totalWaitWeeks: z.number(),
  /** Of that total, time spent waiting for a reviewer to pick work up. */
  reviewWaitWeeks: z.number(),
  waitingPacketCount: z.number().int().min(0),
  reviewWaitingPacketCount: z.number().int().min(0),
  /**
   * What materially more review capacity would actually buy — the evidence
   * `reviewerBound` is decided on, reported so surfaces can quote it.
   */
  moreReviewCapacity: z
    .object({
      multiplier: z.number(),
      durationWeeks: z.number(),
      savedWeeks: z.number(),
      savedShare: z.number(),
    })
    .optional(),
  /**
   * The LEAST review capacity that meets the deadline, and what the plan
   * then takes — both measured, never extrapolated.
   *
   * `moreReviewCapacity` measures ONE point (a fixed 4x re-run). Naming it
   * is truthful but not minimal: on the rendered fixture plan 4x (12.8
   * h/week) finished a 10-week deadline in about 9 weeks when 9.4 h/week
   * meets it exactly, so a surface quoting it asks the customer to buy 3.4
   * review hours a week the deadline never required. This is the engine's answer to
   * "how much do I need?", found by bisecting the same expected-pass re-run
   * on the 0.1 h/week grid the customer's own input accepts, against the
   * policy gate's own deadline test.
   *
   * Null means NO capacity meets it (up to the largest the product accepts,
   * 1000 h/week), or there was nothing to measure against — no deadline
   * target, no declared review capacity, or no review work. Surfaces MUST
   * treat null as "no minimum exists" and fall back to `moreReviewCapacity`;
   * they must never extrapolate one. Absent (undefined) on payloads stored
   * before the engine measured it, which reads the same way.
   */
  reviewCapacityToMeetDeadline: z
    .object({
      /** Declared review capacity, h/week — a value the customer can type. */
      hoursPerWeek: z.number(),
      /** Expected duration of the re-run at that capacity. */
      durationWeeks: z.number(),
    })
    .nullable()
    .optional(),
  /** Work items that finish materially sooner under that counterfactual. */
  reviewConstrainedPacketIds: z.array(z.string()).optional(),
  /**
   * True when materially more review capacity would materially shorten this
   * plan.
   */
  reviewerBound: z.boolean(),
});
export type PublicCapacityWait = z.infer<typeof CapacityWaitSchema>;

/**
 * A derived execution phase (added within 1.9.0): a schedule-ordered band
 * of packets with a deterministic name, phase dependencies, the human
 * roles involved, AI/review notes, risks, and a cost that — summed over a
 * plan's phases — re-adds to cost.total exactly at cent precision per
 * band. Pure presentation over the schedule and per-packet costs; deriving
 * phases changes no engine number.
 */
export const PlanPhaseSchema = z.object({
  index: z.number().int().min(0),
  name: z.string(),
  /** Raw weeks (expected pass); clients format working durations. */
  startWeek: z.number(),
  finishWeek: z.number(),
  /** Schedule-ordered packet ids in this phase. */
  packetIds: z.array(z.string()),
  /** Earlier phases containing any dependency of this phase's packets. */
  dependsOnPhaseIndexes: z.array(z.number().int().min(0)),
  /** Labels of human resources executing or reviewing in this phase. */
  humanRoles: z.array(z.string()),
  aiAssisted: z.boolean(),
  aiNote: z.string().optional(),
  reviewNote: z.string().optional(),
  /** Packet costs + allocated share of plan overheads. */
  cost: TripletSchema,
  parallelWithPrevious: z.boolean(),
  risks: z.array(z.string()),
});
export type PublicPlanPhase = z.infer<typeof PlanPhaseSchema>;

/**
 * A quantified target overage (added in 1.8.0): how far a plan exceeds a
 * customer TARGET (budget or deadline). Targets are preferences that may be
 * exceeded with disclosure — unlike hard constraints (safety, policy,
 * capacity physics), which reject a plan outright.
 */
export const TargetOverageSchema = z.object({
  target: z.enum(["budget", "deadline"]),
  /** The submitted target value (USD or weeks). */
  limitValue: z.number(),
  /** The plan's expected value on the same basis. */
  actualValue: z.number(),
  /** actualValue - limitValue, in the target's unit. */
  overBy: z.number(),
  /** overBy / limitValue (0.10 = 10% over). */
  overPct: z.number(),
  unit: z.enum(["usd", "weeks"]),
});
export type TargetOverage = z.infer<typeof TargetOverageSchema>;

/**
 * Why an item in an AI-staffed plan is human-owned. Derived once by the
 * engine (packages/core types.ts) and rendered verbatim by every surface —
 * the hero's "Stays human" line, the plan card, and the evidence section —
 * because deriving it three times produced three different answers for the
 * same item (evaluator: VP, on an AI-heavy plan with security-labeled work).
 */
export const HumanOwnershipReasonSchema = z.enum([
  /** Security-sensitive, and company policy keeps it off AI. */
  "policy_restricted",
  /** Policy is silent; the work was rated a poor fit for AI generation. */
  "low_ai_suitability",
]);
export type HumanOwnershipReason = z.infer<typeof HumanOwnershipReasonSchema>;

/**
 * The customer-facing sentence fragment for each reason — ONE phrase per
 * reason, shared by every surface, so "the same item, the same reason" is
 * literally the same string rather than three paraphrases that drifted.
 * `HUMAN_OWNERSHIP_REASON_DETAIL` adds the because-clause where a surface
 * has room for it.
 */
export const HUMAN_OWNERSHIP_REASON_TEXT: Record<HumanOwnershipReason, string> = {
  policy_restricted: "kept human-owned under the AI usage policy",
  low_ai_suitability: "kept human-owned because it is a poor fit for AI generation",
};

export const HUMAN_OWNERSHIP_REASON_DETAIL: Record<HumanOwnershipReason, string> = {
  policy_restricted: "security-sensitive work is not assigned to AI",
  low_ai_suitability: "the work was rated a poor fit for AI generation, not restricted by policy",
};

export const PolicyRejectionSchema = z.object({
  code: z.enum([
    /** AI tooling is set to unavailable for the analysis (added in 1.9.0). */
    "AI_TOOLING_UNAVAILABLE",
    "AI_ON_SECURITY_SENSITIVE",
    "INTERN_ON_HIGH_BLAST_RADIUS",
    "INTERN_ON_SECURITY_SENSITIVE",
    "MENTOR_CAPACITY_EXCEEDED",
    "REVIEWER_CAPACITY_EXCEEDED",
    "TOO_MANY_INTERNS",
    "BUDGET_EXCEEDED",
    "DEADLINE_EXCEEDED",
    "PROHIBITED_DATA",
  ]),
  message: z.string(),
  bindingConstraint: z.string(),
  /**
   * Constraint class (added in 1.8.0): "hard" rejections (safety, policy,
   * capacity) remove a plan from consideration; "target" overages (budget,
   * deadline) keep the plan presentable with quantified disclosure.
   * Optional so pre-1.8.0 stored payloads remain valid; readers treat
   * absence as "hard" (the historical behavior).
   */
  kind: z.enum(["hard", "target"]).optional(),
  /** Present exactly when kind === "target". */
  overage: TargetOverageSchema.optional(),
});

/** A fully evaluated candidate execution plan. */
export const ExecutionPlanSchema = z.object({
  id: z.string(),
  templateId: z.string(),
  label: z.string(),
  /**
   * The scope TARGET this plan was generated at (the `@suffix` in its id),
   * NOT what it delivers. Scope is met by deferring whole items, which
   * rarely lands on the requested percentage, so a 0.7 plan usually
   * delivers more than 70%. Surfaces stating a delivered percentage must
   * read `deliveredEffortShare`.
   */
  scopePct: z.number().gt(0).max(1),
  /**
   * Packet ids deferred by a reduced-scope plan (added in 1.6.0): the
   * lowest-priority, dependency-safe packets fitted to the (1 - scope)
   * effort budget. Empty for full-scope plans; optional so pre-1.6.0
   * payloads remain valid.
   */
  deferredPacketIds: z.array(z.string()).optional(),
  /**
   * What the plan ACTUALLY delivers (added within 1.9.0): kept expected
   * effort as a share of the submitted backlog's expected effort (1 = full
   * backlog). `packets` and `deferredPacketIds` partition the submission;
   * this is the share of the work the delivered side carries. Optional so
   * stored pre-existing payloads remain valid — readers fall back to
   * `scopePct` when it is absent.
   */
  deliveredEffortShare: z.number().gt(0).max(1).optional(),
  /**
   * Packets routed to HUMAN execution because company policy forbids AI
   * at their sensitivity (added in 1.8.0): one restricted item reroutes
   * instead of invalidating the plan. Disclosure only — assignments
   * already reflect it.
   *
   * NARROW BY CONSTRUCTION: it lists only work AI would OTHERWISE have
   * executed, so it is empty for a restricted item that also scores low on
   * AI suitability. Surfaces answering "why is this item human-owned?"
   * must read `humanOwnershipReasons`, not this.
   */
  policyReroutedPacketIds: z.array(z.string()).optional(),
  /**
   * The one canonical reason each fully human-owned item is not
   * AI-executed (added within 1.9.0). Present on plans that staff AI;
   * optional so stored pre-existing payloads remain valid — readers fall
   * back to `policyReroutedPacketIds` there, which is what those payloads
   * were rendered with at the time.
   */
  humanOwnershipReasons: z.record(HumanOwnershipReasonSchema).optional(),
  aiModelId: z.string().optional(),
  resources: z.array(PlanResourceSchema),
  packets: z.array(WorkPacketSchema),
  assignments: z.array(PlanAssignmentSchema),
  reviewChains: z.record(z.array(ReviewStepSchema)),
  mentorships: z.array(MentorshipSchema),
  cost: PlanCostBreakdownSchema,
  durationWeeks: TripletSchema,
  schedule: z.array(ScheduleEntrySchema),
  /**
   * Typed capacity-wait facts (added within 1.9.0). Optional so stored
   * pre-existing payloads remain valid; absence means "not known to be
   * reviewer-bound".
   */
  capacityWait: CapacityWaitSchema.optional(),
  /**
   * Derived execution phases (added within 1.9.0): 1–6 schedule-ordered
   * bands whose costs sum to cost.total exactly. Optional so stored
   * pre-phase payloads remain valid; additive presentation only.
   */
  phases: z.array(PlanPhaseSchema).optional(),
  criticalPath: z.array(z.string()),
  risk: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  paretoOptimal: z.boolean(),
  dominatedBy: z.array(z.string()),
  tags: z.array(z.string()),
  requiresHumanReview: z.boolean(),
  reviewReasons: z.array(z.string()),
  /** Non-empty exactly when the plan was policy-rejected. */
  rejectionReasons: z.array(PolicyRejectionSchema),
  warnings: z.array(z.string()),
  /**
   * Three-layer AI usage estimate (added in 1.9.0): present exactly when
   * the plan staffs an AI agent resource and a token-rate source exists
   * (pricing snapshot or customer AI cost profile). The cost.ai bucket
   * equals this estimate's attributed total. Optional so pre-1.9.0 stored
   * payloads remain valid.
   */
  aiUsage: AiUsageEstimateSchema.optional(),
  /**
   * Whether the plan meets every submitted target (added in 1.8.0).
   * Optional so pre-1.8.0 payloads remain valid; absence on a candidate
   * means "within targets" (historically only fully-valid plans were
   * candidates).
   */
  withinTargets: z.boolean().optional(),
  /** Quantified budget/deadline overages; empty when withinTargets. */
  targetOverages: z.array(TargetOverageSchema).optional(),
});
export type PublicExecutionPlan = z.infer<typeof ExecutionPlanSchema>;

export const ScenarioFeasibilitySchema = z.enum([
  /** At least one candidate meets every hard constraint and target. */
  "feasible",
  /** Credible plans exist but every one exceeds ≥1 target (disclosed). */
  "near_feasible",
  /** No plan survives the hard constraints (or there is nothing to plan). */
  "none",
]);
export type ScenarioFeasibility = z.infer<typeof ScenarioFeasibilitySchema>;

export const ScenarioSetSchema = z.object({
  candidates: z.array(ExecutionPlanSchema),
  rejected: z.array(ExecutionPlanSchema),
  recommendedPlanId: z.string().nullable(),
  /**
   * cheapest / fastest / lowest_risk / balanced / best_within_constraints /
   * best_near_feasible / ai_heavy / engineer_heavy / intern_friendly.
   */
  named: z.record(z.string()),
  warnings: z.array(z.string()),
  /** Added in 1.8.0; absent on legacy payloads (derive from candidates). */
  feasibility: ScenarioFeasibilitySchema.optional(),
  /**
   * What tier the recommendation came from (added in 1.8.0):
   * "within_targets" (full scope, all targets met), "reduced_scope"
   * (targets met by deferring work), "over_targets" (best near-feasible
   * plan; overages disclosed). Null when nothing is recommendable.
   */
  recommendationBasis: z
    .enum(["within_targets", "reduced_scope", "over_targets"])
    .nullable()
    .optional(),
});
export type PublicScenarioSet = z.infer<typeof ScenarioSetSchema>;

export const SensitivityResultSchema = z.object({
  variable: z.string(),
  description: z.string(),
  flipMultiplier: z.number().nullable(),
  maxCostImpactPct: z.number(),
  maxDurationImpactPct: z.number(),
});

export const ClarificationQuestionSchema = z.object({
  question: z.string(),
  relatedPath: z.string().optional(),
  reason: z.string(),
});

// ---------------------------------------------------------------------------
// Planning questions (added in 1.8.0) — the triaged, answerable replacement
// for the flat clarification list. Clarifications remain the raw audit
// trail; questions are deduplicated across items, ranked by materiality,
// and each carries what is assumed meanwhile so the analysis never blocks
// on an unanswered question.
// ---------------------------------------------------------------------------

export const QuestionImpactSchema = z.enum([
  "feasibility",
  "timeline",
  "cost",
  "staffing",
  "review_capacity",
  "dependencies",
  "scope",
  "policy",
  "ranking",
]);

export const PlanningQuestionSchema = z.object({
  /** Stable within an analysis; answers reference it. */
  id: z.string(),
  kind: z.enum([
    "estimates",
    "review_capacity",
    "dependency",
    "item_gap",
    "context_fact",
    "normalizer",
  ]),
  /** Concise customer-facing wording. */
  question: z.string(),
  /** Why the answer materially changes the recommendation. */
  why: z.string(),
  /** What the analysis assumes while unanswered (plain language). */
  currentAssumption: z.string().optional(),
  /** A suggested answer the user can accept in one click. */
  recommendedDefault: z.string().optional(),
  impact: z.array(QuestionImpactSchema),
  /** Materiality rank, higher = more material; drives display order. */
  priority: z.number(),
  /** Work items this question spans (deduplicated project-level asks). */
  relatedItems: z
    .array(z.object({ key: z.string(), title: z.string() }))
    .default([]),
  /** How the UI should collect the answer. */
  answerType: z.enum([
    "hours_per_item",
    "hours_per_week",
    "text",
    "confirm_dependency",
  ]),
  /** For confirm_dependency questions only. */
  dependency: z
    .object({ itemKey: z.string(), dependsOnKey: z.string() })
    .optional(),
});
export type PlanningQuestion = z.infer<typeof PlanningQuestionSchema>;

/** One saved answer to a planning question. */
export const QuestionAnswerSchema = z.object({
  questionId: z.string(),
  /** answered = user-provided value; use_default = accept the suggested
   *  default; unknown = keep the labeled assumption and stop asking. */
  response: z.enum(["answered", "use_default", "unknown"]),
  /** Free-text or numeric answer (hours_per_week, text). */
  value: z.union([z.number(), z.string()]).optional(),
  /** Per-item hour answers (hours_per_item). */
  itemValues: z.record(z.number().min(0)).optional(),
  /** confirm_dependency: true = dependency exists. */
  confirmed: z.boolean().optional(),
});
export type QuestionAnswer = z.infer<typeof QuestionAnswerSchema>;

/**
 * Customer-facing pipeline progress (added in 1.8.0). Stage names are
 * product language — internal agent names never appear here.
 */
export const AnalysisProgressSchema = z.object({
  stage: z.enum([
    "queued",
    "reading_backlog",
    "structuring_work",
    "profiling_work",
    "checking_constraints",
    "building_scenarios",
    "preparing_recommendation",
  ]),
  /** Set during profiling_work: items profiled so far / total. */
  profiledCount: z.number().int().min(0).optional(),
  totalItems: z.number().int().min(0).optional(),
  startedAt: z.string(),
  updatedAt: z.string(),
});
export type AnalysisProgress = z.infer<typeof AnalysisProgressSchema>;

/** Plain-language terminal failure for a run (added in 1.8.0). */
export const AnalysisErrorSchema = z.object({
  code: z.enum([
    "LLM_UNAVAILABLE",
    "LLM_INVALID_OUTPUT",
    "TIMEOUT",
    "INTERNAL",
    "INTERRUPTED",
  ]),
  /** Customer-facing sentence; never internal detail. */
  message: z.string(),
  retryable: z.boolean(),
  occurredAt: z.string(),
});
export type AnalysisError = z.infer<typeof AnalysisErrorSchema>;

export const AssumptionSchema = z.object({
  text: z.string(),
  provenance: z.enum([
    "company_provided",
    "integration_imported",
    "historical_measurement",
    "configured_assumption",
    "llm_inferred",
    "calculated",
  ]),
});
