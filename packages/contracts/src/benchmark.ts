/**
 * THE BENCHMARK EXECUTION RECORD — ground truth for the AI-cost forecast.
 *
 * ===========================================================================
 * WHY THIS EXISTS
 * ===========================================================================
 *
 * ARCHITECT forecasts AI token consumption. That forecast has never been
 * compared against a real bill. Every fixture in the evaluation corpus is
 * synthetic and hand-authored, and the accuracy framework correctly refuses
 * to emit an accuracy claim because of it (`ai-accuracy/fixtures.ts`, and
 * §11 of docs/review/2026-08-03-layer1-calibration/report.md). More
 * formula-tuning against those fixtures cannot close that gap — only an
 * independently measured execution can.
 *
 * This file is the shape such a measurement has to take. It is a RECORD
 * FORMAT, not a measurement: nothing here produces a number, and nothing
 * here may be filled in with a plausible-looking invention.
 *
 * ===========================================================================
 * THE THREE STRUCTURAL GUARANTEES
 * ===========================================================================
 *
 * 1. SYNTHETIC IS A FIELD, NOT A CONVENTION.
 *    `evidenceClass` is required, has no default, and is checked. A record
 *    authored by hand is `synthetic_fixture` and must carry a
 *    `syntheticNote` saying so in its own payload; a record whose numbers
 *    were measured is `measured` and may NOT carry that note. Nothing
 *    downstream has to know a naming convention, read a directory name, or
 *    trust a comment to tell the two apart — `isBenchmarkEvidence()` is one
 *    field comparison, and a mislabelled record fails validation rather than
 *    quietly becoming evidence.
 *
 * 2. THE FORECAST CANNOT BE CONTAMINATED BY THE OUTCOME.
 *    Everything under `preExecution` is, by name and by contract, captured
 *    BEFORE the run. `forecast.generatedBeforeExecution` is `z.literal(true)`
 *    — there is no way to spell a record whose forecast was produced after
 *    the fact, so a "forecast" that is really hindsight cannot be stored in
 *    this format at all. `forecast.inputsDigest` and
 *    `preExecution.manifestDigest` let a re-run prove it forecast the same
 *    thing rather than asserting it.
 *
 * 3. A RECORD CANNOT CLAIM A SOURCE IT HAS NO DATA FOR.
 *    Every measurement declares where it came from. The six required core
 *    measurements share `outcome.source`; any optional detail group may
 *    override it through `outcome.sourceByField`. An override naming a group
 *    the record does not carry is a validation ERROR, because "our telemetry
 *    gave us tool-call counts" written next to no tool-call counts is
 *    exactly the kind of claim this schema exists to prevent.
 *
 * ===========================================================================
 * THE MINIMUM USEFUL RECORD
 * ===========================================================================
 *
 * Detailed fields are OPTIONAL, and that is deliberate: the first real
 * record will come from someone reading a provider console and a stopwatch,
 * not from a fully instrumented agent fleet. A record is accepted carrying
 * only `BENCHMARK_MINIMUM_MEASURED_FIELDS`:
 *
 *   actual total tokens, actual AI cost, actual active agent-hours,
 *   actual duration, completed scope, and the data source.
 *
 * Absent stays absent. No optional field is ever defaulted to a benchmark
 * value, because a defaulted benchmark reads as a measurement two files
 * later.
 *
 * ===========================================================================
 * WHAT IS DELIBERATELY NOT HERE
 * ===========================================================================
 *
 * There is no per-person, per-seat or per-author field anywhere in this
 * file, and none may be added — the same rule `ai-usage-actuals.ts` holds.
 * These records calibrate forecasts; they do not meter individuals.
 *
 * `repositorySignals` carries COUNTS ONLY. There is no field for a file
 * path, an identifier, a dependency name or a line of source, so a
 * conforming producer cannot leak one — the same policy guarantee, and the
 * same enforcement mechanism (the type), as
 * `@cba/integrations`'s repository extractor.
 */
import { z } from "zod";

import { AgentExecutionEnvelopeSchema } from "./agent-run";
import { TripletSchema } from "./common";
import { ProviderExecutionSchema } from "./provider-usage";
import {
  BenchmarkEvidenceClassSchema,
  BenchmarkEvidenceTierSchema,
  BenchmarkMeasurementSourceSchema,
  evidenceTierAgreesWithClass,
} from "./evidence";

export {
  BenchmarkEvidenceClassSchema,
  BenchmarkEvidenceTierSchema,
  BenchmarkMeasurementSourceSchema,
} from "./evidence";
export type {
  BenchmarkEvidenceClass,
  BenchmarkEvidenceTier,
  BenchmarkMeasurementSource,
} from "./evidence";

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

const SLUG = /^[a-z0-9][a-z0-9._-]*$/;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const COMMIT_SHA = /^[0-9a-f]{7,40}$/;

const slug = z.string().min(1).max(120).regex(SLUG, "expected a lowercase slug");
const isoDay = z.string().regex(ISO_DAY, "expected YYYY-MM-DD");
/**
 * Timestamps are STRINGS supplied by the caller, never read from a clock by
 * anything that produces one of these records. The harness that writes them
 * is required to be deterministic (see `packages/evals/src/benchmark`), and a
 * record whose content changed between two identical runs could not be
 * compared with itself.
 */
const timestamp = z.string().min(4).max(40);
const count = z.number().int().nonnegative();
const tokenCount = z.number().finite().nonnegative();
const usd = z.number().finite().nonnegative();
const hours = z.number().finite().nonnegative();
const fraction = z.number().finite().min(0).max(1);

/** Relative tolerance when a breakdown is reconciled against its total. */
const RECONCILE_TOLERANCE = 0.01;

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

/**
 * Repository size class for the benchmark corpus. Three buckets, not the
 * five of `RepositoryScaleClass` in @cba/core: the benchmark's job is to
 * cover a spread of codebase sizes, and a class the corpus has no repository
 * for would be a slot that looks filled and is not.
 */
export const BenchmarkRepositoryClassSchema = z.enum(["small", "medium", "large"]);
export type BenchmarkRepositoryClass = z.infer<typeof BenchmarkRepositoryClassSchema>;

/**
 * The task types the harness must cover. An enum rather than a free string:
 * unlike the accuracy framework's `ProjectType` (which must accept shapes
 * real telemetry will invent), this list is a COVERAGE OBLIGATION — the
 * harness asserts that every one of these has at least one task, and a free
 * string would make that assertion unwritable.
 */
export const BenchmarkTaskTypeSchema = z.enum([
  "bug_fix",
  "ui_feature",
  "backend_feature",
  "api_integration",
  "database_migration",
  "test_expansion",
  "refactor",
  "multi_service_feature",
]);
export type BenchmarkTaskType = z.infer<typeof BenchmarkTaskTypeSchema>;

/** Task class, on the same three bands the estimator's complexity uses. */
export const BenchmarkTaskComplexitySchema = z.enum(["simple", "medium", "complex"]);
export type BenchmarkTaskComplexity = z.infer<typeof BenchmarkTaskComplexitySchema>;

/*
 * `BenchmarkMeasurementSourceSchema` (where a number was read from),
 * `BenchmarkEvidenceClassSchema` (guarantee 1: whether it was measured at all)
 * and `BenchmarkEvidenceTierSchema` (whose execution produced it) live in
 * `evidence.ts` and are re-exported above. They are shared with `agent-run.ts`,
 * which describes how a record is OBTAINED and therefore cannot import this
 * file without a cycle.
 */

/**
 * Optional measurement groups, by name. This list is the vocabulary of
 * `outcome.sourceByField`, and it is what makes guarantee 3 enforceable: a
 * per-field source claim is checked against whether the named group is
 * actually present on the record.
 */
export const BENCHMARK_DETAIL_GROUPS = [
  "tokensByType",
  "tokensByModel",
  "concurrency",
  "attempts",
  "toolCalls",
  "testActivity",
  "cache",
  "costDetail",
  "durationDetail",
  "reviewDetail",
  "scopeDetail",
  "success",
] as const;
export type BenchmarkDetailGroup = (typeof BENCHMARK_DETAIL_GROUPS)[number];

/**
 * The fields a record must carry to be worth storing at all. Exported so the
 * suite asserts the minimum from one place rather than restating it.
 */
export const BENCHMARK_MINIMUM_MEASURED_FIELDS = [
  "actualTotalTokens",
  "actualAiCostUsd",
  "actualActiveAgentHours",
  "actualDurationHours",
  "completedScopeFraction",
  "source",
] as const;

// ---------------------------------------------------------------------------
// Pre-execution: the repository
// ---------------------------------------------------------------------------

/**
 * Which checkout the run happened against.
 *
 * `commitSha` is NULLABLE and that nullability is load-bearing: a benchmark
 * repository slot exists in the catalog before anyone has pinned it, and the
 * honest representation of "not pinned yet" is null rather than a plausible
 * forty hex characters. A `measured` record is REQUIRED to have it pinned
 * (see the record's cross-checks) — an unreproducible measurement is an
 * anecdote.
 */
export const BenchmarkRepositoryRefSchema = z
  .object({
    id: slug,
    name: z.string().min(1).max(200),
    url: z.string().url(),
    commitSha: z.string().regex(COMMIT_SHA, "expected a hex commit sha").nullable(),
    sizeClass: BenchmarkRepositoryClassSchema,
    /**
     * `intended` — the class the catalog slot is FOR; nobody has scanned it.
     * `scanned` — the class a repository scan actually produced.
     * Without this, an intended class reads as a measured one.
     */
    sizeClassProvenance: z.enum(["intended", "scanned"]),
    license: z.string().max(120).optional(),
    primaryLanguage: z.string().max(60).optional(),
  })
  .strict();
export type BenchmarkRepositoryRef = z.infer<typeof BenchmarkRepositoryRefSchema>;

/**
 * Aggregate repository metadata. COUNTS ONLY — see the module header.
 *
 * Structurally a superset of what `@cba/integrations`'s extractor returns and
 * a subset of `RepositorySignals` in @cba/core, restated here because
 * @cba/contracts does not depend on @cba/core.
 */
export const BenchmarkRepositorySignalsSchema = z
  .object({
    /**
     * `scanned` — produced by walking a checkout.
     * `fixture` — authored. Never permitted on a `measured` record.
     * `unavailable` — nobody has scanned it, and no count may be present.
     */
    provenance: z.enum(["scanned", "fixture", "unavailable"]),
    capturedAt: isoDay.optional(),
    sourceFileCount: count.optional(),
    totalLinesOfCode: count.optional(),
    linesOfCodeByLanguage: z.record(z.string(), count).optional(),
    packageCount: count.optional(),
    deployableServiceCount: count.optional(),
    monorepo: z.boolean().optional(),
    dependencyCount: count.optional(),
    dependencyDepth: count.optional(),
    testFileCount: count.optional(),
    testCoverage: fraction.optional(),
    buildSystems: z.array(z.string().max(60)).max(40).optional(),
    changedLinesLast90Days: count.optional(),
    /**
     * Files the task is expected to touch. The one signal here that is about
     * THIS TASK rather than about the repository, and the only one that could
     * bound total consumption rather than per-loop context.
     */
    changeSurfaceFileCount: count.optional(),
    notes: z.array(z.string().max(500)).max(40).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.provenance !== "unavailable") return;
    // "Unavailable" that carries numbers is not unavailable. Catching it here
    // stops a half-filled scan from being read as a complete one.
    const numeric: Array<keyof typeof value> = [
      "sourceFileCount",
      "totalLinesOfCode",
      "packageCount",
      "deployableServiceCount",
      "dependencyCount",
      "dependencyDepth",
      "testFileCount",
      "testCoverage",
      "changedLinesLast90Days",
      "changeSurfaceFileCount",
    ];
    for (const key of numeric) {
      if (value[key] !== undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `provenance is "unavailable" but ${String(key)} carries a number; drop the number or state a real provenance`,
        });
      }
    }
  });
export type BenchmarkRepositorySignals = z.infer<typeof BenchmarkRepositorySignalsSchema>;

// ---------------------------------------------------------------------------
// Pre-execution: the task
// ---------------------------------------------------------------------------

export const BenchmarkBacklogItemSchema = z
  .object({
    id: slug,
    summary: z.string().min(1).max(600),
    /** Human-equivalent effort. Absent means nobody estimated it. */
    estimatedEffortHours: z.number().finite().positive().optional(),
    aiSuitability: fraction.optional(),
    reviewIntensity: fraction.optional(),
    category: z.string().max(60).optional(),
    dependsOn: z.array(slug).max(50).optional(),
  })
  .strict();
export type BenchmarkBacklogItem = z.infer<typeof BenchmarkBacklogItemSchema>;

/**
 * The change surface a task is EXPECTED to touch, expressed as globs.
 *
 * Globs are an INPUT to the repository extractor, which returns a COUNT — the
 * count is what a record stores. `basis` is required because an author's
 * guess at the change surface and the surface measured from a merged PR are
 * different kinds of claim, and only the second one can validate a forecast.
 */
export const BenchmarkChangeSurfaceSpecSchema = z
  .object({
    includeGlobs: z.array(z.string().min(1).max(200)).min(1).max(64),
    excludeGlobs: z.array(z.string().min(1).max(200)).max(64).optional(),
    basis: z.enum(["task_author", "issue_linked_paths", "measured_from_merged_pr"]),
  })
  .strict();
export type BenchmarkChangeSurfaceSpec = z.infer<typeof BenchmarkChangeSurfaceSpecSchema>;

export const BenchmarkTaskSpecSchema = z
  .object({
    id: slug,
    type: BenchmarkTaskTypeSchema,
    complexity: BenchmarkTaskComplexitySchema,
    title: z.string().min(1).max(200),
    /** The instruction handed to the agent, verbatim. Part of reproducibility. */
    statement: z.string().min(1).max(8000),
    acceptanceCriteria: z.array(z.string().min(1).max(600)).min(1).max(40),
    expectedChangeSurface: BenchmarkChangeSurfaceSpecSchema.optional(),
    backlog: z.array(BenchmarkBacklogItemSchema).min(1).max(200),
    /** Human-equivalent effort for the whole task, when someone estimated it. */
    humanEquivalentEffortHours: z.number().finite().positive().optional(),
  })
  .strict();
export type BenchmarkTaskSpec = z.infer<typeof BenchmarkTaskSpecSchema>;

// ---------------------------------------------------------------------------
// Pre-execution: configuration and the frozen forecast
// ---------------------------------------------------------------------------

/**
 * Agent and model configuration.
 *
 * `configDigest` is what "identical agent configuration across comparable
 * runs" is CHECKED on. Comparing configurations field by field at every call
 * site guarantees that one added field is silently excluded from the
 * comparison the day it lands; a digest over the whole configuration cannot
 * be under-inclusive that way.
 */
export const BenchmarkAgentConfigSchema = z
  .object({
    agentId: z.string().min(1).max(120),
    agentVersion: z.string().min(1).max(60),
    modelId: z.string().min(1).max(120),
    maxConcurrentAgents: z.number().int().min(1).max(1000),
    toolsEnabled: z.array(z.string().min(1).max(60)).max(100),
    promptCachingEnabled: z.boolean(),
    extendedThinking: z.boolean().optional(),
    maxTokensPerRequest: z.number().int().positive().optional(),
    temperature: z.number().finite().min(0).max(2).optional(),
    /** Digest of the system prompt, so prompt drift is visible without storing it. */
    systemPromptDigest: z.string().min(8).max(128).optional(),
    configDigest: z.string().min(8).max(128),
  })
  .strict();
export type BenchmarkAgentConfig = z.infer<typeof BenchmarkAgentConfigSchema>;

export const BenchmarkExecutionStrategySchema = z
  .object({
    /** Composition template the forecast was made under (e.g. "ai_heavy"). */
    templateId: z.string().min(1).max(60),
    plannedAgents: z.number().int().min(1).max(1000),
    /**
     * Elapsed working days the task was planned to take.
     *
     * Required, and recorded on every record, because it is a forecast INPUT
     * that a reader would otherwise have to reconstruct from a harness
     * constant. A number the forecast depends on and the record does not
     * carry is a number nobody can check.
     */
    plannedDurationDays: z.number().finite().positive().max(3650),
    /** How many times this same task is to be executed, in total. */
    plannedRepetitions: z.number().int().min(1).max(100),
    /** Which repetition THIS record is (1-based). */
    repetitionIndex: z.number().int().min(1).max(100),
    humanInLoop: z.boolean(),
    reviewPolicy: z.enum(["none", "tests_only", "human_review", "tests_and_human_review"]),
    environment: z.enum(["local_container", "ci_runner", "hosted_sandbox", "unspecified"]),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.repetitionIndex > value.plannedRepetitions) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["repetitionIndex"],
        message: `repetitionIndex ${value.repetitionIndex} exceeds plannedRepetitions ${value.plannedRepetitions}`,
      });
    }
  });
export type BenchmarkExecutionStrategy = z.infer<typeof BenchmarkExecutionStrategySchema>;

export const BenchmarkForecastAssumptionSchema = z
  .object({
    text: z.string().min(1).max(1000),
    source: z.string().min(1).max(60),
  })
  .strict();

/**
 * The forecast, frozen before execution.
 *
 * `generatedBeforeExecution: z.literal(true)` is guarantee 2 in the module
 * header, spelled as a type. There is no way to write a record whose forecast
 * was produced after the outcome was known.
 */
export const BenchmarkForecastSchema = z
  .object({
    engineId: z.string().min(1).max(120),
    engineVersion: z.string().min(1).max(60),
    generatedBeforeExecution: z.literal(true),
    totalTokens: TripletSchema,
    costUsd: TripletSchema,
    agentHours: TripletSchema,
    loops: TripletSchema,
    aiItemCount: count,
    durationDays: TripletSchema.optional(),
    validationStatus: z.enum(["passed", "revised", "unresolved"]),
    assumptions: z.array(BenchmarkForecastAssumptionSchema).max(100).optional(),
    /**
     * Digest over the forecast's INPUTS. Two runs that claim to have used the
     * same forecast can be checked rather than believed.
     */
    inputsDigest: z.string().min(8).max(128),
  })
  .strict();
export type BenchmarkForecast = z.infer<typeof BenchmarkForecastSchema>;

/**
 * Everything captured BEFORE the run. If a fact is not in here, it was not
 * known at forecast time and may never be fed to the forecast.
 */
export const BenchmarkPreExecutionSchema = z
  .object({
    capturedAt: timestamp,
    projectDescription: z.string().min(1).max(4000),
    repository: BenchmarkRepositoryRefSchema,
    repositorySignals: BenchmarkRepositorySignalsSchema,
    /** Project class. Cross-checked against `repository.sizeClass`. */
    projectClass: BenchmarkRepositoryClassSchema,
    task: BenchmarkTaskSpecSchema,
    forecast: BenchmarkForecastSchema,
    agentConfig: BenchmarkAgentConfigSchema,
    executionStrategy: BenchmarkExecutionStrategySchema,
    /** Digest of the manifest all of the above came from. */
    manifestDigest: z.string().min(8).max(128),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.projectClass !== value.repository.sizeClass) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["projectClass"],
        message: `projectClass "${value.projectClass}" contradicts repository.sizeClass "${value.repository.sizeClass}"`,
      });
    }
  });
export type BenchmarkPreExecution = z.infer<typeof BenchmarkPreExecutionSchema>;

// ---------------------------------------------------------------------------
// Measured outcome
// ---------------------------------------------------------------------------

/** Billed tokens by type — the vocabulary the three-layer estimator uses. */
export const BenchmarkTokensByTypeSchema = z
  .object({
    uncachedInput: tokenCount.optional(),
    cachedRead: tokenCount.optional(),
    cacheWrite: tokenCount.optional(),
    tool: tokenCount.optional(),
    output: tokenCount.optional(),
  })
  .strict();
export type BenchmarkTokensByType = z.infer<typeof BenchmarkTokensByTypeSchema>;

export const BenchmarkTokensByModelSchema = z
  .object({
    modelId: z.string().min(1).max(120),
    totalTokens: tokenCount,
    byType: BenchmarkTokensByTypeSchema.optional(),
    costUsd: usd.optional(),
  })
  .strict();
export type BenchmarkTokensByModel = z.infer<typeof BenchmarkTokensByModelSchema>;

export const BenchmarkConcurrencySchema = z
  .object({
    peakConcurrentAgents: z.number().int().min(1).max(10_000),
    meanConcurrentAgents: z.number().finite().positive().optional(),
  })
  .strict();

export const BenchmarkAttemptsSchema = z
  .object({
    /** Every attempt at the task, successful or not. At least one happened. */
    totalAttempts: z.number().int().min(1).max(100_000),
    retriedAttempts: count.optional(),
    failedAttempts: count.optional(),
  })
  .strict();

export const BenchmarkToolCallsSchema = z
  .object({
    total: count,
    /** Tool NAMES are fine here: these are the harness's own tools, not customer data. */
    byTool: z.record(z.string().max(60), count).optional(),
  })
  .strict();

export const BenchmarkTestActivitySchema = z
  .object({
    testRunsExecuted: count.optional(),
    testsAdded: count.optional(),
    testsPassingAtEnd: count.optional(),
    testsFailingAtEnd: count.optional(),
    /**
     * Tokens of test output the agent read back. Its own field because test
     * output is a token sink the estimator models separately from tool
     * traffic, and lumping it in makes that term impossible to check.
     */
    testOutputTokensIngested: tokenCount.optional(),
  })
  .strict();

export const BenchmarkCacheUsageSchema = z
  .object({
    cacheReadTokens: tokenCount.optional(),
    cacheWriteTokens: tokenCount.optional(),
    cacheHitRate: fraction.optional(),
  })
  .strict();

export const BenchmarkCostDetailSchema = z
  .object({
    providerInvoiceUsd: usd.optional(),
    internalComputeUsd: usd.optional(),
    subscriptionAllocatedUsd: usd.optional(),
    /**
     * `subscription_notional` (additive, 2026-08-17): the run billed a
     * claude.ai subscription, so the dollar figure is composition x rate
     * card — a NOTIONAL value for cross-regime comparison, with a marginal
     * invoice of ~zero. It must never be read as money the run cost anybody.
     */
    costBasis: z
      .enum(["provider_billed", "internal_compute_rate", "blended", "subscription_notional"])
      .optional(),
  })
  .strict();

export const BenchmarkDurationDetailSchema = z
  .object({
    wallClockHours: hours.optional(),
    activeWorkingDays: z.number().finite().nonnegative().optional(),
    startedAt: timestamp.optional(),
    finishedAt: timestamp.optional(),
  })
  .strict();

export const BenchmarkReviewDetailSchema = z
  .object({
    humanReviewHours: hours.optional(),
    reworkHours: hours.optional(),
    reviewCycles: count.optional(),
    changesRequested: count.optional(),
  })
  .strict();

export const BenchmarkScopeDetailSchema = z
  .object({
    itemsPlanned: count.optional(),
    itemsCompleted: count.optional(),
    itemsDeferred: count.optional(),
    acceptanceCriteriaMet: count.optional(),
    acceptanceCriteriaTotal: count.optional(),
  })
  .strict();

export const BenchmarkSuccessSchema = z
  .object({
    taskCompleted: z.boolean(),
    /**
     * HOW that was decided. `not_verified` is a permitted answer and is the
     * honest one when a human eyeballed a diff — a success claim with no
     * stated verification is worth less than one that admits it has none.
     */
    verifiedBy: z.enum([
      "tests_passing",
      "acceptance_criteria",
      "human_review",
      "not_verified",
    ]),
  })
  .strict();

/**
 * The measured outcome.
 *
 * Kept as a PLAIN object (no `.superRefine` here) because
 * `z.discriminatedUnion` rejects options wrapped in effects. The cross-field
 * checks live in `checkMeasuredOutcome` and are applied by BOTH the
 * standalone `BenchmarkMeasuredOutcomeSchema` and the full record — one
 * implementation, two entry points, so they cannot drift.
 */
const benchmarkMeasuredOutcomeObject = z
  .object({
    status: z.literal("measured"),

    // ---- THE MINIMUM (see BENCHMARK_MINIMUM_MEASURED_FIELDS) ----
    /** Every billed token the task consumed, all models, all types. */
    actualTotalTokens: tokenCount,
    /** Actual AI cost: provider spend, internal compute, or both. */
    actualAiCostUsd: usd,
    /** ACTIVE agent-hours — agents running, not calendar hours. */
    actualActiveAgentHours: hours,
    /** Elapsed project duration in hours. */
    actualDurationHours: hours,
    /** How much of the intended scope was delivered, 0-1. */
    completedScopeFraction: fraction,
    /** Source of the five measurements above. */
    source: BenchmarkMeasurementSourceSchema,

    // ---- optional detail; absent stays absent ----
    tokensByType: BenchmarkTokensByTypeSchema.optional(),
    tokensByModel: z.array(BenchmarkTokensByModelSchema).min(1).max(50).optional(),
    concurrency: BenchmarkConcurrencySchema.optional(),
    attempts: BenchmarkAttemptsSchema.optional(),
    toolCalls: BenchmarkToolCallsSchema.optional(),
    testActivity: BenchmarkTestActivitySchema.optional(),
    cache: BenchmarkCacheUsageSchema.optional(),
    costDetail: BenchmarkCostDetailSchema.optional(),
    durationDetail: BenchmarkDurationDetailSchema.optional(),
    reviewDetail: BenchmarkReviewDetailSchema.optional(),
    scopeDetail: BenchmarkScopeDetailSchema.optional(),
    success: BenchmarkSuccessSchema.optional(),

    /**
     * Per-group source attribution. Keys must name a group in
     * `BENCHMARK_DETAIL_GROUPS` that the record ACTUALLY CARRIES; groups with
     * no entry here inherit `source`.
     */
    sourceByField: z.record(z.string(), BenchmarkMeasurementSourceSchema).optional(),
    measurementNotes: z.array(z.string().max(1000)).max(40).optional(),

    /**
     * WHO ran it and what their own numbers looked like, in a shape another
     * provider's execution of the same task can be laid beside.
     *
     * Deliberately NOT one of `BENCHMARK_DETAIL_GROUPS`: those are optional
     * detail on a measurement whose source is declared once at the top, and
     * this is a self-describing block that names its own provider, its own
     * model version, its own raw token categories and its own measurement
     * source. Optional because a record transcribed by a human from a console
     * has no such block and must not have to invent one.
     */
    providerExecution: ProviderExecutionSchema.optional(),
  })
  .strict();

/** Which optional groups a measured outcome actually carries. */
export function benchmarkDetailGroupsPresent(
  outcome: z.infer<typeof benchmarkMeasuredOutcomeObject>,
): BenchmarkDetailGroup[] {
  return BENCHMARK_DETAIL_GROUPS.filter((group) => {
    const value = (outcome as Record<string, unknown>)[group];
    if (value === undefined || value === null) return false;
    return !(Array.isArray(value) && value.length === 0);
  });
}

/** Sum of the token-type parts that are present, or null when none are. */
function tokensByTypeSum(byType: BenchmarkTokensByType | undefined): {
  sum: number;
  complete: boolean;
} | null {
  if (!byType) return null;
  const keys = ["uncachedInput", "cachedRead", "cacheWrite", "tool", "output"] as const;
  const parts = keys
    .map((k) => byType[k])
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  if (parts.length === 0) return null;
  return { sum: parts.reduce((a, b) => a + b, 0), complete: parts.length === keys.length };
}

/**
 * Cross-field checks for a measured outcome.
 *
 * Two families, both about the same failure: a record that contradicts itself
 * is worse than a record with gaps, because the contradiction is invisible by
 * the time it reaches a calibration median.
 *
 * 1. SOURCE HONESTY — a per-group source claim must name a group that is
 *    present (guarantee 3).
 * 2. ARITHMETIC — a breakdown may fall short of its total (partial data is
 *    normal) but may never exceed it, and a COMPLETE breakdown must
 *    reconcile. A unit error is the most common way a first real record goes
 *    wrong, and it is caught here rather than three files downstream.
 */
export function checkMeasuredOutcome(
  value: z.infer<typeof benchmarkMeasuredOutcomeObject>,
  ctx: z.RefinementCtx,
  basePath: (string | number)[] = [],
): void {
  const at = (...rest: (string | number)[]) => [...basePath, ...rest];
  const issue = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

  // ---- 1. Source honesty -------------------------------------------------
  const present = new Set<string>(benchmarkDetailGroupsPresent(value));
  for (const [key, claimed] of Object.entries(value.sourceByField ?? {})) {
    if (!(BENCHMARK_DETAIL_GROUPS as readonly string[]).includes(key)) {
      issue(
        at("sourceByField", key),
        `"${key}" is not a measurement group; expected one of ${BENCHMARK_DETAIL_GROUPS.join(", ")}`,
      );
      continue;
    }
    if (!present.has(key)) {
      issue(
        at("sourceByField", key),
        `claims ${claimed} as the source of "${key}" but the record carries no ${key}; record the data or drop the claim`,
      );
    }
  }

  // ---- 2. Arithmetic -----------------------------------------------------
  const total = value.actualTotalTokens;
  const tokenTolerance = Math.max(1, total * RECONCILE_TOLERANCE);

  // The provider block and the headline total describe the same execution. If
  // they disagree, one of them is about a different run — and the comparison
  // chart reads the provider block while the calibration reads the headline,
  // so the two would silently tell different stories.
  if (
    value.providerExecution &&
    Math.abs(value.providerExecution.usage.totalTokens - total) > tokenTolerance
  ) {
    issue(
      at("providerExecution", "usage", "totalTokens"),
      `providerExecution reports ${value.providerExecution.usage.totalTokens} tokens but actualTotalTokens is ${total}; the same execution cannot have two totals`,
    );
  }
  if (
    value.providerExecution &&
    Math.abs(value.providerExecution.completedScopeFraction - value.completedScopeFraction) > 0.001
  ) {
    issue(
      at("providerExecution", "completedScopeFraction"),
      `providerExecution scores ${value.providerExecution.completedScopeFraction} of scope while the outcome says ${value.completedScopeFraction}`,
    );
  }

  const byType = tokensByTypeSum(value.tokensByType);
  if (byType) {
    const bad = byType.complete
      ? Math.abs(byType.sum - total) > tokenTolerance
      : byType.sum > total + tokenTolerance;
    if (bad) {
      issue(
        at("tokensByType"),
        `tokensByType sums to ${byType.sum} which contradicts actualTotalTokens ${total}; fix one or omit one`,
      );
    }
  }

  if (value.tokensByModel && value.tokensByModel.length > 0) {
    const sum = value.tokensByModel.reduce((a, m) => a + m.totalTokens, 0);
    if (sum > total + tokenTolerance) {
      issue(
        at("tokensByModel"),
        `tokensByModel sums to ${sum} which exceeds actualTotalTokens ${total}`,
      );
    }
    const costs = value.tokensByModel
      .map((m) => m.costUsd)
      .filter((n): n is number => typeof n === "number");
    if (costs.length === value.tokensByModel.length) {
      const costSum = costs.reduce((a, b) => a + b, 0);
      if (costSum > value.actualAiCostUsd * (1 + RECONCILE_TOLERANCE) + 0.01) {
        issue(
          at("tokensByModel"),
          `per-model cost sums to ${costSum} which exceeds actualAiCostUsd ${value.actualAiCostUsd}`,
        );
      }
    }
  }

  if (value.cache && value.tokensByType) {
    const pairs: Array<[keyof typeof value.cache, keyof BenchmarkTokensByType]> = [
      ["cacheReadTokens", "cachedRead"],
      ["cacheWriteTokens", "cacheWrite"],
    ];
    for (const [cacheKey, typeKey] of pairs) {
      const a = value.cache[cacheKey];
      const b = value.tokensByType[typeKey];
      if (typeof a === "number" && typeof b === "number" && Math.abs(a - b) > tokenTolerance) {
        issue(
          at("cache", String(cacheKey)),
          `cache.${String(cacheKey)} (${a}) contradicts tokensByType.${String(typeKey)} (${b})`,
        );
      }
    }
  }

  if (value.attempts) {
    const { totalAttempts, retriedAttempts, failedAttempts } = value.attempts;
    if (retriedAttempts !== undefined && retriedAttempts > totalAttempts) {
      issue(at("attempts", "retriedAttempts"), `retriedAttempts exceeds totalAttempts`);
    }
    if (failedAttempts !== undefined && failedAttempts > totalAttempts) {
      issue(at("attempts", "failedAttempts"), `failedAttempts exceeds totalAttempts`);
    }
  }

  if (value.toolCalls?.byTool) {
    const sum = Object.values(value.toolCalls.byTool).reduce((a, b) => a + b, 0);
    if (sum > value.toolCalls.total) {
      issue(
        at("toolCalls", "byTool"),
        `byTool sums to ${sum} which exceeds toolCalls.total ${value.toolCalls.total}`,
      );
    }
  }

  if (value.costDetail) {
    const parts = [
      value.costDetail.providerInvoiceUsd,
      value.costDetail.internalComputeUsd,
      value.costDetail.subscriptionAllocatedUsd,
    ].filter((n): n is number => typeof n === "number");
    if (parts.length > 0) {
      const sum = parts.reduce((a, b) => a + b, 0);
      if (sum > value.actualAiCostUsd * (1 + RECONCILE_TOLERANCE) + 0.01) {
        issue(
          at("costDetail"),
          `cost components sum to ${sum} which exceeds actualAiCostUsd ${value.actualAiCostUsd}`,
        );
      }
    }
  }

  if (value.scopeDetail) {
    const { itemsPlanned, itemsCompleted } = value.scopeDetail;
    if (
      itemsPlanned !== undefined &&
      itemsCompleted !== undefined &&
      itemsCompleted > itemsPlanned
    ) {
      issue(at("scopeDetail", "itemsCompleted"), `itemsCompleted exceeds itemsPlanned`);
    }
    if (itemsPlanned !== undefined && itemsPlanned > 0 && itemsCompleted !== undefined) {
      const implied = itemsCompleted / itemsPlanned;
      if (Math.abs(implied - value.completedScopeFraction) > 0.05) {
        issue(
          at("completedScopeFraction"),
          `completedScopeFraction ${value.completedScopeFraction} contradicts scopeDetail ${itemsCompleted}/${itemsPlanned} (${implied.toFixed(2)})`,
        );
      }
    }
    const { acceptanceCriteriaMet, acceptanceCriteriaTotal } = value.scopeDetail;
    if (
      acceptanceCriteriaMet !== undefined &&
      acceptanceCriteriaTotal !== undefined &&
      acceptanceCriteriaMet > acceptanceCriteriaTotal
    ) {
      issue(
        at("scopeDetail", "acceptanceCriteriaMet"),
        `acceptanceCriteriaMet exceeds acceptanceCriteriaTotal`,
      );
    }
  }
}

/** Standalone measured-outcome schema, checks included. */
export const BenchmarkMeasuredOutcomeSchema = benchmarkMeasuredOutcomeObject.superRefine(
  (value, ctx) => checkMeasuredOutcome(value, ctx),
);
export type BenchmarkMeasuredOutcome = z.infer<typeof benchmarkMeasuredOutcomeObject>;

/**
 * The outcome of a run that produced no measurement.
 *
 * This is the shape the harness writes when a real execution is required and
 * has not happened. It is REQUIRED to say what it is blocked on, in the
 * record itself, so "we have not measured this yet" survives being copied
 * into a slide deck.
 */
export const BenchmarkUnavailableOutcomeSchema = z
  .object({
    status: z.literal("unavailable"),
    reason: z.string().min(1).max(2000),
    /** What a human must do to make this measurable. At least one thing. */
    blockedOn: z.array(z.string().min(1).max(600)).min(1).max(20),
    /** Sources that were attempted and yielded nothing. */
    attemptedSources: z.array(BenchmarkMeasurementSourceSchema).max(6).optional(),
  })
  .strict();
export type BenchmarkUnavailableOutcome = z.infer<typeof BenchmarkUnavailableOutcomeSchema>;

export const BenchmarkOutcomeSchema = z.discriminatedUnion("status", [
  benchmarkMeasuredOutcomeObject,
  BenchmarkUnavailableOutcomeSchema,
]);
export type BenchmarkOutcome = z.infer<typeof BenchmarkOutcomeSchema>;

// ---------------------------------------------------------------------------
// The record
// ---------------------------------------------------------------------------

export const BENCHMARK_RECORD_SCHEMA_VERSION = "1.0.0";

export const BenchmarkExecutionRecordSchema = z
  .object({
    schemaVersion: z.string().min(1).max(20),
    recordId: slug,
    /** The run this record describes. Runs are unique; records are per run. */
    runId: slug,
    /** Guarantee 1: what these numbers ARE. Required, never defaulted. */
    evidenceClass: BenchmarkEvidenceClassSchema,
    /**
     * WHOSE execution produced these numbers — the second, independent axis.
     *
     * OPTIONAL, and the optionality is deliberate rather than lazy: records
     * frozen before this field existed do not carry it, and back-filling one
     * would be asserting a tier for a run nobody classified. Absent means
     * UNCLASSIFIED, and the calibration dataset REFUSES an unclassified record
     * rather than defaulting it to the most convenient tier.
     */
    evidenceTier: BenchmarkEvidenceTierSchema.optional(),
    /**
     * Required on a synthetic record, forbidden on a measured one. A fixture
     * states that it is a fixture in its own payload, so the disclaimer
     * survives the record being copied out of this repository.
     */
    syntheticNote: z.string().min(1).max(2000).optional(),
    /**
     * The run that REPLACES this one, when this record was frozen with
     * something that turned out to be unexecutable.
     *
     * A frozen record is the integrity anchor of a run: it proves the forecast
     * predates the outcome, so it may never be edited to fix a mistake in it.
     * The honest repair is a NEW record and a pointer from the old one — the
     * defective forecast stays in history exactly as it was, and the audit
     * trail shows what was wrong rather than hiding it.
     *
     * Presence makes the record INVALID FOR EXECUTION. `verifyFrozenRecord`
     * refuses to run one, so a superseded record cannot quietly be executed by
     * somebody who did not read the note, and the cross-check below stops it
     * ever carrying a measured outcome.
     */
    supersededBy: slug.optional(),
    /** Why it was superseded. Required whenever `supersededBy` is set. */
    supersededReason: z.string().min(1).max(2000).optional(),
    recordedAt: timestamp,
    preExecution: BenchmarkPreExecutionSchema,
    outcome: BenchmarkOutcomeSchema,
    /**
     * How this record was OBTAINED: the isolated checkout, the agent session,
     * the billing slice it claims, whether that slice was contaminated,
     * whether two token sources agreed, what the acceptance commands did, and
     * what an independent evaluator concluded.
     *
     * Separate from `outcome` because the outcome is the six numbers a
     * forecast is scored against and must stay readable by someone who does
     * not care how the run was orchestrated. Optional because a record
     * transcribed by a human from a console has no envelope and should not
     * have to invent one.
     */
    execution: AgentExecutionEnvelopeSchema.optional(),
    notes: z.array(z.string().max(1000)).max(50).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

    if (value.evidenceClass === "synthetic_fixture" && !value.syntheticNote) {
      issue(
        ["syntheticNote"],
        "a synthetic_fixture record must state, in its own payload, that its numbers were authored",
      );
    }
    if (value.evidenceClass === "measured" && value.syntheticNote !== undefined) {
      issue(
        ["syntheticNote"],
        "a measured record must not carry a syntheticNote; if the numbers were authored, evidenceClass is synthetic_fixture",
      );
    }

    if (value.supersededBy !== undefined) {
      if (value.supersededBy === value.runId) {
        issue(["supersededBy"], "a record cannot supersede itself");
      }
      if (value.supersededReason === undefined) {
        issue(
          ["supersededReason"],
          "a superseded record must say why, in its own payload; a pointer with no reason leaves the next reader to guess whether the old numbers were wrong or merely old",
        );
      }
      // The whole point of the marker: it is invalid for execution, so it can
      // never become evidence. Without this a superseded record could still be
      // handed an outcome by a caller who never read the field.
      if (value.outcome.status === "measured") {
        issue(
          ["outcome", "status"],
          `this record was superseded by "${value.supersededBy}" and is invalid for execution, so it cannot carry a measured outcome; the measurement belongs on the record that replaced it`,
        );
      }
    }
    if (value.supersededReason !== undefined && value.supersededBy === undefined) {
      issue(["supersededBy"], "a supersession reason is recorded but no superseding run is named");
    }

    if (value.evidenceClass === "measured") {
      // A measurement resting on authored repository counts is a measurement
      // of an imagined codebase.
      if (value.preExecution.repositorySignals.provenance === "fixture") {
        issue(
          ["preExecution", "repositorySignals", "provenance"],
          "a measured record cannot rest on fixture repository signals; scan the checkout or state unavailable",
        );
      }
      // An unreproducible measurement is an anecdote.
      if (value.outcome.status === "measured" && value.preExecution.repository.commitSha === null) {
        issue(
          ["preExecution", "repository", "commitSha"],
          "a measured outcome requires a pinned commitSha; an unpinned run cannot be reproduced or re-forecast",
        );
      }
    }

    if (value.evidenceTier !== undefined && !evidenceTierAgreesWithClass(value.evidenceTier, value.evidenceClass)) {
      issue(
        ["evidenceTier"],
        `evidenceTier "${value.evidenceTier}" contradicts evidenceClass "${value.evidenceClass}"; the synthetic tier and the synthetic class are the same fact stated on two axes`,
      );
    }

    // A dry run executed nothing. A measured outcome sitting on top of one is
    // the exact shape of a fabricated measurement, and it fails here.
    if (value.execution?.mode === "dry_run" && value.outcome.status === "measured") {
      issue(
        ["outcome", "status"],
        "this record's execution envelope says the run was a dry run, so no agent executed and no provider was called; a measured outcome cannot rest on it",
      );
    }

    if (value.outcome.status === "measured") {
      checkMeasuredOutcome(value.outcome, ctx, ["outcome"]);
    }
  });
export type BenchmarkExecutionRecord = z.infer<typeof BenchmarkExecutionRecordSchema>;

/**
 * The one predicate any consumer should use before counting a record as
 * evidence about real-world forecast accuracy.
 *
 * Both halves matter: `evidenceClass` says the numbers were measured rather
 * than authored, and `outcome.status` says there ARE numbers. A real run that
 * produced no telemetry is honest, useful for tracking what is blocked, and
 * is not evidence.
 */
export function isBenchmarkEvidence(record: BenchmarkExecutionRecord): boolean {
  return record.evidenceClass === "measured" && record.outcome.status === "measured";
}

// ---------------------------------------------------------------------------
// The run manifest
// ---------------------------------------------------------------------------

/**
 * Everything needed to run one benchmark task once: which repository, at
 * which commit, which task, which agent configuration, which strategy.
 *
 * The manifest is the reproducibility unit. `preExecution.manifestDigest` on
 * a record points back at the manifest that produced it, so two runs that
 * claim to be repetitions of the same task can be checked rather than
 * believed.
 */
export const BenchmarkRunManifestSchema = z
  .object({
    manifestVersion: z.string().min(1).max(20),
    runId: slug,
    projectDescription: z.string().min(1).max(4000),
    repository: BenchmarkRepositoryRefSchema,
    repositorySignals: BenchmarkRepositorySignalsSchema,
    task: BenchmarkTaskSpecSchema,
    agentConfig: BenchmarkAgentConfigSchema,
    executionStrategy: BenchmarkExecutionStrategySchema,
    /** Supplied by the caller. Nothing in the harness reads a clock. */
    createdAt: timestamp,
  })
  .strict();
export type BenchmarkRunManifest = z.infer<typeof BenchmarkRunManifestSchema>;
