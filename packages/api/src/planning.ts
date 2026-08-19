/**
 * Planning-copilot service: goal + backlog/context in, scenario set out.
 *
 * Pipeline: RBAC → context load → safety checks → (backlogText only) LLM
 * normalization + task profiling through the metered client → deterministic
 * work-packet construction → scenario generation → sensitivity → persist
 * (PlanningAnalysis + AnalysisRun + Recommendation, reusing the existing
 * review/approval/export machinery) → audit.
 *
 * Execution model (rescue RC3): the analysis ROW is created first (status
 * "running", customer-facing progress stages), then the pipeline fills it
 * in. `createPlanningAnalysis` runs both steps synchronously (tests, evals,
 * fast deterministic paths); the HTTP route runs `startPlanningAnalysis`
 * then `executePlanningAnalysis` after responding, so the browser gets an
 * id immediately and polls progress instead of holding a multi-minute POST.
 * A terminal failure is persisted as status "error" with a plain-language,
 * retryable reason — never a lost run.
 *
 * Deterministic recomputation (recomputePlanningAnalysis) re-runs the
 * engines from stored normalized inputs with overrides applied and NEVER
 * calls the LLM.
 */
import {
  buildCompanyContext,
  ContextImportSchema,
  ResourceProfileSchema,
  type AnalysisError,
  type AnalysisProgress,
  type AnalysisResponse,
  type CompanyContext,
  type ContextImport,
  type CreateAnalysisRequest,
  type PlanningQuestion,
  type QuestionAnswer,
  type RecomputeOverrides,
  type ResourceProfile,
  type WorkItemInput,
  type WorkItemSource,
  CreateAnalysisRequestSchema,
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
  resolveAiPosture,
  type AiActualsSample,
  type PlanCostConfig,
  type PolicyContext,
  type ScenarioInputs,
  type WorkPacket,
  computeCapacityReport,
  withDeclaredReviewCapacity,
  type AbsorptionCeiling,
} from "@cba/core";
import { JSON_DB_NULL, prisma } from "@cba/db";
import {
  LlmTimeoutError,
  LlmUnavailableError,
  LlmValidationError,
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

import { resolveDependencyReferences, STORY_POINT_HOURS, toWorkPacket, type WorkItemWithProfile } from "./packets";
import { loadCalibrationForPlanning } from "./calibration";
import { deriveEvidence, deriveEvidenceFromStored, friendlyFactName } from "./evidence";
import { buildPlanningQuestions, isComputationalAnswer, overridesFromAnswers, type QuestionSignals } from "./questions";

export interface PlanningOptions {
  /** Injected LLM client (tests use a scripted mock). */
  llmClient?: LlmClient;
  /** Injected pricing (tests); defaults to the repo snapshot. */
  pricing?: PricingResult;
  now?: Date;
  /** Max concurrent task-profiler calls (default 5). */
  profileConcurrency?: number;
}

/** A run with no progress heartbeat for this long is treated as interrupted. */
const RUNNING_STALE_MS = 10 * 60 * 1000;

/**
 * The concurrency the engine must schedule and price at: the company AI
 * environment`s limit, narrowed by any project restriction, via the same
 * resolver the customer-facing description uses. Null when none is declared,
 * and then the engine`s own cap applies.
 */
function effectiveConcurrencyLimit(context: CompanyContext): number | null {
  if (!context.org.aiEnvironment) return null;
  return resolveAiPosture(context.org.aiEnvironment, undefined, undefined).maxConcurrentAgents;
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
   * Scope rungs this run generated candidates at. Present only once a
   * customer has DECLARED a scope target ("Scope to deliver"); absent means
   * the engine offered its own full/reduced ladder.
   *
   * Pinned for the same reason as pricing and cost config: a declared scope
   * is an input, so a later recompute that changes something else must keep
   * delivering the same selection instead of quietly restoring the deferred
   * items. Scope no longer lives in the packets (it defers whole items
   * rather than thinning them), so without this it would not survive.
   */
  scopeLadder?: number[];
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
  /**
   * RECORDED AI-usage actuals the run was calibrated and scale-checked
   * against, pinned for the same reason as pricing and cost config: they
   * CHANGE the AI estimate, so a recompute must replay the history the
   * original ran on rather than whatever has been logged since. Absent on
   * legacy rows and on workspaces that have recorded nothing — both mean the
   * AI forecast rests entirely on labeled benchmarks.
   */
  aiActuals?: AiActualsSample[];
  /** Work-item key → title, for every surface that shows an item id. */
  itemTitles?: Record<string, string>;
  /** Per-item evidence for security-sensitivity raises (audit chain). */
  sensitivityFindings?: Array<{
    key: string;
    title: string;
    declared: string;
    assessed: string;
    evidence: string[];
    rationale: string;
  }>;
}

// ---------------------------------------------------------------------------
// Create — synchronous wrapper (tests, evals, deterministic fast paths)
// ---------------------------------------------------------------------------

export async function createPlanningAnalysis(
  user: SessionUser,
  request: CreateAnalysisRequest,
  options: PlanningOptions = {},
): Promise<AnalysisResponse> {
  const started = await startPlanningAnalysis(user, request, options);
  // A duplicate in-flight run is returned as-is: executing it AGAIN here
  // would race the original execution (double LLM spend, two completion
  // transactions on one row).
  if (!started.created) return started.analysis;
  return executePlanningAnalysis(user, started.analysis.id, options);
}

// ---------------------------------------------------------------------------
// Start — create the running row immediately (progress + duplicate guard)
// ---------------------------------------------------------------------------

export function requestFingerprint(companyId: string, request: CreateAnalysisRequest): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        companyId,
        goal: request.goal,
        backlogText: request.backlogText ?? null,
        workItems: request.workItems ?? null,
        workItemSource: request.workItemSource ?? null,
        constraints: request.constraints,
      }),
    )
    .digest("hex");
}

const EMPTY_SCENARIO_SET = {
  candidates: [],
  rejected: [],
  recommendedPlanId: null,
  named: {},
  warnings: [],
  feasibility: "none",
  recommendationBasis: null,
};

export interface StartAnalysisResult {
  analysis: AnalysisResponse;
  /**
   * False when an identical request was already in flight and its row was
   * returned instead. Callers must schedule execution ONLY when true —
   * executing a returned duplicate would run the same row twice.
   */
  created: boolean;
}

export async function startPlanningAnalysis(
  user: SessionUser,
  request: CreateAnalysisRequest,
  options: PlanningOptions = {},
): Promise<StartAnalysisResult> {
  assertCan(user, "runAnalysis");
  // Canonicalize BEFORE storing: rawInputJson is replayed by
  // executePlanningAnalysis and retry, which must be able to trust the
  // schema's defaults (labels: [], dependencies: [], ...) regardless of
  // how disciplined the caller was. An unparsed request stored here
  // crashed the pipeline on replay (found by the rescue test suite).
  request = CreateAnalysisRequestSchema.parse(request);
  const now = options.now ?? new Date();
  const fingerprint = requestFingerprint(user.companyId, request);

  // Duplicate-submission guard: an identical request already in flight is
  // returned instead of started twice (double-click, refresh + resubmit).
  const inFlight = await prisma.planningAnalysis.findFirst({
    where: {
      companyId: user.companyId,
      inputFingerprint: fingerprint,
      status: "running",
      createdAt: { gte: new Date(now.getTime() - RUNNING_STALE_MS) },
    },
    include: ANALYSIS_READ_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
  if (inFlight) return { analysis: rowToResponse(inFlight), created: false };

  const progress: AnalysisProgress = {
    stage: "queued",
    startedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  const created = await prisma.$transaction(async (tx) => {
    const run = await tx.analysisRun.create({
      data: {
        companyId: user.companyId,
        initiatedById: user.id,
        mode: "project_level",
        status: "running",
        modelVersions: { core: PLAN_ENGINE_VERSION } as object,
      },
    });
    const row = await tx.planningAnalysis.create({
      data: {
        companyId: user.companyId,
        initiatedById: user.id,
        analysisRunId: run.id,
        parentId: null,
        goal: request.goal,
        status: "running",
        contextSnapshotJson: {} as object,
        normalizedInputsJson: {} as object,
        scenarioSetJson: EMPTY_SCENARIO_SET as unknown as object,
        sensitivityJson: [] as unknown as object,
        clarificationsJson: [] as unknown as object,
        assumptionsJson: [] as unknown as object,
        warningsJson: [] as unknown as object,
        includedDataCategoriesJson: [] as unknown as object,
        llmMetaJson: {} as object,
        confidence: 0,
        completenessScore: 0,
        engineVersion: PLAN_ENGINE_VERSION,
        progressJson: progress as unknown as object,
        rawInputJson: request as unknown as object,
        inputFingerprint: fingerprint,
      },
      include: ANALYSIS_READ_INCLUDE,
    });
    await writeAuditLog(
      {
        companyId: user.companyId,
        actorId: user.id,
        eventType: "planning_analysis.started",
        targetId: row.id,
        payload: { goal: request.goal },
      },
      tx,
    );
    return row;
  });

  return { analysis: rowToResponse(created), created: true };
}

// ---------------------------------------------------------------------------
// Execute — run the pipeline against a running row
// ---------------------------------------------------------------------------

function analysisErrorFrom(err: unknown, now: Date): AnalysisError {
  const occurredAt = now.toISOString();
  if (err instanceof LlmTimeoutError) {
    return {
      code: "TIMEOUT",
      message:
        "Reading the backlog took too long and the run was stopped. Your input is saved — retry now, or switch to structured items which compute without the AI service.",
      retryable: true,
      occurredAt,
    };
  }
  if (err instanceof LlmUnavailableError) {
    return {
      code: "LLM_UNAVAILABLE",
      message:
        "The AI service was temporarily unreachable, so the backlog was not processed. Your input is saved — retry in a moment.",
      retryable: true,
      occurredAt,
    };
  }
  if (err instanceof LlmValidationError) {
    return {
      code: "LLM_INVALID_OUTPUT",
      message:
        "The AI service could not turn this backlog into work items, and nothing was fabricated in its place. Retry, or edit the backlog text — structured items always work.",
      retryable: true,
      occurredAt,
    };
  }
  return {
    code: "INTERNAL",
    message:
      "Something went wrong while preparing the analysis. Your input is saved — retry now; if this keeps happening, contact support.",
    retryable: true,
    occurredAt,
  };
}

export async function executePlanningAnalysis(
  user: SessionUser,
  analysisId: string,
  options: PlanningOptions = {},
): Promise<AnalysisResponse> {
  assertCan(user, "runAnalysis");
  const row = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
  });
  if (!row) throw new Error("NotFound: planning analysis");
  if (row.status !== "running") throw new Error("Conflict: analysis is not running");
  const request = row.rawInputJson as unknown as CreateAnalysisRequest | null;
  if (!request) throw new Error("Conflict: analysis has no stored input to run");

  const startedAt =
    (row.progressJson as unknown as AnalysisProgress | null)?.startedAt ??
    new Date().toISOString();
  const reportProgress = async (patch: Partial<AnalysisProgress>) => {
    const progress: AnalysisProgress = {
      stage: patch.stage ?? "queued",
      ...patch,
      startedAt,
      updatedAt: new Date().toISOString(),
    };
    try {
      await prisma.planningAnalysis.update({
        where: { id: analysisId },
        data: { progressJson: progress as unknown as object },
      });
    } catch {
      // Progress is best-effort; the pipeline result is what matters.
    }
  };

  try {
    return await runCreatePipeline(user, request, options, {
      analysisId,
      analysisRunId: row.analysisRunId,
      reportProgress,
    });
  } catch (err) {
    const analysisError = analysisErrorFrom(err, options.now ?? new Date());
    await prisma.$transaction(async (tx) => {
      await tx.planningAnalysis.update({
        where: { id: analysisId },
        data: {
          status: "error",
          errorJson: analysisError as unknown as object,
          progressJson: JSON_DB_NULL,
        },
      });
      await tx.analysisRun.update({
        where: { id: row.analysisRunId },
        data: { status: "error", completedAt: new Date() },
      });
      await writeAuditLog(
        {
          companyId: user.companyId,
          actorId: user.id,
          eventType: "planning_analysis.errored",
          targetId: analysisId,
          payload: { code: analysisError.code },
        },
        tx,
      );
    });
    throw err;
  }
}

/**
 * Retry a run that ended in "error" (or stalled): resets the row to
 * "running" and re-executes from the stored input. The per-item LLM cache
 * makes retries cheap — already-profiled items are not re-paid for.
 */
export async function retryPlanningAnalysis(
  user: SessionUser,
  analysisId: string,
  options: PlanningOptions = {},
): Promise<AnalysisResponse> {
  assertCan(user, "runAnalysis");
  const row = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
  });
  if (!row) throw new Error("NotFound: planning analysis");
  const stale = isStaleRunning(row);
  if (row.status !== "error" && !stale) {
    throw new Error("Conflict: only failed runs can be retried");
  }
  if (!row.rawInputJson) throw new Error("Conflict: analysis has no stored input to retry");
  const now = options.now ?? new Date();
  const progress: AnalysisProgress = {
    stage: "queued",
    startedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  await prisma.$transaction(async (tx) => {
    await tx.planningAnalysis.update({
      where: { id: analysisId },
      data: {
        status: "running",
        errorJson: JSON_DB_NULL,
        progressJson: progress as unknown as object,
      },
    });
    await tx.analysisRun.update({
      where: { id: row.analysisRunId },
      data: { status: "running", completedAt: null },
    });
    await writeAuditLog(
      {
        companyId: user.companyId,
        actorId: user.id,
        eventType: "planning_analysis.retried",
        targetId: analysisId,
        payload: {},
      },
      tx,
    );
  });
  return getPlanningAnalysis(user, analysisId) as Promise<AnalysisResponse>;
}

interface PipelineTarget {
  analysisId: string;
  analysisRunId: string;
  reportProgress: (patch: Partial<AnalysisProgress>) => Promise<void>;
}

async function runCreatePipeline(
  user: SessionUser,
  request: CreateAnalysisRequest,
  options: PlanningOptions,
  target: PipelineTarget,
): Promise<AnalysisResponse> {
  const now = options.now ?? new Date();
  await target.reportProgress({ stage: "reading_backlog" });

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
  const signals: QuestionSignals = {
    missingEstimates: [],
    profilerGaps: [],
    dependencyHints: [],
    normalizerClarifications: [],
    missingContextFacts: [...context.missingFacts],
    reviewCapacityUndeclared: false,
    externalDependencies: [],
  };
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
      await profileItems(items, user.companyId, options.llmClient, warnings, clarifications, {
        signals,
        concurrency: options.profileConcurrency,
        goalText: request.goal,
        onProgress: (profiledCount, totalItems) =>
          target.reportProgress({ stage: "profiling_work", profiledCount, totalItems }),
      });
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

    await target.reportProgress({ stage: "structuring_work" });
    const normalization = await meteredLlm(user.companyId, "BacklogNormalizerAgent", client, (c) =>
      runBacklogNormalizer(c, request.backlogText ?? ""),
    );
    items = normalization.result.items as Array<WorkItemInput & { externalKey: string }>;
    warnings.push(...normalization.meta.warnings);
    for (const question of normalization.result.clarifications) {
      clarifications.push({ question, reason: "The backlog normalizer found this unresolved." });
      signals.normalizerClarifications.push(question);
    }
    llmMeta.backlogNormalizer = {
      promptVersion: normalization.meta.prompt_version,
      inputHash: normalization.meta.input_hash,
      confidence: normalization.meta.confidence,
    };

    // Deterministic guard behind the prompt rule: a normalizer triplet with
    // zero spread came from rough prose, and rough prose never supports
    // point certainty (iteration-2 real-model P1: degenerate ranges with
    // risk 0.00 from an "about 40 hours" phrase).
    let widened = 0;
    for (const item of items) {
      const est = item.estimatedHours;
      if (est && est.optimistic === est.expected && est.expected === est.pessimistic && est.expected > 0) {
        item.estimatedHours = {
          optimistic: Math.round(est.expected * 0.7 * 100) / 100,
          expected: est.expected,
          pessimistic: Math.round(est.expected * 1.5 * 100) / 100,
        };
        widened += 1;
      }
    }
    if (widened > 0) {
      warnings.push(
        `${widened} pasted estimate${widened === 1 ? "" : "s"} arrived as a single number; a -30%/+50% range was applied (text estimates are never point-certain).`,
      );
    }

    // Profile each normalized item (metered + cached per input hash).
    await profileItems(items, user.companyId, client, warnings, clarifications, {
      signals,
      concurrency: options.profileConcurrency,
      goalText: request.goal,
      onProgress: (profiledCount, totalItems) =>
        target.reportProgress({ stage: "profiling_work", profiledCount, totalItems }),
    });
  }

  await target.reportProgress({ stage: "checking_constraints" });

  // A user-supplied "security"-family LABEL is an explicit flag, not a
  // folksonomy tag: on the structured path (no profiler sensitivity pass
  // when keyless, and labels were previously skills-only) it must raise
  // sensitivity so policy routing fires — an item labeled security was
  // scheduled 100% to AI while the board asserted "No items required
  // policy rerouting" (pass-2 panel P1, both adversarially reproduced).
  const SECURITY_LABELS = /^(security|sec|auth[nz]?|authentication|authorization|compliance|pii|privacy|credentials?|secrets?)$/i;
  const labelRaised: Array<{ key: string; title: string; label: string }> = [];
  for (const item of items) {
    if (item.securitySensitivity === "none" || item.securitySensitivity === "low") {
      const hit = item.labels.find((label) => SECURITY_LABELS.test(label.trim()));
      if (hit) {
        const declared = item.securitySensitivity;
        item.securitySensitivity = "medium";
        labelRaised.push({ key: item.externalKey, title: item.title, label: hit });
        signals.sensitivityFindings = signals.sensitivityFindings ?? [];
        signals.sensitivityFindings.push({
          key: item.externalKey,
          title: item.title,
          declared,
          assessed: "medium",
          evidence: [`Labeled "${hit}" in the submission`],
          // CLASSIFICATION only. What each PLAN then does with the item is
          // the plan's own canonical human-ownership reason, rendered
          // beside this line — an analysis-time sentence cannot know
          // whether a given plan keeps the item human, and asserting it
          // here is how the evidence section came to contradict the hero
          // (evaluator: VP).
          rationale: "A security-family label is treated as an explicit sensitivity flag, so the item is planned as security-sensitive work.",
        });
      }
    }
  }
  if (labelRaised.length > 0) {
    warnings.push(
      // Says what the RAISE did, not what the plans do with it: whether an
      // item ends up human-owned is a per-plan fact each plan now states in
      // one canonical wording (core: HumanOwnershipReason). Asserting it
      // here made the evidence section contradict the recommendation.
      `${labelRaised.length} ${labelRaised.length === 1 ? "item was" : "items were"} marked security-sensitive from ${labelRaised.length === 1 ? "its label" : "their labels"} (${labelRaised.map((r) => r.key).join(", ")}): the AI usage policy is applied to ${labelRaised.length === 1 ? "it" : "them"} as security-sensitive work, and each plan states who owns ${labelRaised.length === 1 ? "it" : "them"}.`,
    );
  }

  // --- Deterministic packet construction ---
  // Dependency references are resolved first: title references become key
  // edges; references to things OUTSIDE the backlog are stripped from the
  // DAG and asked about instead (their timing gates the schedule, but one
  // external deliverable must never make every plan structurally invalid).
  const dependencyResolution = resolveDependencyReferences(items);
  // Hints that duplicate a now-ENCODED edge are settled facts, not
  // questions ("Does the API depend on the schema?" when packets already
  // carry that edge). Match hint text against the resolved dependency's
  // key and title, loosely (hints quote fragments).
  if (signals.dependencyHints.length > 0) {
    const titleByKey = new Map(items.map((item) => [item.externalKey, item.title.toLowerCase()]));
    const declared = new Map(items.map((item) => [item.externalKey, new Set(item.dependencies)]));
    signals.dependencyHints = signals.dependencyHints.filter((hint) => {
      const deps = declared.get(hint.key);
      if (!deps || deps.size === 0) return true;
      const hintNorm = hint.dependsOn.trim().toLowerCase();
      const hintTokens = hintNorm.split(/[^a-z0-9]+/).filter((t) => t.length > 2);
      for (const dep of deps) {
        const depTitle = titleByKey.get(dep) ?? "";
        if (dep.toLowerCase() === hintNorm || depTitle === hintNorm) return false;
        if (hintNorm.length >= 4 && depTitle.includes(hintNorm)) return false;
        if (depTitle.length >= 4 && hintNorm.includes(depTitle)) return false;
        // Word-stem overlap: "enriched events" vs "Event enrichment
        // pipeline" share their content stems even though neither string
        // contains the other.
        if (hintTokens.length > 0) {
          const overlapping = hintTokens.filter((t) => depTitle.includes(t.slice(0, Math.max(4, t.length - 2))));
          if (overlapping.length / hintTokens.length >= 0.6) return false;
        }
      }
      return true;
    });
  }
  for (const self of dependencyResolution.selfReferences) {
    warnings.push(
      `"${self.title}" (${self.key}) listed itself as a dependency - ignored. If a different item was intended, add it in the composer.`,
    );
  }
  for (const ref of dependencyResolution.externalDependencies) {
    signals.externalDependencies!.push(ref);
    clarifications.push({
      question: `When will "${ref.dependsOn}" (needed by "${ref.title}", ${ref.key}) be available?`,
      relatedPath: `work.items.${ref.key}`,
      reason: "This depends on something outside the backlog; the plan assumes it arrives by the time the depending work starts.",
    });
  }
  if (dependencyResolution.externalDependencies.length > 0) {
    const names = [...new Set(dependencyResolution.externalDependencies.map((r) => `"${r.dependsOn}"`))];
    warnings.push(
      `${names.length === 1 ? "One dependency points" : `${names.length} dependencies point`} outside this backlog (${names.slice(0, 4).join(", ")}${names.length > 4 ? ", …" : ""}). Plans assume ${names.length === 1 ? "it arrives" : "they arrive"} in time; confirm timing in the planning questions.`,
    );
  }
  const rawPackets = items.map((item) => toWorkPacket(item, clarifications));
  for (let i = 0; i < rawPackets.length; i += 1) {
    if (rawPackets[i].effortProvenance === "default") {
      signals.missingEstimates.push({ key: rawPackets[i].id, title: items[i].title });
    }
  }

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
    aiActuals: planningCalibration.aiActuals,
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
    signals.reviewCapacityUndeclared = true;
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
    ...(scenarioInputs.aiActuals ? { aiActuals: scenarioInputs.aiActuals } : {}),
    itemTitles: Object.fromEntries(items.map((item) => [item.externalKey, item.title])),
    sensitivityFindings: signals.sensitivityFindings ?? [],
  };

  await target.reportProgress({ stage: "building_scenarios" });

  return runEnginesAndPersist({
    user,
    context,
    scenarioInputs,
    normalizedInputs,
    clarifications,
    questions: buildPlanningQuestions(signals),
    answers: [],
    warnings,
    includedDataCategories,
    llmMeta,
    pricingFetchedAt: pricing.available ? pricing.fetchedAt : null,
    parentId: null,
    overrides: null,
    rawInput: request,
    now,
    target,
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
  if (existing.status === "running" || existing.status === "error") {
    throw new Error("Conflict: this analysis has no completed result to recompute from");
  }

  const stored = existing.normalizedInputsJson as unknown as NormalizedInputs;
  const context = existing.contextSnapshotJson as unknown as CompanyContext;

  // Replays use the pricing pinned at analysis time — a recompute must never
  // silently reprice AI costs because the snapshot moved. Only legacy rows
  // (created before pinning) fall back to the current snapshot, and say so.
  const warnings: string[] = [];
  // Input-provenance warnings describe the SUBMISSION (external
  // dependencies, sensitivity raises, story-point conversions, widened
  // point estimates, self-references) and stay true on every recompute —
  // dropping them made v2's summary silently lose the external-dependency
  // and sensitivity cautions while the underlying facts still applied
  // (iteration-3 finding). Engine warnings are regenerated fresh.
  const INPUT_WARNING_MARKERS = [
    "point outside this backlog",
    "points outside this backlog",
    "Security sensitivity was raised",
    "converted from story points",
    "arrived as a single number",
    "listed itself as a dependency",
    "Review capacity is not configured",
    "Imported work items contain prohibited",
  ];
  for (const warning of (existing.warningsJson as string[] | null) ?? []) {
    if (INPUT_WARNING_MARKERS.some((marker) => warning.includes(marker)) && !warnings.includes(warning)) {
      warnings.push(warning);
    }
  }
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

  // Answered questions ride along to the recompute so the questions panel
  // keeps its state across versions.
  const parentQuestions = (existing.questionsJson ?? []) as unknown as PlanningQuestion[];
  const parentAnswers = (existing.answersJson ?? []) as unknown as QuestionAnswer[];

  // Saved answers are INPUTS: every recompute derived from this analysis
  // re-applies them (idempotent for unchanged answers; an EDITED answer
  // replaces the old basis). Without this, editing an answer and then
  // recomputing via Edit inputs produced a version that DISPLAYED the new
  // answer while computing from the old one (iteration-2 skeptic P1).
  // Explicit overrides win on key conflicts.
  const answerOverrides = overridesFromAnswers(parentQuestions, parentAnswers);
  const mergedOverrides: RecomputeOverrides = {
    ...answerOverrides,
    ...overrides,
    ...(answerOverrides.itemEffortHours || overrides.itemEffortHours
      ? { itemEffortHours: { ...answerOverrides.itemEffortHours, ...overrides.itemEffortHours } }
      : {}),
    ...(answerOverrides.addDependencies || overrides.addDependencies
      ? {
          addDependencies: [
            ...(answerOverrides.addDependencies ?? []),
            ...(overrides.addDependencies ?? []).filter(
              (dep) =>
                !(answerOverrides.addDependencies ?? []).some(
                  (existing_) => existing_.itemKey === dep.itemKey && existing_.dependsOnKey === dep.dependsOnKey,
                ),
            ),
          ],
        }
      : {}),
  };
  // Honest accounting (iteration-3 P1): only answers that CAN move the
  // numbers count as "applied"; free-text answers are "recorded" reviewer
  // context and must never be stamped as applied.
  const appliedCount = parentAnswers.filter((a) => isComputationalAnswer(parentQuestions, a)).length;
  const recordedCount = parentAnswers.length - appliedCount;
  if (appliedCount > 0) mergedOverrides.answersApplied = appliedCount;
  if (recordedCount > 0) mergedOverrides.answersRecorded = recordedCount;

  let baseInputs: ScenarioInputs = {
    packets: stored.packets,
    profiles: stored.profiles,
    aiPricing,
    policy: { ...stored.policy },
    costConfig,
    // The company's AI economics — contract rates, enterprise discount,
    // internal inference, subscription allocation, committed spend.
    //
    // This was MISSING and it silently repriced every recompute at list.
    // `createPlanningAnalysis` passes it, `NormalizedInputs` does not carry
    // it, and nothing here restored it, so a customer who entered negotiated
    // rates lost them the moment they changed any input: v1 priced at their
    // discount, v2 at the published one, with no warning and no diff line
    // saying so. Found by an agent whose fixture carried a 15% discount —
    // the create side read 105.7457664 and the replay 124.406784, exactly
    // 1/0.85 apart.
    //
    // Read from `context`, which is the PINNED `contextSnapshotJson`, not the
    // company's live record — so this replays what the analysis was created
    // with, on the same rule as pricing and cost config. Editing the cost
    // profile today must not silently reprice an analysis from last month.
    ...(context.org.aiCostProfile ? { aiCostProfile: context.org.aiCostProfile } : {}),
    // Same rule for the repository: replayed from the pinned snapshot, so
    // re-scanning a codebase that has since doubled cannot silently reprice
    // an analysis someone approved last month.
    ...(context.org.repositorySignals
      ? { repositorySignals: context.org.repositorySignals }
      : {}),
    // The company's concurrency limit, resolved through the SAME posture rule
    // the customer surface prints it with. It used to be computed, displayed
    // as "at most N agents at once", and then dropped: a company that had
    // declared two agents was scheduled and priced at the engine's default of
    // four. Replayed from the pinned snapshot, like everything else here.
    ...(effectiveConcurrencyLimit(context) !== null
      ? { maxConcurrentAgents: effectiveConcurrencyLimit(context)! }
      : {}),
    // Recorded AI history is REPLAYED, not re-read. It calibrates the AI
    // estimate, so re-reading it here would make a recompute that changed
    // nothing else return different AI numbers whenever someone logged an
    // outcome in between — the same defect pinned pricing exists to prevent.
    ...(stored.aiActuals && stored.aiActuals.length > 0
      ? { aiActuals: stored.aiActuals }
      : {}),
    // A scope target declared on an earlier version stays declared until
    // the customer changes it (applyOverrides replaces it below).
    ...(stored.scopeLadder ? { scopeLadder: stored.scopeLadder } : {}),
  };

  // Re-enabling AI on a row whose ancestors ran under the OLD destructive
  // override: the ai_agent profile (and possibly the pinned AI pricing) is
  // simply gone from the stored inputs, so flipping the flag alone would
  // repeat the very defect this fixes — "AI tooling available" with no AI
  // plan in sight. Repair from the company's current profiles, say so, and
  // fail loudly when there is nothing to restore.
  if (mergedOverrides.aiToolingAvailable === true && !hasAiProfile(baseInputs.profiles)) {
    const companyProfiles = await loadResourceProfiles(user.companyId, context);
    const aiProfiles = companyProfiles.filter((p) => p.type === AI_AGENT);
    if (aiProfiles.length === 0) {
      throw new Error(
        "Validation: AI tooling cannot be enabled for this analysis — no AI agent resource profile is configured for your workspace. Add one in company context, then recompute.",
      );
    }
    baseInputs = {
      ...baseInputs,
      // Pin what the row WAS running on before the repair. A row with no
      // ai_agent profile was, by definition, running without AI — and
      // without this the no-op prune below reads the restored profile
      // through `aiToolingAvailableFor`'s legacy fallback, decides AI was
      // "already available", drops the override, and prints "nothing
      // changed in this version (identical-input replay)" over a version
      // that went from 2 human-only plans to 6.
      policy: { ...baseInputs.policy, aiToolingAvailable: false },
      profiles: [...baseInputs.profiles, ...aiProfiles],
    };
    warnings.push(
      "AI tooling was re-enabled on this version. An earlier version had removed the AI agent profile, so it was re-read from your current company profile — AI staffing and AI costs here come from today's profile, not the one this analysis originally ran with.",
    );
    if (baseInputs.aiPricing === null) {
      const pricing = options.pricing ?? loadPricingTable();
      const resolved = aiPricingFrom(pricing, baseInputs.profiles);
      baseInputs = { ...baseInputs, aiPricing: resolved.pricing };
      pricingFetchedAt = pricing.available ? pricing.fetchedAt : pricingFetchedAt;
      if (resolved.warning) warnings.push(resolved.warning);
    }
  }

  // Only genuine changes are recorded: the banner prints these as "changed
  // in this version", and a version must never claim a change it did not
  // make (see pruneNoOpOverrides).
  overrides = pruneNoOpOverrides(baseInputs, mergedOverrides);

  const scenarioInputs = applyOverrides(baseInputs, overrides);

  // `scopeLadder` must be REPLACED, not merged: spreading `...stored` and
  // conditionally re-adding kept an ancestor's declared ladder alive when
  // this version retired it (choosing Full scope from a 70% analysis).
  const { scopeLadder: _retiredLadder, ...storedWithoutLadder } = stored;

  return runEnginesAndPersist({
    user,
    context,
    scenarioInputs,
    normalizedInputs: {
      ...storedWithoutLadder,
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
      // Declared scope is an input, not a packet edit — it has to be pinned
      // to survive the next recompute (see NormalizedInputs.scopeLadder).
      ...(scenarioInputs.scopeLadder ? { scopeLadder: scenarioInputs.scopeLadder } : {}),
    },
    clarifications: existing.clarificationsJson as AnalysisResponse["clarifications"],
    questions: parentQuestions,
    answers: parentAnswers,
    warnings,
    includedDataCategories: existing.includedDataCategoriesJson as string[],
    llmMeta: { ...(existing.llmMetaJson as Record<string, unknown>), recomputedFrom: existing.id },
    pricingFetchedAt,
    parentId: existing.id,
    overrides,
    rawInput: (existing.rawInputJson as unknown as CreateAnalysisRequest | null) ?? null,
    now,
    target: null,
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
    // Scope is a candidate-generation parameter, and the engine's own scope
    // variants meet it by DEFERRING WHOLE ITEMS. Pinning the ladder runs
    // that same `applyScope` selection, so the delivered list, the deferred
    // list, effort, cost and timeline all come out of one selection.
    //
    // This used to be `applyMultiplier(result, "scope_pct", pct)`, which
    // scaled every packet's effort — the mechanism the engine abandoned in
    // trust cycle 3. On a 7-item backlog, choosing 70% then produced a plan
    // naming the IDENTICAL delivered items and the IDENTICAL deferred items
    // with every figure exactly 0.7x: an effort discount presented as a
    // scope decision (evaluator reproduction).
    //
    // Full scope RETIRES the declaration rather than pinning [1]: "Scope to
    // deliver: full scope" is the customer saying they have no scope
    // target, so the engine goes back to offering its own reduced-scope
    // alternative. Pinning [1] would silently delete that comparison, and
    // would make the 0.7 -> full -> 0.7 round trip land somewhere the
    // customer never asked for.
    result =
      overrides.scopePct >= 1
        ? { ...result, scopeLadder: undefined }
        : { ...result, scopeLadder: [overrides.scopePct] };
  }
  // Answer-driven overrides (rescue: planning questions become inputs).
  if (overrides.itemEffortHours && Object.keys(overrides.itemEffortHours).length > 0) {
    const byId = overrides.itemEffortHours;
    result = {
      ...result,
      packets: result.packets.map((p) => {
        const hours = byId[p.id];
        if (hours === undefined) return p;
        return {
          ...p,
          effortHours: {
            optimistic: Math.round(hours * 0.7 * 100) / 100,
            expected: hours,
            pessimistic: Math.round(hours * 1.3 * 100) / 100,
          },
          effortProvenance: "declared" as const,
        };
      }),
    };
  }
  if (overrides.addDependencies && overrides.addDependencies.length > 0) {
    const packetIds = new Set(result.packets.map((p) => p.id));
    const byItem = new Map<string, string[]>();
    for (const dep of overrides.addDependencies) {
      if (!packetIds.has(dep.itemKey) || !packetIds.has(dep.dependsOnKey)) continue;
      byItem.set(dep.itemKey, [...(byItem.get(dep.itemKey) ?? []), dep.dependsOnKey]);
    }
    if (byItem.size > 0) {
      result = {
        ...result,
        packets: result.packets.map((p) => {
          const additions = byItem.get(p.id);
          if (!additions) return p;
          const merged = [...p.dependencies];
          for (const dep of additions) if (!merged.includes(dep)) merged.push(dep);
          return { ...p, dependencies: merged };
        }),
      };
    }
  }
  const policy = { ...result.policy };
  if (overrides.budgetUsd !== undefined) policy.budgetUsd = overrides.budgetUsd;
  if (overrides.deadlineWeeks !== undefined) policy.deadlineWeeks = overrides.deadlineWeeks;
  if (overrides.riskTolerance !== undefined) policy.riskTolerance = overrides.riskTolerance;
  result = { ...result, policy };
  if (overrides.reviewCapacityHoursPerWeek !== undefined) {
    // Must go through the engine helper, not straight onto the policy
    // figure: the SCHEDULER reads review capacity off the resource
    // profiles, so a policy-only write left every number identical no
    // matter what the customer declared (evaluator panel, all four
    // reviewers: "I raised review capacity from 3.2 to 8 and recomputed —
    // the new version is identical in every figure").
    result = withDeclaredReviewCapacity(result, overrides.reviewCapacityHoursPerWeek);
  }
  // AI availability is a REVERSIBLE policy input, never a deletion.
  //
  // This used to be `profiles.filter(p => p.type !== "ai_agent")` plus
  // `aiPricing: null`, and `runEnginesAndPersist` stores exactly what the
  // run used — so the child row lost the AI profile permanently. Every
  // later recompute starts from that stored row, and `true` had no branch
  // at all: the customer set AI tooling to Available, the banner said
  // "changed in this version: AI tooling available", and the engine kept
  // building the same two human-only plans (evaluator P0, reproduced:
  // v3 "AI tooling available" / "AI's role: none — implementation in this
  // plan is all-human" / "the 2 plans compared").
  if (overrides.aiToolingAvailable !== undefined) {
    policy.aiToolingAvailable = overrides.aiToolingAvailable;
    result = { ...result, policy };
  }
  return result;
}

/** The ai_agent profile type, named once so the checks cannot drift. */
const AI_AGENT = "ai_agent";

/** Whether a stored/derived input set has an AI agent to staff at all. */
function hasAiProfile(profiles: ResourceProfile[]): boolean {
  return profiles.some((p) => p.type === AI_AGENT);
}

/**
 * Whether AI-assisted plans were eligible for a set of scenario inputs.
 *
 * Reads the recorded policy flag when there is one, and falls back to "an
 * ai_agent profile exists" for rows written before the flag existed —
 * including rows whose ancestors had their AI profiles filtered out by the
 * old destructive override, which correctly read back as unavailable.
 */
export function aiToolingAvailableFor(inputs: {
  policy: Pick<PolicyContext, "aiToolingAvailable">;
  profiles: ResourceProfile[];
}): boolean {
  return inputs.policy.aiToolingAvailable ?? hasAiProfile(inputs.profiles);
}

/** The scope target a stored input set planned to (1 = the full backlog). */
export function declaredScopePct(scopeLadder: number[] | undefined): number {
  return scopeLadder?.length === 1 ? scopeLadder[0] : 1;
}

/**
 * Drops override keys that ask for the value the analysis is ALREADY
 * running on, so `overrides` records what a version genuinely changed.
 *
 * Two defects share this root: the lineage banner prints
 * `describeOverrides(overrides)` as "changed in this version", so a
 * requested-but-identical value produced a version claiming a change it had
 * not made; and re-submitting the same value forked a duplicate version
 * whose figures were byte-identical to its parent's. Multipliers are pruned
 * at 1 for the same reason `applyOverrides` skips them there.
 *
 * Answer-driven keys (itemEffortHours, addDependencies) and the
 * answersApplied/answersRecorded counters are deliberately NOT pruned: they
 * are per-version bookkeeping about the answer set, not a value in force.
 */
export function pruneNoOpOverrides(
  base: ScenarioInputs,
  overrides: RecomputeOverrides,
): RecomputeOverrides {
  const pruned: RecomputeOverrides = { ...overrides };
  for (const key of [
    "laborRateMultiplier",
    "effortMultiplier",
    "aiSuitabilityMultiplier",
    "aiPriceMultiplier",
    "reviewerCapacityMultiplier",
    "mentorCapacityMultiplier",
    "uncertaintyMultiplier",
  ] as const) {
    if (pruned[key] === 1) delete pruned[key];
  }
  if (pruned.budgetUsd !== undefined && (pruned.budgetUsd ?? null) === (base.policy.budgetUsd ?? null)) {
    delete pruned.budgetUsd;
  }
  if (
    pruned.deadlineWeeks !== undefined &&
    (pruned.deadlineWeeks ?? null) === (base.policy.deadlineWeeks ?? null)
  ) {
    delete pruned.deadlineWeeks;
  }
  if (pruned.riskTolerance !== undefined && pruned.riskTolerance === base.policy.riskTolerance) {
    delete pruned.riskTolerance;
  }
  if (
    pruned.aiToolingAvailable !== undefined &&
    pruned.aiToolingAvailable === aiToolingAvailableFor(base)
  ) {
    delete pruned.aiToolingAvailable;
  }
  if (pruned.scopePct !== undefined && pruned.scopePct === declaredScopePct(base.scopeLadder)) {
    delete pruned.scopePct;
  }
  if (
    pruned.reviewCapacityHoursPerWeek !== undefined &&
    base.policy.reviewCapacityDeclared === true &&
    Math.abs(base.policy.reviewerHoursPerWeekAvailable - pruned.reviewCapacityHoursPerWeek) < 1e-9
  ) {
    delete pruned.reviewCapacityHoursPerWeek;
  }
  return pruned;
}

// ---------------------------------------------------------------------------
// Answers
// ---------------------------------------------------------------------------

/**
 * Saves answers to planning questions (no recompute — the follow-up
 * "update analysis" recompute applies them deterministically). Answers are
 * merged by question id; re-answering replaces the previous answer.
 */
export async function answerPlanningQuestions(
  user: SessionUser,
  analysisId: string,
  answers: QuestionAnswer[],
): Promise<AnalysisResponse> {
  assertCan(user, "runAnalysis");
  const row = await prisma.planningAnalysis.findFirst({
    where: { id: analysisId, companyId: user.companyId },
  });
  if (!row) throw new Error("NotFound: planning analysis");
  const questions = (row.questionsJson ?? []) as unknown as PlanningQuestion[];
  const known = new Set(questions.map((q) => q.id));
  const invalid = answers.filter((a) => !known.has(a.questionId));
  if (invalid.length > 0) {
    throw new Error(`ValidationError: unknown question id(s): ${invalid.map((a) => a.questionId).join(", ")}`);
  }
  const existing = (row.answersJson ?? []) as unknown as QuestionAnswer[];
  const merged = new Map(existing.map((a) => [a.questionId, a]));
  for (const answer of answers) merged.set(answer.questionId, answer);
  const mergedList = [...merged.values()];
  await prisma.$transaction(async (tx) => {
    await tx.planningAnalysis.update({
      where: { id: analysisId },
      data: { answersJson: mergedList as unknown as object },
    });
    await writeAuditLog(
      {
        companyId: user.companyId,
        actorId: user.id,
        eventType: "planning_analysis.questions_answered",
        targetId: analysisId,
        payload: { count: answers.length },
      },
      tx,
    );
  });
  return getPlanningAnalysis(user, analysisId) as Promise<AnalysisResponse>;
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
 *
 * Items are profiled CONCURRENTLY (bounded pool, default 5) — the strictly
 * sequential loop was the dominant latency term (rescue RC3: 16 items ≈
 * 4-6 minutes). Results are applied in item order so warnings and
 * clarifications stay deterministic regardless of completion order.
 */
async function profileItems(
  items: Array<WorkItemInput & { externalKey: string }>,
  companyId: string,
  client: LlmClient,
  warnings: string[],
  clarifications: Array<{ question: string; relatedPath?: string; reason: string }>,
  extras?: {
    signals?: QuestionSignals;
    concurrency?: number;
    onProgress?: (profiledCount: number, totalItems: number) => Promise<void>;
    /** Goal text: profiler hints that merely echo the goal are noise. */
    goalText?: string;
  },
): Promise<void> {
  const concurrency = Math.max(1, extras?.concurrency ?? 5);
  const results = new Array<Awaited<ReturnType<typeof runTaskProfiler>>>(items.length);
  let nextIndex = 0;
  let completed = 0;
  const worker = async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await meteredLlm(companyId, "TaskProfilerAgent", client, (c) =>
        runTaskProfiler(c, items[index]),
      );
      completed += 1;
      if (extras?.onProgress) await extras.onProgress(completed, items.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));

  const sensitivityRaised: string[] = [];
  const sensitivityFindings: Array<{
    key: string;
    title: string;
    declared: string;
    assessed: string;
    evidence: string[];
    rationale: string;
  }> = [];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const profile = results[index];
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
    // Per-item "sensitivity raised" notes aggregate into ONE named warning
    // below — ten identical unnamed lines told the reader nothing (rescue
    // RC7 noise finding).
    for (const warning of profile.meta.warnings) {
      if (warning.startsWith("Security sensitivity raised")) {
        sensitivityRaised.push(item.externalKey);
        // Evidence chain: WHY was this item raised? The profiler's verbatim
        // quotes + rationale are the auditable basis for the policy gates
        // that follow (classifier-verification requirement: every blocked
        // or rerouted classification must show its supporting evidence).
        sensitivityFindings.push({
          key: item.externalKey,
          title: item.title,
          declared: warning.match(/declared "(\w+)"/)?.[1] ?? "unknown",
          assessed: profile.result.securitySensitivity,
          evidence: profile.result.evidence.slice(0, 3),
          rationale: profile.result.aiSuitabilityRationale,
        });
      } else {
        warnings.push(warning);
      }
    }
    // Profiler-reported gaps become clarification questions, never
    // invented values (missing info lowers confidence downstream).
    for (const gap of profile.result.missingInformation) {
      clarifications.push({
        question: `${gap} ("${item.title}", ${item.externalKey})`,
        relatedPath: `work.items.${item.externalKey}`,
        reason: "The task profiler needed this fact and the item does not state it.",
      });
      extras?.signals?.profilerGaps.push({ key: item.externalKey, title: item.title, gap });
    }
    // Dependency hints are surfaced for humans; they never mutate the DAG.
    // Hints that merely echo the analysis GOAL are phantoms (the goal
    // phrase is not a work item) - dropped before they become questions.
    const goalNorm = extras?.goalText?.trim().toLowerCase();
    for (const hint of profile.result.dependencyHints) {
      const hintNorm = hint.trim().toLowerCase();
      if (goalNorm && hintNorm.length > 0 && (goalNorm.includes(hintNorm) || hintNorm.includes(goalNorm))) continue;
      clarifications.push({
        question: `Confirm whether "${item.title}" (${item.externalKey}) depends on "${hint}".`,
        relatedPath: `work.items.${item.externalKey}`,
        reason: "The task profiler saw a possible dependency that is not declared on the item.",
      });
      extras?.signals?.dependencyHints.push({
        key: item.externalKey,
        title: item.title,
        dependsOn: hint,
      });
    }
  }
  if (extras?.signals) extras.signals.sensitivityFindings = sensitivityFindings;
  if (sensitivityRaised.length > 0) {
    warnings.push(
      `Security sensitivity was raised on ${sensitivityRaised.length} ${sensitivityRaised.length === 1 ? "item" : "items"} based on their content (${sensitivityRaised.slice(0, 6).join(", ")}${sensitivityRaised.length > 6 ? ", …" : ""}): they get stricter review and AI-assignment gates.`,
    );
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
  /** Recorded AI-usage actuals for this workspace (may be empty). */
  aiActuals?: AiActualsSample[];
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
    // Recorded explicitly from the first run so every read surface can say
    // what THIS analysis ran on, and so a later version can flip it either
    // way. A workspace with no AI agent profile is honestly "unavailable" —
    // the edit panel used to label it "Available (current)" regardless.
    aiToolingAvailable: hasAiProfile(profiles),
    budgetUsd: constraints.budgetUsd,
    deadlineWeeks: constraints.deadlineWeeks,
    mentorHoursPerWeekAvailable: capacity.internPlanning.mentorHoursPerWeekAvailable,
    reviewerHoursPerWeekAvailable: capacity.reviewer.availableHoursPerWeek,
    reviewCapacityDeclared,
    maxSupportedInterns: capacity.internPlanning.recommendedInternRange[1],
    // Name the true binder so rejection messages never blame team capacity
    // for a small-backlog fact (rendered contradiction: board said mentors
    // support 1 intern while a plan card said the team supports 0).
    internLimitReason:
      capacity.internPlanning.supportedByWorkVolume < capacity.internPlanning.supportedByMentorCapacity
        ? "work_volume"
        : "mentor_capacity",
    prohibitedDataDetected: args.prohibitedDataDetected,
  };

  const resolvedAiPricing = aiPricingFrom(pricing, profiles);
  const base: ScenarioInputs = {
    packets,
    profiles,
    aiPricing: resolvedAiPricing.pricing,
    policy,
    costConfig: args.costConfig,
    // Company AI-cost economics feed Layer 2 of the AI usage estimate.
    aiCostProfile: context.org.aiCostProfile,
    // Codebase scale feeds Layer 1's largest single term — how much context
    // an agent re-reads each loop — and gives Layer 3 a check on it that the
    // effort estimate cannot move. Absent means no repository is connected,
    // and the forecast keeps its labeled benchmark and says so.
    ...(context.org.repositorySignals
      ? { repositorySignals: context.org.repositorySignals }
      : {}),
    // The company's concurrency limit, resolved through the SAME posture rule
    // the customer surface prints it with. It used to be computed, displayed
    // as "at most N agents at once", and then dropped: a company that had
    // declared two agents was scheduled and priced at the engine's default of
    // four. Replayed from the pinned snapshot, like everything else here.
    ...(effectiveConcurrencyLimit(context) !== null
      ? { maxConcurrentAgents: effectiveConcurrencyLimit(context)! }
      : {}),
    // …and this workspace's own recorded AI usage feeds Layer 1's
    // calibration and Layer 3's measured scale check. Without it every
    // scale check the engine runs is a benchmark checking a benchmark, and
    // it reports that as `unavailable` rather than as a pass.
    ...(args.aiActuals && args.aiActuals.length > 0 ? { aiActuals: args.aiActuals } : {}),
  };

  // A team-level review-capacity declaration with no per-profile review
  // hours used to reach neither the policy figure (which summed profiles, so
  // it read 0) nor the scheduler — and "declared" plus "zero available"
  // rejected every plan. Distribute it onto the profiles that review, so the
  // number the customer declared is the number the schedule spends.
  const teamDeclared = context.team.reviewCapacityHoursPerWeek;
  const profilesDeclareReview = profiles.some((profile) => (profile.reviewHoursPerWeek ?? 0) > 0);
  const inputs =
    !profilesDeclareReview && teamDeclared !== undefined
      ? withDeclaredReviewCapacity(base, teamDeclared)
      : base;

  return {
    ...inputs,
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
  questions: PlanningQuestion[];
  answers: QuestionAnswer[];
  warnings: string[];
  includedDataCategories: string[];
  llmMeta: Record<string, unknown>;
  /** Effective date of the pricing the analysis was priced with (pinned on recompute). */
  pricingFetchedAt: string | null;
  parentId: string | null;
  overrides: RecomputeOverrides | null;
  rawInput: CreateAnalysisRequest | null;
  now: Date;
  /** Pre-created running row to complete; null = create rows now (recompute). */
  target: PipelineTarget | null;
}): Promise<AnalysisResponse> {
  const { user, scenarioInputs, now } = args;

  const scenarioSet = generateScenarios(scenarioInputs);
  if (args.target) await args.target.reportProgress({ stage: "preparing_recommendation" });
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

  const resultColumns = {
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
    questionsJson: args.questions as unknown as object,
    answersJson: args.answers as unknown as object,
    rawInputJson: (args.rawInput ?? undefined) as object | undefined,
    progressJson: JSON_DB_NULL,
    errorJson: JSON_DB_NULL,
    // Answerable later without recomputing: does today's engine still
    // reproduce this row's outputs? Hashed over the in-memory engine
    // result; JSONB persists floats at ~15 significant digits, so
    // compare a candidate recompute's hash against this one (like for
    // like), not a hash of the stored JSON.
    outputHash: createHash("sha256")
      .update(JSON.stringify({ scenarioSet: publicSet, sensitivity }))
      .digest("hex"),
  };

  const recommendationColumns = {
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
    reviewStatus: (requiresHumanReview ? "pending" : "not_required") as "pending" | "not_required",
    explanation: buildExplanation(publicSet, args.context),
    jsonSummary: {
      recommended_plan: scenarioSet.recommendedPlanId,
      candidates: publicSet.candidates.length,
      rejected: publicSet.rejected.length,
      confidence,
    } as object,
  };

  const runStatus: "failed" | "review_required" | "complete" =
    status === "failed" ? "failed" : status === "review_required" ? "review_required" : "complete";
  const modelVersions = { core: PLAN_ENGINE_VERSION, llm: args.llmMeta } as object;

  // One transaction for run + recommendation + analysis + audit row: a crash
  // mid-sequence used to leave a Recommendation with reviewStatus="pending"
  // and no PlanningAnalysis — a ghost review that surfaced in the queue but
  // could never be decided (the only decision endpoint keys on analysis id).
  const planningAnalysis = await prisma.$transaction(async (tx) => {
    let analysisRowId: string;
    if (args.target) {
      // Complete the pre-created running row in place.
      await tx.analysisRun.update({
        where: { id: args.target.analysisRunId },
        data: { status: runStatus, modelVersions, completedAt: now },
      });
      await tx.recommendation.create({
        data: { analysisRunId: args.target.analysisRunId, ...recommendationColumns },
      });
      const updated = await tx.planningAnalysis.update({
        where: { id: args.target.analysisId },
        data: resultColumns,
      });
      analysisRowId = updated.id;
    } else {
      const run = await tx.analysisRun.create({
        data: {
          companyId: user.companyId,
          initiatedById: user.id,
          mode: "project_level",
          status: runStatus,
          modelVersions,
          completedAt: now,
        },
      });
      await tx.recommendation.create({
        data: { analysisRunId: run.id, ...recommendationColumns },
      });
      const created = await tx.planningAnalysis.create({
        data: {
          companyId: user.companyId,
          initiatedById: user.id,
          analysisRunId: run.id,
          parentId: args.parentId,
          ...resultColumns,
        },
      });
      analysisRowId = created.id;
    }

    await writeAuditLog(
      {
        companyId: user.companyId,
        actorId: user.id,
        eventType: args.parentId ? "plan.recomputed" : "planning_analysis.created",
        targetId: analysisRowId,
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

    return tx.planningAnalysis.findUniqueOrThrow({ where: { id: analysisRowId } });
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
    capacityContext: capacityContextFrom(args.normalizedInputs.policy),
    inputsUsed: inputsUsedFrom(args.normalizedInputs),
    latestReviewDecision: null,
    questions: args.questions,
    answers: args.answers,
    progress: null,
    error: null,
    rawInput: args.rawInput ?? undefined,
    itemTitles: args.normalizedInputs.itemTitles,
    sensitivityFindings: args.normalizedInputs.sensitivityFindings,
  };
}

function buildExplanation(set: ReturnType<typeof toPublicScenarioSet>, context: CompanyContext): string {
  if (!set.recommendedPlanId) {
    return "No plan satisfies the hard constraints for this input. See the blocked plans for exactly which constraint binds.";
  }
  const recommended = set.candidates.find((c) => c.id === set.recommendedPlanId);
  if (!recommended) return "Recommendation unavailable.";
  const parts = [
    `Recommended: ${recommended.label}.`,
    `Expected cost $${recommended.cost.total.expected} (range $${recommended.cost.total.optimistic}-$${recommended.cost.total.pessimistic}),`,
    `expected duration ${recommended.durationWeeks.expected} weeks (range ${recommended.durationWeeks.optimistic}-${recommended.durationWeeks.pessimistic}).`,
    `Risk ${recommended.risk}, confidence ${recommended.confidence}.`,
  ];
  if (set.recommendationBasis === "over_targets" && recommended.targetOverages) {
    for (const overage of recommended.targetOverages) {
      parts.push(
        overage.target === "budget"
          ? `Exceeds the $${overage.limitValue} budget target by $${overage.overBy} (${Math.round(overage.overPct * 100)}%).`
          : `Exceeds the ${overage.limitValue}-week deadline target by ${overage.overBy} weeks (${Math.round(overage.overPct * 100)}%).`,
      );
    }
  }
  if (context.missingFacts.length > 0) {
    parts.push(`${context.missingFacts.length} context fact(s) are missing; answers to the planning questions would tighten these ranges.`);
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

/**
 * Every editable input a version actually ran on, read back off the stored
 * inputs the engines were handed.
 *
 * This is what "current" has to mean in the edit panel. The panel had no
 * read-side source for scope or AI availability at all, so it printed its
 * own first option as "(current)" — "Full scope (current)" on a 70%-scope
 * analysis, "Available (current)" on an all-human one (evaluator P1).
 */
function inputsUsedFrom(
  normalized:
    | {
        policy?: Partial<PolicyContext>;
        profiles?: ResourceProfile[];
        scopeLadder?: number[];
      }
    | null
    | undefined,
): AnalysisResponse["inputsUsed"] {
  const policy = normalized?.policy;
  if (!policy) return null;
  const profiles = normalized?.profiles ?? [];
  const configured = hasAiProfile(profiles);
  return {
    budgetUsd: policy.budgetUsd ?? null,
    deadlineWeeks: policy.deadlineWeeks ?? null,
    riskTolerance: policy.riskTolerance ?? "medium",
    scopePct: declaredScopePct(normalized?.scopeLadder),
    scopeDeclared: (normalized?.scopeLadder?.length ?? 0) > 0,
    aiToolingAvailable: policy.aiToolingAvailable ?? configured,
    aiToolingConfigured: configured,
    reviewCapacityHoursPerWeek:
      policy.reviewCapacityDeclared === false
        ? null
        : (policy.reviewerHoursPerWeekAvailable ?? null),
  };
}

/** Capacity facts the engines enforced, for edit prefill + consistent UI. */
function capacityContextFrom(
  policy: Partial<PolicyContext> | undefined,
): AnalysisResponse["capacityContext"] {
  if (!policy || policy.reviewerHoursPerWeekAvailable === undefined) return null;
  return {
    reviewerHoursPerWeekAvailable: policy.reviewerHoursPerWeekAvailable,
    reviewCapacityDeclared: policy.reviewCapacityDeclared ?? true,
    mentorHoursPerWeekAvailable: policy.mentorHoursPerWeekAvailable ?? 0,
    maxSupportedInterns: policy.maxSupportedInterns ?? 0,
    internLimitReason: policy.internLimitReason,
  };
}

/**
 * Reads a nullable Json lifecycle column defensively: SQL NULL, JSON null,
 * and `{}` (a write-side sentinel that lost identity through a bundler)
 * all mean "absent".
 */
function lifecycleJson<T>(value: unknown): T | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "object" && Object.keys(value as object).length === 0) return null;
  return value as T;
}

function isStaleRunning(row: { status: string; progressJson?: unknown }): boolean {
  if (row.status !== "running") return false;
  const progress = lifecycleJson<AnalysisProgress>(row.progressJson);
  if (!progress?.updatedAt) return true;
  return Date.now() - new Date(progress.updatedAt).getTime() > RUNNING_STALE_MS;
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
  questionsJson?: unknown;
  answersJson?: unknown;
  progressJson?: unknown;
  errorJson?: unknown;
  rawInputJson?: unknown;
  createdAt: Date;
  analysisRun: {
    recommendation: {
      requiresHumanReview: boolean;
      reviewStatus: string;
      reviewDecisions?: AnalysisReadReviewDecision[];
    } | null;
  };
}): AnalysisResponse {
  const inProgress = row.status === "running";
  const errored = row.status === "error";
  // A running row whose heartbeat stopped (server restart mid-run) is
  // surfaced as an interrupted, retryable error — never a forever-spinner.
  const stale = isStaleRunning(row);

  const context = row.contextSnapshotJson as CompanyContext;
  const latestDecision = row.analysisRun.recommendation?.reviewDecisions?.[0] ?? null;
  // Evidence derives from stored state, so re-reads (and analyses created
  // before the field existed) get the same deterministic summary. Running
  // and errored rows have no stored inputs yet — no evidence.
  const evidence = inProgress || errored ? undefined : deriveEvidenceFromStored(row);
  return {
    evidence,
    id: row.id,
    goal: row.goal,
    status: stale ? "error" : (row.status as AnalysisResponse["status"]),
    scenarioSet: row.scenarioSetJson as AnalysisResponse["scenarioSet"],
    sensitivity: row.sensitivityJson as AnalysisResponse["sensitivity"],
    clarifications: row.clarificationsJson as AnalysisResponse["clarifications"],
    assumptions: row.assumptionsJson as AnalysisResponse["assumptions"],
    warnings: row.warningsJson as string[],
    confidence: row.confidence,
    completenessScore: row.completenessScore,
    contextSnapshotAt: inProgress || errored ? row.createdAt.toISOString() : context.updatedAt,
    pricingFetchedAt: row.pricingFetchedAt?.toISOString() ?? null,
    includedDataCategories: row.includedDataCategoriesJson as string[],
    requiresHumanReview: row.analysisRun.recommendation?.requiresHumanReview ?? (!inProgress && !errored),
    reviewStatus: (row.analysisRun.recommendation?.reviewStatus ??
      (inProgress || errored ? "not_required" : "pending")) as AnalysisResponse["reviewStatus"],
    createdAt: row.createdAt.toISOString(),
    parentId: row.parentId,
    overrides: (row.overridesJson ?? null) as AnalysisResponse["overrides"],
    constraints: effectiveConstraints(
      (row.normalizedInputsJson as { policy?: Partial<PolicyContext> } | null)?.policy,
    ),
    capacityContext: capacityContextFrom(
      (row.normalizedInputsJson as { policy?: Partial<PolicyContext> } | null)?.policy,
    ),
    inputsUsed:
      inProgress || errored
        ? null
        : inputsUsedFrom(
            row.normalizedInputsJson as Parameters<typeof inputsUsedFrom>[0],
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
    questions: (row.questionsJson ?? []) as AnalysisResponse["questions"],
    answers: (row.answersJson ?? []) as AnalysisResponse["answers"],
    rawInput: row.rawInputJson ?? undefined,
    itemTitles:
      (row.normalizedInputsJson as { itemTitles?: Record<string, string> } | null)?.itemTitles ??
      undefined,
    sensitivityFindings:
      (row.normalizedInputsJson as { sensitivityFindings?: AnalysisResponse["sensitivityFindings"] } | null)
        ?.sensitivityFindings ?? undefined,
    progress: stale ? null : (lifecycleJson<NonNullable<AnalysisResponse["progress"]>>(row.progressJson) as AnalysisResponse["progress"]),
    error: stale
      ? {
          code: "INTERRUPTED",
          message:
            "This analysis was interrupted before it finished (for example by a server restart). Your input is saved — retry to run it again.",
          retryable: true,
          occurredAt: new Date().toISOString(),
        }
      : (lifecycleJson<NonNullable<AnalysisResponse["error"]>>(row.errorJson) as AnalysisResponse["error"]),
  };
}
