/**
 * Planning-copilot service: goal + backlog/context in, scenario set out.
 *
 * Pipeline: RBAC → context load → safety checks → (backlogText only) LLM
 * normalization + task profiling through the metered client → deterministic
 * work-packet construction → scenario generation → sensitivity → persist
 * (PlanningAnalysis + AnalysisRun + Recommendation, reusing the existing
 * review/approval/export machinery) → audit.
 *
 * Deterministic recomputation (recomputePlanningAnalysis) re-runs the
 * engines from stored normalized inputs with overrides applied and NEVER
 * calls the LLM.
 */
import {
  buildCompanyContext,
  ContextImportSchema,
  ResourceProfileSchema,
  type AnalysisResponse,
  type CompanyContext,
  type ContextImport,
  type CreateAnalysisRequest,
  type RecomputeOverrides,
  type ResourceProfile,
  type WorkItemInput,
  type WorkItemSource,
  WorkItemInputSchema,
} from "@cba/contracts";
import { createHash } from "node:crypto";

import {
  applyMultiplier,
  DEFAULT_PLAN_COST_CONFIG,
  detectMisuse,
  detectProhibitedData,
  generateScenarios,
  PLAN_ENGINE_VERSION,
  runPlanSensitivity,
  T,
  type PlanCostConfig,
  type PolicyContext,
  type ScenarioInputs,
  type WorkPacket,
  computeCapacityReport,
  type AbsorptionCeiling,
} from "@cba/core";
import { prisma } from "@cba/db";
import {
  runBacklogNormalizer,
  runTaskProfiler,
  type LlmClient,
} from "@cba/ai";
import { loadPricingTable, type PricingResult } from "@cba/pricing";

import { costAssumptionProvenance } from "./assumption-presentation";
import { writeAuditLog } from "./audit";
import { IntegrationNotConnectedError } from "./jira";
import { assertCan, type SessionUser } from "./rbac";
import { matchPricingModel, meteredComplete } from "./usage";
import { toPublicScenarioSet } from "./planning-map";

import { STORY_POINT_HOURS, toWorkPacket, type WorkItemWithProfile } from "./packets";
import { loadCalibrationForPlanning } from "./calibration";
import { deriveEvidence, deriveEvidenceFromStored, friendlyFactName } from "./evidence";

export interface PlanningOptions {
  /** Injected LLM client (tests use a scripted mock). */
  llmClient?: LlmClient;
  /** Injected pricing (tests); defaults to the repo snapshot. */
  pricing?: PricingResult;
  now?: Date;
}

interface NormalizedInputs {
  packets: WorkPacket[];
  profiles: ResourceProfile[];
  policy: PolicyContext;
  goal: string;
  constraints: { budgetUsd: number | null; deadlineWeeks: number | null };
  /**
   * Effective cost config, ALWAYS pinned at creation (defaults spread plus
   * any calibrated overrides) so recompute replays the constants the
   * analysis was priced with instead of whatever the current build ships.
   * Absent only on legacy rows, which recompute with the live defaults and
   * an explicit warning.
   */
  costConfig?: PlanCostConfig;
  /** PLAN_ENGINE_VERSION the engines ran under. Absent on legacy rows. */
  engineVersion?: string;
  /**
   * Company-parameter effort correction applied to the packet triplets at
   * creation (null = none). Stored numerically so calibration can recover
   * the raw baseline — prose labels are for humans, not parsers.
   */
  calibrationApplied?: {
    effortCorrectionFactor: number;
    parameterId: string;
    parameterVersion: number;
    sampleCount: number;
  } | null;
  /** Calibration provenance labels, replayed verbatim on recompute. */
  calibrationAssumptions?: AnalysisResponse["assumptions"];
  /**
   * AI token pricing resolved when the analysis was created, pinned so a
   * recompute replays the original prices instead of silently repricing
   * from whatever snapshot is current. Absent only on legacy rows.
   */
  aiPricing?: { inputPer1M: number; outputPer1M: number } | null;
  /** Effective date of the pricing snapshot those prices came from. */
  pricingFetchedAt?: string | null;
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export async function createPlanningAnalysis(
  user: SessionUser,
  request: CreateAnalysisRequest,
  options: PlanningOptions = {},
): Promise<AnalysisResponse> {
  assertCan(user, "runAnalysis");
  const now = options.now ?? new Date();

  // --- Safety on raw input text (deterministic, final say) ---
  const inputText = [request.goal, request.backlogText ?? ""].join("\n");
  const prohibited = detectProhibitedData(inputText);
  let prohibitedDetected = prohibited.detected;
  const misuse = detectMisuse(inputText);
  if (misuse.automatedHiringAttempt) {
    await writeAuditLog({
      companyId: user.companyId,
      actorId: user.id,
      eventType: "misuse.automated_hiring_attempt",
      payload: { source: "planning_analysis" },
    });
  }

  // --- Context ---
  const context = await loadStoredContext(user.companyId, now);
  const profiles = await loadResourceProfiles(user.companyId, context);

  const clarifications: Array<{ question: string; relatedPath?: string; reason: string }> = [];
  for (const path of context.missingFacts) {
    clarifications.push({
      // Human words first; the dotted fact path stays for auditability
      // (eval finding: raw "work.items"-style paths read as jargon).
      question: `Add ${friendlyFactName(path)} to company context (${path}).`,
      relatedPath: path,
      reason: "Missing context lowers plan confidence; it is never treated as fact.",
    });
  }

  // --- Work items: structured (deterministic) or pasted backlog (LLM) ---
  const llmMeta: Record<string, unknown> = {};
  let includedDataCategories: string[] = [];
  let items: Array<WorkItemInput & { externalKey: string }>;
  const warnings: string[] = [];

  if (request.workItemSource) {
    // Canonical tracker path: load stored normalized items server-side.
    // Normalization never touches the LLM (items are already structured);
    // task PROFILING runs exactly like the pasted path whenever a model is
    // configured, so equivalent work gets equivalent profiles regardless
    // of how it entered (measured eval finding: heuristic-vs-LLM profiles
    // silently flipped recommendations between ingestion paths). Keyless
    // deployments keep the deterministic heuristics, labeled provenance
    // "default".
    const sourced = await loadSourcedWorkItems(user.companyId, request.workItemSource);
    items = sourced.items;
    const sourcedScan = detectProhibitedData(
      items.map((item) => `${item.title}\n${item.description}`).join("\n"),
    );
    prohibitedDetected = prohibitedDetected || sourcedScan.detected;
    if (sourcedScan.detected) {
      warnings.push(
        "Imported work items contain prohibited or protected-characteristic language; affected plans require review.",
      );
    }
    llmMeta.workItemSource = {
      provider: request.workItemSource.provider,
      itemCount: items.length,
      externalKeys: request.workItemSource.externalKeys ?? null,
      // Per-item source fingerprint: lets a later reader prove which synced
      // content this forecast consumed and DETECT post-cutoff drift (the
      // ExternalWorkItem row itself is overwritten in place on re-sync).
      // Title restores human meaning months later; hash enables the diff.
      items: sourced.fingerprints,
    };
    if (options.llmClient) {
      // Data-minimization record: what the prompts actually carry is work-item
      // text (title, description, acceptance criteria, labels) — company
      // context never leaves the deterministic engine on this path.
      includedDataCategories = ["work_item_text"];
      await profileItems(items, user.companyId, options.llmClient, warnings, clarifications);
      llmMeta.taskProfiler = { itemCount: items.length, source: request.workItemSource.provider };
    } else {
      warnings.push(
        "Task profiles use deterministic heuristics (no AI model configured): AI suitability and review intensity come from labels and defaults, not per-item analysis.",
      );
    }
  } else if (request.workItems && request.workItems.length > 0) {
    items = request.workItems.map((item, index) => ({
      ...item,
      externalKey: item.externalKey ?? `ITEM-${index + 1}`,
    }));
  } else {
    const client = options.llmClient;
    if (!client) {
      throw new Error("backlogText normalization requires an LLM client; provide structured workItems instead.");
    }
    // Data-minimization record: the normalizer prompt carries the pasted
    // backlog text and the profiler carries per-item text; company context is
    // not sent to the model. (This list previously mirrored redactForLlm's
    // category list even though that payload was never included in a prompt —
    // an over-declaring compliance record.)
    includedDataCategories = ["backlog_text", "work_item_text"];

    const normalization = await meteredLlm(user.companyId, "BacklogNormalizerAgent", client, (c) =>
      runBacklogNormalizer(c, request.backlogText ?? ""),
    );
    items = normalization.result.items as Array<WorkItemInput & { externalKey: string }>;
    warnings.push(...normalization.meta.warnings);
    for (const question of normalization.result.clarifications) {
      clarifications.push({ question, reason: "The backlog normalizer found this unresolved." });
    }
    llmMeta.backlogNormalizer = {
      promptVersion: normalization.meta.prompt_version,
      inputHash: normalization.meta.input_hash,
      confidence: normalization.meta.confidence,
    };

    // Profile each normalized item (metered + cached per input hash).
    await profileItems(items, user.companyId, client, warnings, clarifications);
  }

  // --- Deterministic packet construction ---
  const rawPackets = items.map((item) => toWorkPacket(item, clarifications));

  // --- Calibration: observed stats always; corrections applied ONLY from
  // an approved, versioned company parameter (never straight from the
  // rolling window — a median of a handful of ratios is evidence, not a
  // mandate).
  const planningCalibration = await loadCalibrationForPlanning(user.companyId, context);
  const { calibration } = planningCalibration;
  const appliedFactor = planningCalibration.appliedFactor;
  const packets =
    appliedFactor !== null && appliedFactor !== 1
      ? rawPackets.map((p) => ({
          ...p,
          effortHours: T.scale(p.effortHours, appliedFactor),
        }))
      : rawPackets;
  // The effective cost config is ALWAYS pinned so recompute replays these
  // constants (previously pinned only when a rework rate existed, which
  // let a core-constant change silently move recomputed totals).
  const costConfig: PlanCostConfig = {
    ...DEFAULT_PLAN_COST_CONFIG,
    ...(calibration.reworkProbabilityDefault !== null
      ? { defaultReworkProbability: calibration.reworkProbabilityDefault }
      : {}),
  };
  const calibrationLabels = planningCalibration.labels;
  // Input-provenance disclosure: story points become hours through a
  // configured conversion, and the rate must be visible wherever the
  // resulting estimates are.
  const storyPointCount = packets.filter((p) => p.effortProvenance === "story_points").length;
  if (storyPointCount > 0) {
    calibrationLabels.push({
      text: `Effort for ${storyPointCount} work item${storyPointCount === 1 ? "" : "s"} converted from story points at ${STORY_POINT_HOURS} hours per point (with a ±50% range) — a configured assumption, not calibrated to your team's velocity.`,
      provenance: "configured_assumption",
    });
  }

  // --- Scenario inputs ---
  const pricing = options.pricing ?? loadPricingTable();
  const scenarioInputs = buildScenarioInputs({
    packets,
    costConfig,
    profiles,
    context,
    pricing,
    constraints: {
      budgetUsd: request.constraints.budgetUsd,
      deadlineWeeks: request.constraints.deadlineWeeks,
      riskTolerance: request.constraints.riskTolerance,
    },
    prohibitedDataDetected: prohibitedDetected,
  });
  if (!pricing.available) {
    // Do not surface pricing.reason here: it can contain an absolute server
    // filesystem path (e.g. ENOENT on the snapshot), which is internal detail
    // that should not leak into a tenant-visible, persisted warning. The full
    // reason is still available in server logs for operators.
    warnings.push("Model pricing is unavailable; AI costs use fallback blended rates.");
  } else if (pricing.isStale) {
    warnings.push(`Model pricing snapshot is stale (fetched ${pricing.fetchedAt}); review AI cost assumptions.`);
  }
  // Surface the absorption ceiling on the analysis itself when it binds:
  // the single most decision-relevant capacity fact for AI-heavy plans.
  // When review capacity was never configured, the honest statement is
  // "not configured", not "supports 0%" — plans proceed provisionally and
  // the question is asked instead.
  const ceiling = scenarioInputs.absorptionCeiling;
  if (scenarioInputs.policy.reviewCapacityDeclared === false) {
    warnings.push(
      "Review capacity is not configured, so the absorption ceiling cannot be computed. Plans assume reviews consume general engineering time; add weekly review capacity to check how much AI output your team can absorb.",
    );
    if (!clarifications.some((c) => c.relatedPath === "team.reviewCapacity")) {
      clarifications.push({
        question: "Confirm weekly review capacity (hours per week available for reviewing finished work).",
        relatedPath: "team.reviewCapacity",
        reason: "No review capacity is declared; the reviewer-capacity check and absorption ceiling are disabled until it is.",
      });
    }
  } else if (ceiling.maxAiThroughputMultiplier !== null && ceiling.maxAiThroughputMultiplier < 1) {
    warnings.push(...ceiling.notes);
  }

  if (scenarioInputs.aiPricingWarning) warnings.push(scenarioInputs.aiPricingWarning);

  const normalizedInputs: NormalizedInputs = {
    packets,
    profiles,
    policy: scenarioInputs.policy,
    goal: request.goal,
    constraints: { budgetUsd: request.constraints.budgetUsd, deadlineWeeks: request.constraints.deadlineWeeks },
    costConfig,
    engineVersion: PLAN_ENGINE_VERSION,
    calibrationApplied: planningCalibration.appliedParameter
      ? {
          effortCorrectionFactor: planningCalibration.appliedParameter.value,
          parameterId: planningCalibration.appliedParameter.id,
          parameterVersion: planningCalibration.appliedParameter.version,
          sampleCount: planningCalibration.appliedParameter.sampleCount,
        }
      : null,
    calibrationAssumptions: calibrationLabels,
    aiPricing: scenarioInputs.aiPricing,
    pricingFetchedAt: pricing.available ? pricing.fetchedAt : null,
  };

  return runEnginesAndPersist({
    user,
    context,
    scenarioInputs,
    normalizedInputs,
    clarifications,
    warnings,
    includedDataCategories,
    llmMeta,
    pricingFetchedAt: pricing.available ? pricing.fetchedAt : null,
    parentId: null,
    overrides: null,
    now,
  });
}


// ---------------------------------------------------------------------------
// Deterministic recompute — never calls the LLM
// ---------------------------------------------------------------------------

export async function recomputePlanningAnalysis(
  user: SessionUser,
  planningAnalysisId: string,
  overrides: RecomputeOverrides,
  options: PlanningOptions = {},
): Promise<AnalysisResponse> {
  assertCan(user, "runAnalysis");
  const now = options.now ?? new Date();

  const existing = await prisma.planningAnalysis.findFirst({
    where: { id: planningAnalysisId, companyId: user.companyId },
  });
  if (!existing) throw new Error("NotFound: planning analysis");

  const stored = existing.normalizedInputsJson as unknown as NormalizedInputs;
  const context = existing.contextSnapshotJson as unknown as CompanyContext;

  // Replays use the pricing pinned at analysis time — a recompute must never
  // silently reprice AI costs because the snapshot moved. Only legacy rows
  // (created before pinning) fall back to the current snapshot, and say so.
  const warnings: string[] = [];
  let aiPricing = stored.aiPricing ?? null;
  let pricingFetchedAt = stored.pricingFetchedAt ?? null;
  if (stored.aiPricing === undefined) {
    const pricing = options.pricing ?? loadPricingTable();
    const resolved = aiPricingFrom(pricing, stored.profiles);
    aiPricing = resolved.pricing;
    pricingFetchedAt = pricing.available ? pricing.fetchedAt : null;
    warnings.push(
      "This analysis predates pricing pinning: AI token prices were re-resolved from the current snapshot, so AI costs may differ from the original run.",
    );
    if (resolved.warning) warnings.push(resolved.warning);
  }

  // Same pinning rule for engine constants: replay the stored cost config.
  // Legacy rows (created before config pinning) fall back to the current
  // build's defaults — and say so, because a constant change between then
  // and now can move their recomputed totals.
  let costConfig = stored.costConfig;
  if (costConfig === undefined) {
    costConfig = { ...DEFAULT_PLAN_COST_CONFIG };
    warnings.push(
      "This analysis predates cost-config pinning: engine cost constants were re-resolved from the current build, so recomputed totals may differ from the original run.",
    );
  }

  let scenarioInputs: ScenarioInputs = {
    packets: stored.packets,
    profiles: stored.profiles,
    aiPricing,
    policy: { ...stored.policy },
    costConfig,
  };
  scenarioInputs = applyOverrides(scenarioInputs, overrides);

  return runEnginesAndPersist({
    user,
    context,
    scenarioInputs,
    normalizedInputs: {
      ...stored,
      packets: scenarioInputs.packets,
      profiles: scenarioInputs.profiles,
      policy: scenarioInputs.policy,
      aiPricing: scenarioInputs.aiPricing,
      pricingFetchedAt,
      // Pin what this recompute actually ran with: legacy rows get the
      // resolved config stored (mirroring the pricing-pinning pattern) and
      // the child row records the engine version that produced it.
      costConfig: scenarioInputs.costConfig,
      engineVersion: PLAN_ENGINE_VERSION,
    },
    clarifications: existing.clarificationsJson as AnalysisResponse["clarifications"],
    warnings,
    includedDataCategories: existing.includedDataCategoriesJson as string[],
    llmMeta: { ...(existing.llmMetaJson as Record<string, unknown>), recomputedFrom: existing.id },
    pricingFetchedAt,
    parentId: existing.id,
    overrides,
    now,
  });
}

export function applyOverrides(inputs: ScenarioInputs, overrides: RecomputeOverrides): ScenarioInputs {
  let result = inputs;
  const multiplierMap = [
    ["laborRateMultiplier", "labor_rates"],
    ["effortMultiplier", "effort_estimates"],
    ["aiSuitabilityMultiplier", "ai_suitability"],
    ["aiPriceMultiplier", "ai_model_price"],
    ["reviewerCapacityMultiplier", "reviewer_capacity"],
    ["mentorCapacityMultiplier", "mentor_capacity"],
    ["uncertaintyMultiplier", "uncertainty_spread"],
  ] as const;
  for (const [key, variable] of multiplierMap) {
    const value = overrides[key];
    if (value !== undefined && value !== 1) {
      result = applyMultiplier(result, variable, value);
    }
  }
  if (overrides.scopePct !== undefined) {
    result = { ...result, packets: result.packets.map((p) => ({ ...p })) };
    // Scope is a candidate-generation parameter; the engine already emits
    // scope variants. A direct override scales effort deterministically.
    result = applyMultiplier(result, "scope_pct", overrides.scopePct);
  }
  const policy = { ...result.policy };
  if (overrides.budgetUsd !== undefined) policy.budgetUsd = overrides.budgetUsd;
  if (overrides.deadlineWeeks !== undefined) policy.deadlineWeeks = overrides.deadlineWeeks;
  if (overrides.riskTolerance !== undefined) policy.riskTolerance = overrides.riskTolerance;
  result = { ...result, policy };
  if (overrides.aiToolingAvailable === false) {
    result = { ...result, profiles: result.profiles.filter((p) => p.type !== "ai_agent"), aiPricing: null };
  }
  return result;
}

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------

/**
 * Includes the latest review decision (with its human reviewer) so read
 * surfaces can attribute the decision without a second query. Read-side
 * only; nothing here feeds a computation.
 */
const ANALYSIS_READ_INCLUDE = {
  analysisRun: {
    include: {
      recommendation: {
        include: {
          reviewDecisions: {
            orderBy: { createdAt: "desc" as const },
            take: 1,
            include: { reviewer: { select: { name: true, email: true } } },
          },
        },
      },
    },
  },
};

export async function getPlanningAnalysis(user: SessionUser, id: string): Promise<AnalysisResponse | null> {
  assertCan(user, "viewRecommendations");
  const row = await prisma.planningAnalysis.findFirst({
    where: { id, companyId: user.companyId },
    include: ANALYSIS_READ_INCLUDE,
  });
  if (!row) return null;
  return rowToResponse(row);
}

export async function listPlanningAnalyses(user: SessionUser): Promise<AnalysisResponse[]> {
  assertCan(user, "viewRecommendations");
  const rows = await prisma.planningAnalysis.findMany({
    where: { companyId: user.companyId },
    include: ANALYSIS_READ_INCLUDE,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return rows.map(rowToResponse);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Per-item AI task profiling, shared by BOTH work-item entry paths (pasted
 * backlog and tracker-synced items) so equivalent work gets equivalent
 * profiles. LLM proposals only: security sensitivity can only be raised,
 * gaps become clarification questions, dependency hints never mutate the
 * DAG, and every decision-critical number is recomputed deterministically
 * downstream.
 */
async function profileItems(
  items: Array<WorkItemInput & { externalKey: string }>,
  companyId: string,
  client: LlmClient,
  warnings: string[],
  clarifications: Array<{ question: string; relatedPath?: string; reason: string }>,
): Promise<void> {
  for (const item of items) {
    const profile = await meteredLlm(companyId, "TaskProfilerAgent", client, (c) =>
      runTaskProfiler(c, item),
    );
    item.securitySensitivity = profile.result.securitySensitivity;
    (item as WorkItemWithProfile).profiled = {
      aiSuitability: profile.result.aiSuitability,
      category: profile.result.category,
      complexity: profile.result.complexity,
      reviewIntensity: profile.result.reviewIntensity,
      requiredSkills: profile.result.requiredSkills,
      evidence: profile.result.evidence,
      confidence: profile.meta.confidence,
    };
    warnings.push(...profile.meta.warnings);
    // Profiler-reported gaps become clarification questions, never
    // invented values (missing info lowers confidence downstream).
    for (const gap of profile.result.missingInformation) {
      clarifications.push({
        question: `${gap} ("${item.title}", ${item.externalKey})`,
        relatedPath: `work.items.${item.externalKey}`,
        reason: "The task profiler needed this fact and the item does not state it.",
      });
    }
    // Dependency hints are surfaced for humans; they never mutate the DAG.
    for (const hint of profile.result.dependencyHints) {
      clarifications.push({
        question: `Confirm whether "${item.title}" (${item.externalKey}) depends on "${hint}".`,
        relatedPath: `work.items.${item.externalKey}`,
        reason: "The task profiler saw a possible dependency that is not declared on the item.",
      });
    }
  }
}

async function meteredLlm<Result>(
  companyId: string,
  agentName: string,
  client: LlmClient,
  run: (client: LlmClient) => Promise<Result>,
): Promise<Result> {
  // Wrap the raw client so every agent call goes through metering + cache.
  const metered: LlmClient = {
    config: client.config,
    async complete(req) {
      const { result } = await meteredComplete({ companyId, agentName, client, request: req });
      return result;
    },
  };
  return run(metered);
}

/**
 * Resolves a workItemSource reference to stored normalized items. Throws
 * IntegrationNotConnectedError when the provider is not connected and
 * NotFound when no (or not all requested) synced items exist.
 */
export interface SourcedItemFingerprint {
  externalKey: string;
  title: string;
  contentHash: string;
  syncedAt: string;
  remoteUpdatedAt: string | null;
}

async function loadSourcedWorkItems(
  companyId: string,
  source: WorkItemSource,
): Promise<{
  items: Array<WorkItemInput & { externalKey: string }>;
  fingerprints: SourcedItemFingerprint[];
}> {
  const connection = await prisma.integrationConnection.findUnique({
    where: { companyId_provider: { companyId, provider: source.provider } },
  });
  if (!connection || connection.status !== "connected") {
    throw new IntegrationNotConnectedError();
  }

  const rows = await prisma.externalWorkItem.findMany({
    where: {
      companyId,
      provider: source.provider,
      ...(source.externalKeys ? { externalKey: { in: source.externalKeys } } : {}),
    },
    orderBy: { externalKey: "asc" },
  });

  if (source.externalKeys) {
    const found = new Set(rows.map((row) => row.externalKey));
    const missing = source.externalKeys.filter((key) => !found.has(key));
    if (missing.length > 0) {
      throw new Error(`NotFound: work items not synced: ${missing.join(", ")}`);
    }
  }
  if (rows.length === 0) {
    throw new Error("NotFound: no synced work items for this provider. Run a sync first.");
  }

  const items = rows.map((row) => {
    const item = WorkItemInputSchema.parse(row.normalizedJson);
    return { ...item, externalKey: item.externalKey ?? row.externalKey };
  });
  const fingerprints: SourcedItemFingerprint[] = rows.map((row) => ({
    externalKey: row.externalKey,
    title: row.title,
    contentHash: row.contentHash,
    syncedAt: row.syncedAt.toISOString(),
    remoteUpdatedAt: row.remoteUpdatedAt ? row.remoteUpdatedAt.toISOString() : null,
  }));
  return { items, fingerprints };
}

async function loadStoredContext(companyId: string, now: Date): Promise<CompanyContext> {
  const row = await prisma.companyContext.findUnique({ where: { companyId } });
  if (!row) {
    const empty: ContextImport = ContextImportSchema.parse({ schemaVersion: "1.0.0" });
    return buildCompanyContext(empty, now.toISOString());
  }
  const sections = row.sectionsJson as { org: unknown; team: unknown; work: unknown; history: unknown };
  return {
    schemaVersion: row.schemaVersion,
    org: sections.org as CompanyContext["org"],
    team: sections.team as CompanyContext["team"],
    work: sections.work as CompanyContext["work"],
    history: sections.history as CompanyContext["history"],
    factMeta: row.factMetaJson as CompanyContext["factMeta"],
    completenessScore: row.completenessScore,
    missingFacts: row.missingFactsJson as string[],
    contradictoryFacts: row.contradictoryFactsJson as string[],
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function loadResourceProfiles(companyId: string, context: CompanyContext): Promise<ResourceProfile[]> {
  const rows = await prisma.resourceProfile.findMany({
    where: { companyId },
    orderBy: { label: "asc" },
  });
  if (rows.length > 0) {
    return rows.map((row) =>
      ResourceProfileSchema.parse({
        id: row.id,
        label: row.label,
        type: row.resourceType,
        level: row.roleLevel,
        headcount: row.headcount,
        availabilityPct: row.availabilityPct,
        allocationPct: row.allocationPct,
        maxConcurrency: row.maxConcurrency,
        hourlyCostUsd:
          row.hourlyCostBaseUsd !== null
            ? {
                optimistic: row.hourlyCostLowUsd ?? row.hourlyCostBaseUsd,
                expected: row.hourlyCostBaseUsd,
                pessimistic: row.hourlyCostHighUsd ?? row.hourlyCostBaseUsd,
              }
            : undefined,
        skills: row.skillsJson as string[],
        mentorHoursPerWeek: row.mentorHoursPerWeek ?? undefined,
        reviewHoursPerWeek: row.reviewHoursPerWeek ?? undefined,
        aiModel: (row.aiModelJson as ResourceProfile["aiModel"]) ?? undefined,
      }),
    );
  }
  return context.team.resourceProfiles;
}

export function aiPricingFrom(
  pricing: PricingResult,
  profiles: ResourceProfile[],
): { pricing: { inputPer1M: number; outputPer1M: number } | null; warning: string | null } {
  if (!pricing.available) return { pricing: null, warning: null };
  const aiProfile = profiles.find((p) => p.type === "ai_agent" && p.aiModel);
  if (!aiProfile?.aiModel) return { pricing: null, warning: null };
  const requested = aiProfile.aiModel.id;
  // Exact id, else suffix equality after separator normalization — the same
  // matching the usage meter applies. Never substring containment: pricing
  // tables carry variant ids ("model:batch"), and containment silently
  // priced one model at another's rates depending on snapshot order.
  const model = matchPricingModel(pricing, requested);
  if (!model || model.inputPer1M === null || model.outputPer1M === null) {
    return {
      pricing: null,
      warning: `No usable pricing entry for AI model ${requested} (missing or unpriced); AI costs use fallback blended rates.`,
    };
  }
  return {
    pricing: { inputPer1M: model.inputPer1M, outputPer1M: model.outputPer1M },
    warning: model.id === requested ? null : `AI model ${requested} priced from pricing entry ${model.id}.`,
  };
}

function buildScenarioInputs(args: {
  packets: WorkPacket[];
  profiles: ResourceProfile[];
  context: CompanyContext;
  pricing: PricingResult;
  constraints: { budgetUsd: number | null; deadlineWeeks: number | null; riskTolerance?: "low" | "medium" | "high" };
  prohibitedDataDetected: boolean;
  costConfig?: PlanCostConfig;
}): ScenarioInputs & { absorptionCeiling: AbsorptionCeiling; aiPricingWarning: string | null } {
  const { packets, profiles, context, pricing, constraints } = args;

  const capacity = computeCapacityReport({ profiles, plans: [], packets, horizonWeeks: 12 });

  // "Zero review capacity" and "review capacity never provided" are
  // different facts. Only reject plans against the number when someone
  // actually declared one (per-profile hours or the team aggregate).
  const reviewCapacityDeclared =
    profiles.some((profile) => (profile.reviewHoursPerWeek ?? 0) > 0) ||
    context.team.reviewCapacityHoursPerWeek !== undefined;

  const policy: PolicyContext = {
    riskTolerance: constraints.riskTolerance ?? context.org.riskTolerance ?? "medium",
    allowAiOnSecuritySensitive:
      context.org.aiUsagePolicy?.allowedUseCases.some((useCase) =>
        useCase.toLowerCase().includes("security"),
      ) ?? false,
    budgetUsd: constraints.budgetUsd,
    deadlineWeeks: constraints.deadlineWeeks,
    mentorHoursPerWeekAvailable: capacity.internPlanning.mentorHoursPerWeekAvailable,
    reviewerHoursPerWeekAvailable: capacity.reviewer.availableHoursPerWeek,
    reviewCapacityDeclared,
    maxSupportedInterns: capacity.internPlanning.recommendedInternRange[1],
    prohibitedDataDetected: args.prohibitedDataDetected,
  };

  const resolvedAiPricing = aiPricingFrom(pricing, profiles);
  return {
    packets,
    profiles,
    aiPricing: resolvedAiPricing.pricing,
    policy,
    costConfig: args.costConfig,
    absorptionCeiling: capacity.absorptionCeiling,
    aiPricingWarning: resolvedAiPricing.warning,
  };
}

async function runEnginesAndPersist(args: {
  user: SessionUser;
  context: CompanyContext;
  scenarioInputs: ScenarioInputs;
  normalizedInputs: NormalizedInputs;
  clarifications: AnalysisResponse["clarifications"];
  warnings: string[];
  includedDataCategories: string[];
  llmMeta: Record<string, unknown>;
  /** Effective date of the pricing the analysis was priced with (pinned on recompute). */
  pricingFetchedAt: string | null;
  parentId: string | null;
  overrides: RecomputeOverrides | null;
  now: Date;
}): Promise<AnalysisResponse> {
  const { user, scenarioInputs, now } = args;

  const scenarioSet = generateScenarios(scenarioInputs);
  const sensitivity = runPlanSensitivity(scenarioInputs);
  const publicSet = toPublicScenarioSet(scenarioSet);

  const recommended = scenarioSet.candidates.find((c) => c.plan.id === scenarioSet.recommendedPlanId);
  const requiresHumanReview = recommended?.policy.requiresHumanReview ?? true;
  const status = scenarioSet.candidates.length === 0 ? "failed" : requiresHumanReview ? "review_required" : "complete";

  // Confidence: context completeness (40%) + recommended-plan estimate
  // confidence (60%); no candidates -> low fixed confidence.
  const confidence = recommended
    ? Math.round((0.4 * args.context.completenessScore + 0.6 * recommended.confidence) * 1000) / 1000
    : 0.2;

  const assumptions: AnalysisResponse["assumptions"] = [
    ...(args.normalizedInputs.calibrationAssumptions ?? []),
    // Honest provenance per assumption (audit BL-18 / register BLR-08):
    // configured heuristics (token throughput, ramp factors, fallback
    // rates) are tagged configured_assumption; genuinely derived figures
    // keep "calculated". Metadata only — values are untouched.
    ...(recommended?.cost.assumptions ?? []).map((text) => ({
      text,
      provenance: costAssumptionProvenance(text),
    })),
    ...args.context.missingFacts.map((path) => ({
      text: `No ${friendlyFactName(path)} in company context (${path}); defaults applied.`,
      provenance: "configured_assumption" as const,
    })),
  ];

  const warnings = [...args.warnings, ...(recommended?.warnings ?? []), ...scenarioSet.warnings];

  // One transaction for run + recommendation + analysis + audit row: a crash
  // mid-sequence used to leave a Recommendation with reviewStatus="pending"
  // and no PlanningAnalysis — a ghost review that surfaced in the queue but
  // could never be decided (the only decision endpoint keys on analysis id).
  const planningAnalysis = await prisma.$transaction(async (tx) => {
    const run = await tx.analysisRun.create({
      data: {
        companyId: user.companyId,
        initiatedById: user.id,
        mode: "project_level",
        status: status === "failed" ? "failed" : status === "review_required" ? "review_required" : "complete",
        modelVersions: {
          core: PLAN_ENGINE_VERSION,
          llm: args.llmMeta,
        } as object,
        completedAt: now,
      },
    });

    await tx.recommendation.create({
      data: {
        analysisRunId: run.id,
        recommendedOption: recommended?.plan.templateId ?? null,
        rankedOptionsJson: publicSet.candidates.map((c) => ({
          planId: c.id,
          label: c.label,
          expectedCost: c.cost.total.expected,
          expectedWeeks: c.durationWeeks.expected,
          risk: c.risk,
          tags: c.tags,
        })) as object,
        sensitivityJson: sensitivity as unknown as object,
        assumptionsJson: assumptions as unknown as object,
        warningsJson: warnings as unknown as object,
        confidence,
        requiresHumanReview,
        reviewStatus: requiresHumanReview ? "pending" : "not_required",
        explanation: buildExplanation(publicSet, args.context),
        jsonSummary: {
          recommended_plan: scenarioSet.recommendedPlanId,
          candidates: publicSet.candidates.length,
          rejected: publicSet.rejected.length,
          confidence,
        } as object,
      },
    });

    const created = await tx.planningAnalysis.create({
      data: {
        companyId: user.companyId,
        initiatedById: user.id,
        analysisRunId: run.id,
        parentId: args.parentId,
        goal: args.normalizedInputs.goal,
        status,
        contextSnapshotJson: args.context as unknown as object,
        normalizedInputsJson: args.normalizedInputs as unknown as object,
        overridesJson: (args.overrides ?? undefined) as object | undefined,
        scenarioSetJson: publicSet as unknown as object,
        sensitivityJson: sensitivity as unknown as object,
        clarificationsJson: args.clarifications as unknown as object,
        assumptionsJson: assumptions as unknown as object,
        warningsJson: warnings as unknown as object,
        includedDataCategoriesJson: args.includedDataCategories as unknown as object,
        llmMetaJson: args.llmMeta as object,
        confidence,
        completenessScore: args.context.completenessScore,
        pricingFetchedAt: args.pricingFetchedAt ? new Date(args.pricingFetchedAt) : null,
        engineVersion: PLAN_ENGINE_VERSION,
        // Answerable later without recomputing: does today's engine still
        // reproduce this row's outputs? Hashed over the in-memory engine
        // result; JSONB persists floats at ~15 significant digits, so
        // compare a candidate recompute's hash against this one (like for
        // like), not a hash of the stored JSON.
        outputHash: createHash("sha256")
          .update(JSON.stringify({ scenarioSet: publicSet, sensitivity }))
          .digest("hex"),
      },
    });

    await writeAuditLog(
      {
        companyId: user.companyId,
        actorId: user.id,
        eventType: args.parentId ? "plan.recomputed" : "planning_analysis.created",
        targetId: created.id,
        payload: {
          goal: args.normalizedInputs.goal,
          parentId: args.parentId,
          candidates: publicSet.candidates.length,
          recommended: scenarioSet.recommendedPlanId,
          includedDataCategories: args.includedDataCategories,
        },
      },
      tx,
    );

    return created;
  });

  const evidence = deriveEvidence({
    packets: args.normalizedInputs.packets,
    policy: args.normalizedInputs.policy,
    sensitivity,
    completenessScore: args.context.completenessScore,
    missingFacts: args.context.missingFacts,
    calibrationAssumptions: args.normalizedInputs.calibrationAssumptions ?? [],
    // Same input the read path uses (deriveEvidenceFromStored): omitting it
    // made the POST response deny an applied correction the GET reported.
    calibrationApplied: args.normalizedInputs.calibrationApplied ?? null,
  });

  return {
    id: planningAnalysis.id,
    goal: args.normalizedInputs.goal,
    status,
    scenarioSet: publicSet,
    sensitivity,
    clarifications: args.clarifications,
    assumptions,
    warnings,
    confidence,
    evidence,
    completenessScore: args.context.completenessScore,
    contextSnapshotAt: args.context.updatedAt,
    pricingFetchedAt: args.pricingFetchedAt,
    includedDataCategories: args.includedDataCategories,
    requiresHumanReview,
    reviewStatus: requiresHumanReview ? "pending" : "not_required",
    createdAt: planningAnalysis.createdAt.toISOString(),
    parentId: args.parentId,
    overrides: args.overrides,
    constraints: effectiveConstraints(args.normalizedInputs.policy),
    latestReviewDecision: null,
  };
}

function buildExplanation(set: ReturnType<typeof toPublicScenarioSet>, context: CompanyContext): string {
  if (!set.recommendedPlanId) {
    return "No policy-valid plan exists for this input. See rejected candidates for binding constraints.";
  }
  const recommended = set.candidates.find((c) => c.id === set.recommendedPlanId);
  if (!recommended) return "Recommendation unavailable.";
  const parts = [
    `Recommended: ${recommended.label}.`,
    `Expected cost $${recommended.cost.total.expected} (range $${recommended.cost.total.optimistic}-$${recommended.cost.total.pessimistic}),`,
    `expected duration ${recommended.durationWeeks.expected} weeks (range ${recommended.durationWeeks.optimistic}-${recommended.durationWeeks.pessimistic}).`,
    `Risk ${recommended.risk}, confidence ${recommended.confidence}.`,
  ];
  if (context.missingFacts.length > 0) {
    parts.push(`${context.missingFacts.length} context fact(s) are missing; answers to the clarification questions would tighten these ranges.`);
  }
  parts.push("Decision support only: staffing recommendations require human review.");
  return parts.join(" ");
}

interface AnalysisReadReviewDecision {
  id: string;
  decision: string;
  reasonCode: string;
  reason: string;
  selectedOption: string | null;
  createdAt: Date;
  reviewer: { name: string; email: string };
}

/**
 * The effective constraints an analysis was evaluated against (audit
 * BL-51): the stored policy carries the deadline/budget the engine
 * actually enforced — override-aware on recomputes, because
 * `runEnginesAndPersist` persists the post-override policy. Read-side
 * surfacing of stored inputs only; nothing here feeds a computation.
 */
function effectiveConstraints(
  policy: Partial<PolicyContext> | undefined,
): AnalysisResponse["constraints"] {
  if (!policy) return null;
  return {
    budgetUsd: policy.budgetUsd ?? null,
    deadlineWeeks: policy.deadlineWeeks ?? null,
    riskTolerance: policy.riskTolerance,
  };
}

function rowToResponse(row: {
  id: string;
  goal: string;
  status: string;
  parentId: string | null;
  overridesJson: unknown;
  normalizedInputsJson: unknown;
  scenarioSetJson: unknown;
  sensitivityJson: unknown;
  clarificationsJson: unknown;
  assumptionsJson: unknown;
  warningsJson: unknown;
  confidence: number;
  completenessScore: number;
  contextSnapshotJson: unknown;
  pricingFetchedAt: Date | null;
  includedDataCategoriesJson: unknown;
  createdAt: Date;
  analysisRun: {
    recommendation: {
      requiresHumanReview: boolean;
      reviewStatus: string;
      reviewDecisions?: AnalysisReadReviewDecision[];
    } | null;
  };
}): AnalysisResponse {
  const context = row.contextSnapshotJson as CompanyContext;
  const latestDecision = row.analysisRun.recommendation?.reviewDecisions?.[0] ?? null;
  // Evidence derives from stored state, so re-reads (and analyses created
  // before the field existed) get the same deterministic summary.
  const evidence = deriveEvidenceFromStored(row);
  return {
    evidence,
    id: row.id,
    goal: row.goal,
    status: row.status as AnalysisResponse["status"],
    scenarioSet: row.scenarioSetJson as AnalysisResponse["scenarioSet"],
    sensitivity: row.sensitivityJson as AnalysisResponse["sensitivity"],
    clarifications: row.clarificationsJson as AnalysisResponse["clarifications"],
    assumptions: row.assumptionsJson as AnalysisResponse["assumptions"],
    warnings: row.warningsJson as string[],
    confidence: row.confidence,
    completenessScore: row.completenessScore,
    contextSnapshotAt: context.updatedAt,
    pricingFetchedAt: row.pricingFetchedAt?.toISOString() ?? null,
    includedDataCategories: row.includedDataCategoriesJson as string[],
    requiresHumanReview: row.analysisRun.recommendation?.requiresHumanReview ?? true,
    reviewStatus: (row.analysisRun.recommendation?.reviewStatus ?? "pending") as AnalysisResponse["reviewStatus"],
    createdAt: row.createdAt.toISOString(),
    parentId: row.parentId,
    overrides: (row.overridesJson ?? null) as AnalysisResponse["overrides"],
    constraints: effectiveConstraints(
      (row.normalizedInputsJson as { policy?: Partial<PolicyContext> } | null)?.policy,
    ),
    latestReviewDecision: latestDecision
      ? {
          decisionId: latestDecision.id,
          decision: latestDecision.decision as NonNullable<
            AnalysisResponse["latestReviewDecision"]
          >["decision"],
          reasonCode: latestDecision.reasonCode,
          reason: latestDecision.reason,
          selectedOption: latestDecision.selectedOption,
          decidedByName: latestDecision.reviewer.name,
          decidedByEmail: latestDecision.reviewer.email,
          decidedAt: latestDecision.createdAt.toISOString(),
        }
      : null,
  };
}
