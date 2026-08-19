/**
 * The company AI environment, and the one choice a project makes about it.
 *
 * WHY A TWO-STATE FLAG WAS NOT ENOUGH
 *
 * Today the whole of a company's AI posture reaches the engine as one
 * boolean, `PolicyContext.aiToolingAvailable`. That flag is correct as far as
 * it goes — the rescue made it reversible and got it to the engine — but it
 * cannot express any of the things an engineering organisation actually
 * decides: which models are approved, whose inference it runs on, what the
 * negotiated rate is, how many agents may run at once, whether source code may
 * leave the network, or which categories of work a human must review.
 *
 * Every one of those already affects the forecast. Concurrency changes the
 * schedule; the rate changes the bill; source-handling rules change what work
 * an agent may touch at all. Until now they were either absent, or smuggled in
 * through unrelated fields, or entered as hand-written JSON.
 *
 * WHAT THE CUSTOMER IS ASKED, AND WHAT THEY ARE NOT
 *
 * The company answers this once. A PROJECT then makes one choice from three:
 * use the approved tools, restrict further for this project, or use no AI. A
 * technically informed customer never enters a token count, a cache rate, a
 * loop rate, a tool-call count or a retry multiplier — those are the engine's
 * problem, and asking for them is how a planning tool becomes a spreadsheet
 * with extra steps.
 *
 * COMPATIBILITY
 *
 * Every field here is optional and the whole environment is optional. An
 * analysis with no environment behaves exactly as it does today: the two-state
 * flag decides availability and the benchmarks supply the rest.
 * `resolveAiPosture` in @cba/core maps a posture back onto that flag, so
 * stored analyses keep working and a workspace can adopt this incrementally.
 *
 * IMPLEMENTATION STATUS, STATED HONESTLY
 *
 * This pass delivers the contract, the resolution logic, and the tests. What
 * is NOT built: a UI for editing the environment (the AI cost profile now has
 * one; this does not), enforcement of spend limits against live usage, and
 * per-provider routing of individual work items. Those are named in the review
 * report rather than half-built here.
 */
import { z } from "zod";

import { AiCostProfileSchema } from "./plan";

/** Where inference runs. Changes what may be sent, not only what it costs. */
export const AiDeploymentKindSchema = z.enum([
  /** A commercial API over the public internet. */
  "external_api",
  /** A commercial model in the company's own cloud tenancy or VPC. */
  "private_deployment",
  /** A model the company hosts and operates itself. */
  "self_hosted",
]);
export type AiDeploymentKind = z.infer<typeof AiDeploymentKindSchema>;

/** An approved model, and the terms it is approved under. */
export const ApprovedAiModelSchema = z.object({
  /** Provider-qualified id, e.g. "anthropic/claude-sonnet-5". */
  id: z.string().min(1),
  /** Display name for a customer surface. */
  label: z.string().min(1).optional(),
  provider: z.string().min(1),
  deployment: AiDeploymentKindSchema,
  /**
   * Rates for THIS model, when they differ from the workspace default —
   * a negotiated rate, or an internal cost-recovery figure.
   */
  costProfile: AiCostProfileSchema.optional(),
  /**
   * Whether source code may be sent to this model. False routes every
   * code-touching item to a model where it is true, or to a person.
   */
  mayReceiveSourceCode: z.boolean().default(true),
  /** Whether customer or otherwise sensitive data may be sent. */
  mayReceiveSensitiveData: z.boolean().default(false),
  /** Free text: what this model is approved for, in the company's words. */
  approvedFor: z.string().max(500).optional(),
});
export type ApprovedAiModel = z.infer<typeof ApprovedAiModelSchema>;

/** An approved agent platform or coding tool, and what it costs to have. */
export const ApprovedAiToolSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  /** Internal tools are the company's own; external are vendors'. */
  kind: z.enum(["internal", "external"]),
  /** Per-seat monthly subscription, where the tool is licensed that way. */
  seatMonthlyUsd: z.number().finite().nonnegative().optional(),
  seats: z.number().int().nonnegative().optional(),
  /** Flat platform fee independent of seats. */
  platformMonthlyUsd: z.number().finite().nonnegative().optional(),
});
export type ApprovedAiTool = z.infer<typeof ApprovedAiToolSchema>;

/**
 * Commercial terms that apply across models. Distinct from a per-model
 * `costProfile`: these are about the CONTRACT, not about a price per token.
 */
export const AiCommercialTermsSchema = z.object({
  /** Fraction (0-1) off provider list, negotiated across the account. */
  enterpriseDiscountPct: z.number().min(0).max(1).optional(),
  /**
   * Spend already committed under an agreement. A project riding committed
   * spend consumes budget that is already gone, so its INCREMENTAL cost is
   * lower than its attributed cost — the engine reports both and never
   * conflates them.
   */
  committedSpendUsd: z.number().finite().nonnegative().optional(),
  /** Provisioned/reserved throughput held regardless of use. */
  reservedCapacityMonthlyUsd: z.number().finite().nonnegative().optional(),
  /** $/active agent-hour for internally hosted inference. */
  internalInferencePerAgentHourUsd: z.number().finite().nonnegative().optional(),
  /** Where the rates came from, and when. */
  pricingSource: z
    .enum(["negotiated_contract", "provider_list", "internal_cost_recovery", "unknown"])
    .optional(),
  pricingAsOf: z.string().optional(),
});
export type AiCommercialTerms = z.infer<typeof AiCommercialTermsSchema>;

/** Hard operating limits. These change the schedule, not only the bill. */
export const AiOperatingLimitsSchema = z.object({
  /**
   * Most agents that may run at once across the company. Bounds the
   * engine's own concurrency cap; it never raises it.
   */
  maxConcurrentAgents: z.number().int().positive().optional(),
  /** Ceiling on AI spend for one project, USD. */
  projectSpendLimitUsd: z.number().finite().nonnegative().optional(),
  /** Ceiling on AI spend for one team per month, USD. */
  teamMonthlySpendLimitUsd: z.number().finite().nonnegative().optional(),
});
export type AiOperatingLimits = z.infer<typeof AiOperatingLimitsSchema>;

/** What AI may touch, and what a person must do about it afterwards. */
export const AiHandlingPolicySchema = z.object({
  /**
   * Whether source code may leave the company boundary at all. When false,
   * only `private_deployment` and `self_hosted` models are eligible, and
   * repository signals are limited to aggregate metadata — which is why
   * `RepositorySignals` carries counts and nothing else.
   */
  sourceCodeMayLeaveBoundary: z.boolean().default(true),
  /** Data classes AI must never receive, in the company's own words. */
  restrictedDataClasses: z.array(z.string().min(1)).default([]),
  /**
   * Whether every AI-written change needs human review. The engine models
   * review unconditionally today; this exists so a company that has decided
   * otherwise cannot be silently overridden by a future change.
   */
  humanReviewRequired: z.boolean().default(true),
  /** Whether AI-written changes may reach production without a named approver. */
  aiMayDeployToProduction: z.boolean().default(false),
  /** Free-text restrictions that do not fit the fields above. */
  notes: z.array(z.string().min(1)).default([]),
});
export type AiHandlingPolicy = z.infer<typeof AiHandlingPolicySchema>;

/** Where measured usage can be read from, when anyone connects it. */
export const AiTelemetrySourceSchema = z.object({
  kind: z.enum(["provider_export", "manual_entry", "platform_api"]),
  label: z.string().min(1),
  /** Whether anything has actually been ingested from it yet. */
  connected: z.boolean().default(false),
});
export type AiTelemetrySource = z.infer<typeof AiTelemetrySourceSchema>;

export const CompanyAiEnvironmentSchema = z.object({
  /** Bumped by the customer's own edits; surfaces render it beside numbers. */
  updatedAt: z.string().optional(),
  approvedTools: z.array(ApprovedAiToolSchema).default([]),
  approvedModels: z.array(ApprovedAiModelSchema).default([]),
  commercialTerms: AiCommercialTermsSchema.default({}),
  operatingLimits: AiOperatingLimitsSchema.default({}),
  handling: AiHandlingPolicySchema.default({}),
  telemetrySources: z.array(AiTelemetrySourceSchema).default([]),
});
export type CompanyAiEnvironment = z.infer<typeof CompanyAiEnvironmentSchema>;

/**
 * The ONLY AI question a project answers. Three states, in the customer's
 * language, with no engine vocabulary in any of them.
 */
export const ProjectAiPostureSchema = z.enum([
  /** Use whatever the company has approved. */
  "use_approved_tools",
  /** Approved tools, minus something this project cannot use. */
  "restricted_for_this_project",
  /** No AI on this project. */
  "no_ai",
]);
export type ProjectAiPosture = z.infer<typeof ProjectAiPostureSchema>;

/**
 * A project-level narrowing of the company environment. Every field is a
 * RESTRICTION: a project may take away from what the company approved and can
 * never add to it, so a project setting can never widen a company policy by
 * accident.
 */
/**
 * Aggregate repository metadata. Mirrors `RepositorySignals` in @cba/core,
 * which is the authoritative definition and carries the reasoning; this is the
 * wire shape, so a workspace can store and import it.
 *
 * Every field is a COUNT. There is deliberately no field for a path, an
 * identifier, a dependency name or a line of source — the type is the policy
 * enforcement, not a code review.
 */
export const RepositorySignalsSchema = z.object({
  provenance: z.enum(["connected_repository", "customer_declared", "fixture", "unavailable"]),
  /** ISO date the signals were captured. Rendered beside any number they produce. */
  capturedAt: z.string().optional(),
  /** Source files, excluding generated and vendored content. */
  sourceFileCount: z.number().int().nonnegative().nullable().optional(),
  /** Total source lines, same exclusions. */
  totalLinesOfCode: z.number().int().nonnegative().nullable().optional(),
  linesOfCodeByLanguage: z.record(z.number().nonnegative()).nullable().optional(),
  packageCount: z.number().int().nonnegative().nullable().optional(),
  deployableServiceCount: z.number().int().nonnegative().nullable().optional(),
  monorepo: z.boolean().nullable().optional(),
  dependencyCount: z.number().int().nonnegative().nullable().optional(),
  testFileCount: z.number().int().nonnegative().nullable().optional(),
  /** Statement coverage as a 0-1 fraction, when a report was available. */
  testCoverage: z.number().min(0).max(1).nullable().optional(),
  dependencyDepth: z.number().int().nonnegative().nullable().optional(),
  buildSystems: z.array(z.string()).nullable().optional(),
  changedLinesLast90Days: z.number().int().nonnegative().nullable().optional(),
  changeSurfaceFileCount: z.number().int().nonnegative().nullable().optional(),
  /** Anything the extractor could not determine, in plain words. */
  notes: z.array(z.string()).optional(),
});
export type RepositorySignalsInput = z.infer<typeof RepositorySignalsSchema>;

export const ProjectAiRestrictionSchema = z.object({
  posture: ProjectAiPostureSchema,
  /** Approved model ids this project may use. Absent = all approved ones. */
  allowedModelIds: z.array(z.string().min(1)).optional(),
  /** Lower than the company limit only. */
  maxConcurrentAgents: z.number().int().positive().optional(),
  /** Lower than the company limit only. */
  spendLimitUsd: z.number().finite().nonnegative().optional(),
  /** May tighten source-code handling; never loosen it. */
  sourceCodeMayLeaveBoundary: z.literal(false).optional(),
  /** Why, in the customer's words. Rendered wherever the restriction bites. */
  reason: z.string().max(500).optional(),
});
export type ProjectAiRestriction = z.infer<typeof ProjectAiRestrictionSchema>;
