import { z } from "zod";

import {
  FactMetaSchema,
  RiskToleranceSchema,
  SensitivityLevelSchema,
  TripletSchema,
} from "./common";
import { CompanyAiEnvironmentSchema, RepositorySignalsSchema } from "./ai-environment";
import { AiCostProfileSchema } from "./plan";
import { ResourceProfileSchema } from "./resources";

/**
 * Company context comes in two representations:
 *
 * 1. IMPORT shape (this file, *Input schemas): plain values a pilot company
 *    can author by hand as JSON, validated at the API boundary with
 *    structured errors. See fixtures/context-import-template.json.
 * 2. STORED shape (CompanyContextSchema): the same sections plus a factMeta
 *    map carrying provenance/status/confidence/evidence per dotted path, a
 *    completeness score, and explicit missing/contradictory fact lists.
 *
 * buildCompanyContext() converts 1 → 2 deterministically, marking every
 * provided value company_provided and every absent weighted fact missing.
 */

export const ImpactLevelSchema = z.enum(["low", "medium", "high"]);
export const WorkPrioritySchema = z.enum(["critical", "high", "medium", "low"]);

// Per-field caps bound both request size and the size of any single prompt an
// item can produce (defense in depth against DoS and oversized prompt-injection
// payloads). Generous relative to real Jira issues.
export const MAX_WORK_ITEM_TITLE_CHARS = 2_000;
export const MAX_WORK_ITEM_DESCRIPTION_CHARS = 50_000;

export const WorkItemInputSchema = z.object({
  /** Stable key, e.g. a Jira issue key. Generated when absent. */
  externalKey: z.string().optional(),
  title: z.string().min(1).max(MAX_WORK_ITEM_TITLE_CHARS),
  description: z.string().max(MAX_WORK_ITEM_DESCRIPTION_CHARS).default(""),
  acceptanceCriteria: z.array(z.string()).default([]),
  labels: z.array(z.string()).default([]),
  /** externalKeys (or titles) of items this one depends on. */
  dependencies: z.array(z.string()).default([]),
  blockers: z.array(z.string()).default([]),
  sprint: z.string().optional(),
  storyPoints: z.number().min(0).optional(),
  estimatedHours: TripletSchema.optional(),
  status: z.string().optional(),
  priority: WorkPrioritySchema.optional(),
  businessImpact: ImpactLevelSchema.optional(),
  customerImpact: ImpactLevelSchema.optional(),
  securitySensitivity: SensitivityLevelSchema.default("none"),
  /** Consequence scope if this change breaks production. */
  blastRadius: ImpactLevelSchema.optional(),
  initiative: z.string().optional(),
  epic: z.string().optional(),
  source: z.string().default("manual"),
});
export type WorkItemInput = z.infer<typeof WorkItemInputSchema>;

export const AiUsagePolicySchema = z.object({
  allowedUseCases: z.array(z.string()).default([]),
  forbiddenDataClasses: z.array(z.string()).default([]),
  /**
   * Data minimization: labor rates, salaries, and budgets are excluded from
   * LLM prompts unless an organization admin explicitly opts in.
   */
  allowRatesInPrompts: z.boolean().default(false),
});

export const OrgContextInputSchema = z.object({
  goals: z.array(z.string()).default([]),
  strategy: z.string().optional(),
  /** Ranked, most important first. */
  priorities: z.array(z.string()).default([]),
  okrs: z.array(z.object({ objective: z.string(), keyResults: z.array(z.string()).default([]) })).default([]),
  budgets: z.array(z.object({ label: z.string(), amountUsd: z.number().min(0) })).default([]),
  deadlines: z.array(z.object({ label: z.string(), date: z.string() })).default([]),
  riskTolerance: RiskToleranceSchema.optional(),
  securityPolicies: z.array(z.string()).default([]),
  privacyPolicies: z.array(z.string()).default([]),
  complianceRequirements: z.array(z.string()).default([]),
  aiUsagePolicy: AiUsagePolicySchema.optional(),
  /**
   * Company AI-cost economics (added in 1.9.0): contract token rates,
   * discounts, internal inference, subscriptions. Feeds Layer 2 of the
   * AI usage estimate; absent fields fall back to the pricing snapshot.
   */
  aiCostProfile: AiCostProfileSchema.optional(),
  /**
   * Aggregate metadata about the codebase this company's work lands in
   * (added in 1.11.0). Sizes the codebase context an agent re-reads each
   * loop — the largest single term in the AI forecast, and a flat benchmark
   * whenever this is absent.
   *
   * Counts only. There is no field here for a path, an identifier, a
   * dependency name or a line of source, so a company whose policy forbids
   * code leaving its network can fill this in without breaking it —
   * `@cba/integrations` extracts these numbers locally by walking a
   * checkout, and nothing but the numbers travels.
   *
   * Absent means no repository is known, which is the honest state of a
   * workspace that has not connected one. The forecast then keeps its
   * labeled benchmark and says so rather than assuming a size.
   */
  repositorySignals: RepositorySignalsSchema.optional(),
  /**
   * Approved AI tools, models, providers, commercial terms, operating limits
   * and handling policy (added in 1.12.0). The concurrency limit here is the
   * one the engine schedules and prices at.
   */
  aiEnvironment: CompanyAiEnvironmentSchema.optional(),
  techStack: z.array(z.string()).default([]),
  domainNotes: z.array(z.string()).default([]),
});
export type OrgContextInput = z.infer<typeof OrgContextInputSchema>;

export const InternProgramInputSchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  hoursPerWeek: z.number().min(0).default(40),
  plannedCount: z.number().int().min(0).optional(),
});

export const TeamContextInputSchema = z.object({
  resourceProfiles: z.array(ResourceProfileSchema).default([]),
  hiringConstraints: z.array(z.string()).default([]),
  internProgram: InternProgramInputSchema.optional(),
  /** Aggregate mentor hours/week if not broken out per profile. */
  mentorCapacityHoursPerWeek: z.number().min(0).optional(),
  /** Aggregate review hours/week if not broken out per profile. */
  reviewCapacityHoursPerWeek: z.number().min(0).optional(),
});
export type TeamContextInput = z.infer<typeof TeamContextInputSchema>;

export const WorkContextInputSchema = z.object({
  initiatives: z.array(z.object({ name: z.string(), description: z.string().default("") })).default([]),
  items: z.array(WorkItemInputSchema).max(5_000).default([]),
});
export type WorkContextInput = z.infer<typeof WorkContextInputSchema>;

export const HistoryContextInputSchema = z.object({
  /** Story points (or items) completed per week, if tracked. */
  velocityPerWeek: z.number().min(0).optional(),
  /** Hours from start to done by work category. */
  cycleTimeHoursByCategory: z.record(TripletSchema).default({}),
  /** Fraction of completed work that needed rework (0-1). */
  reworkRate: z.number().min(0).max(1).optional(),
  previousOutcomes: z.array(z.string()).default([]),
});
export type HistoryContextInput = z.infer<typeof HistoryContextInputSchema>;

/**
 * The pilot-facing JSON import template. Authored by hand or exported from
 * another system, validated at the API boundary; validation failures return
 * a structured VALIDATION_ERROR with Zod issues.
 */
export const ContextImportSchema = z.object({
  schemaVersion: z.string(),
  org: OrgContextInputSchema.default({}),
  team: TeamContextInputSchema.default({}),
  work: WorkContextInputSchema.default({}),
  history: HistoryContextInputSchema.default({}),
});
export type ContextImport = z.infer<typeof ContextImportSchema>;

/** Stored, provenance-tagged company context. */
export const CompanyContextSchema = z.object({
  schemaVersion: z.string(),
  org: OrgContextInputSchema,
  team: TeamContextInputSchema,
  work: WorkContextInputSchema,
  history: HistoryContextInputSchema,
  /** Dotted path → provenance metadata, e.g. "org.riskTolerance". */
  factMeta: z.record(FactMetaSchema),
  /** 0-1; weighted coverage of the facts the planning engine relies on. */
  completenessScore: z.number().min(0).max(1),
  /** Weighted fact paths that are absent. Missing is never treated as fact. */
  missingFacts: z.array(z.string()),
  /** Fact paths with conflicting values (both values kept in factMeta). */
  contradictoryFacts: z.array(z.string()),
  updatedAt: z.string(),
});
export type CompanyContext = z.infer<typeof CompanyContextSchema>;

/**
 * v1 completeness weights. Documented here because plan confidence depends
 * on them: a missing fact subtracts its weight from completenessScore and
 * appears in missingFacts (and later as a clarification question).
 */
export const COMPLETENESS_WEIGHTS: Record<string, number> = {
  "org.goals": 0.1,
  "org.priorities": 0.1,
  "org.riskTolerance": 0.05,
  "org.budgets": 0.05,
  "org.deadlines": 0.05,
  "org.aiUsagePolicy": 0.05,
  "org.techStack": 0.05,
  "team.resourceProfiles": 0.2,
  "team.mentorCapacity": 0.05,
  "team.reviewCapacity": 0.05,
  "work.items": 0.15,
  "history.velocityPerWeek": 0.05,
  "history.cycleTimeHoursByCategory": 0.05,
};

function isProvided(context: ContextImport, path: string): boolean {
  switch (path) {
    case "org.goals": return context.org.goals.length > 0;
    case "org.priorities": return context.org.priorities.length > 0;
    case "org.riskTolerance": return context.org.riskTolerance !== undefined;
    case "org.budgets": return context.org.budgets.length > 0;
    case "org.deadlines": return context.org.deadlines.length > 0;
    case "org.aiUsagePolicy": return context.org.aiUsagePolicy !== undefined;
    case "org.techStack": return context.org.techStack.length > 0;
    case "team.resourceProfiles": return context.team.resourceProfiles.length > 0;
    case "team.mentorCapacity":
      return context.team.mentorCapacityHoursPerWeek !== undefined
        || context.team.resourceProfiles.some((p) => (p.mentorHoursPerWeek ?? 0) > 0);
    case "team.reviewCapacity":
      return context.team.reviewCapacityHoursPerWeek !== undefined
        || context.team.resourceProfiles.some((p) => (p.reviewHoursPerWeek ?? 0) > 0);
    case "work.items": return context.work.items.length > 0;
    case "history.velocityPerWeek": return context.history.velocityPerWeek !== undefined;
    case "history.cycleTimeHoursByCategory":
      return Object.keys(context.history.cycleTimeHoursByCategory).length > 0;
    default: return false;
  }
}

/**
 * Deterministically convert a validated import into stored, provenance-tagged
 * context. Every provided weighted fact is marked company_provided with
 * confidence 1; every absent weighted fact is recorded as missing and lowers
 * the completeness score by its weight.
 */
export function buildCompanyContext(input: ContextImport, now: string): CompanyContext {
  const factMeta: Record<string, z.infer<typeof FactMetaSchema>> = {};
  const missingFacts: string[] = [];
  let completenessScore = 0;

  for (const [path, weight] of Object.entries(COMPLETENESS_WEIGHTS)) {
    if (isProvided(input, path)) {
      completenessScore += weight;
      factMeta[path] = { provenance: "company_provided", status: "present", confidence: 1, asOf: now };
    } else {
      missingFacts.push(path);
      factMeta[path] = { provenance: "company_provided", status: "missing", confidence: 0, asOf: now };
    }
  }

  return {
    schemaVersion: input.schemaVersion,
    org: input.org,
    team: input.team,
    work: input.work,
    history: input.history,
    factMeta,
    completenessScore: Math.round(completenessScore * 1000) / 1000,
    missingFacts,
    contradictoryFacts: [],
    updatedAt: now,
  };
}
