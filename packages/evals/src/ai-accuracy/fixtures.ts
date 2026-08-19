/**
 * COMPLETED-PROJECT FIXTURES for the AI-cost accuracy framework.
 *
 * ===========================================================================
 * EVERY FIXTURE IN THIS FILE IS SYNTHETIC AND HAND-AUTHORED.
 * ===========================================================================
 *
 * There is no real company telemetry anywhere in this repository. Each
 * `actual` block below was CHOSEN BY THE FIXTURE AUTHOR to exercise a
 * regime of the metric code (over-forecast, under-forecast, inside range,
 * outside range, unfamiliar project shape). It is not a measurement.
 *
 * The consequence, stated here so no reader can miss it: any error pattern
 * this corpus produces is a property of the AUTHORING, not of the
 * estimator. The corpus proves that the metrics compute, group, gate, and
 * MOVE when a forecast is wrong. It proves nothing about how accurate
 * ARCHITECT's AI-cost forecasts are in the world.
 *
 * ---------------------------------------------------------------------------
 * HOW REAL TELEMETRY REPLACES THESE
 * ---------------------------------------------------------------------------
 *
 * The metric code branches on exactly ONE field: `actual.origin`. A recorded
 * outcome is dropped in by supplying a fixture whose origin is
 * `recorded_provider_export` or `recorded_manual`; nothing in metrics.ts or
 * report.ts changes. The synthetic banner and the headline suppression lift
 * themselves once the corpus stops being entirely synthetic. See
 * docs/review/2026-08-03-ai-cost-accuracy/accuracy-framework.md.
 *
 * ---------------------------------------------------------------------------
 * WHAT AN ACTUAL MUST CARRY (and what the product records today)
 * ---------------------------------------------------------------------------
 *
 * `totalTokens`, `providerSpendUsd`, `agentHours`, `loops`, `retries` are all
 * recordable through the existing AI-usage actuals surface. `aiEffortHours`
 * and `aiItems` are NOT recorded by any current surface — `ai-actuals.ts`
 * declares them optional for exactly this reason. They are the fields that
 * turn `agentHoursPerEffortHour` (the estimator's most load-bearing
 * unevidenced benchmark, expected 2.0) from an assumption into a
 * measurement, so the fixtures carry them to demonstrate the mechanism.
 *
 * ---------------------------------------------------------------------------
 * THE DATASET CONTRACT (accuracy standard §4)
 * ---------------------------------------------------------------------------
 *
 * Everything the standard asks a completed-project record to carry is
 * declared below and is OPTIONAL. Optional is the honest choice: no product
 * surface records most of it today, and a required field would be filled with
 * a plausible-looking invention. A field that is absent is `undefined`/null
 * and the report counts it as absent — it is never defaulted to a benchmark,
 * because a defaulted benchmark reads as a measurement two files later.
 *
 * Every fixture additionally declares a `category` (see `DatasetCategory`).
 * Separation of the four categories is enforced by the test suite, not by
 * convention: only `real_historical` may ever be counted as evidence about
 * the world, and `holdout_evaluation` never reaches the reference corpus.
 */
import type {
  AiCostProfileInput,
  AiModelPricing,
  AiUsageBenchmarks,
  Assignment,
  WorkPacket,
} from "@cba/core";
import type { SensitivityLevel, Triplet } from "@cba/contracts";

/**
 * Bump whenever any fixture's content changes; stamped into every report.
 *
 * 1.1.0 — dataset categories declared, and the standard's full completed-
 *         project contract added (pre-execution context, AI environment,
 *         backlog characteristics, repository signals, tokens by model and by
 *         type, internal compute, duration, tool usage, review/rework hours,
 *         scope changes, structured data provenance). No `actual` figure that
 *         the metrics score was altered, so every error number is unchanged
 *         from 1.0.0 — the additions are metadata the report now surfaces.
 */
export const AI_ACCURACY_FIXTURES_VERSION = "1.1.0";

/**
 * The four dataset categories, kept apart on purpose.
 *
 * The distinction that matters is not "synthetic vs real" alone — it is what
 * a record is ALLOWED TO SUPPORT:
 *
 * - `synthetic_adversarial` — authored to drive the metric code into a
 *   specific regime (a coverage miss, a lone-sample gate, an unavailable
 *   check). Its error figures describe the AUTHORING. Never evidence.
 * - `benchmark_fixture` — authored as a well-behaved reference case that
 *   pins the arithmetic and the report's shape. Never evidence either: a
 *   fixture authored near the benchmark cannot confirm the benchmark.
 * - `real_historical` — a completed project with recorded telemetry. The
 *   ONLY category that may be counted as evidence about real-world
 *   accuracy. There are none in this repository today, and the suite
 *   asserts that rather than trusting a reader to check.
 * - `holdout_evaluation` — reserved for scoring unfamiliar shapes. Never
 *   enters the reference corpus and never contributes company-history
 *   evidence to any forecast, whatever its origin.
 *
 * `category` is a SEPARATE axis from `actual.origin`. Origin answers "where
 * did this number come from"; category answers "what may it be used for".
 * The metric code still branches on `origin` alone — categories add
 * enforcement, they do not add a second branch.
 */
export const DATASET_CATEGORIES = [
  "synthetic_adversarial",
  "benchmark_fixture",
  "real_historical",
  "holdout_evaluation",
] as const;

export type DatasetCategory = (typeof DATASET_CATEGORIES)[number];

/**
 * The only category whose figures may ever be presented as evidence about
 * real-world forecast accuracy. Deliberately a list of one.
 */
export const MARKET_ACCURACY_EVIDENCE_CATEGORIES: readonly DatasetCategory[] = [
  "real_historical",
];

export function isMarketAccuracyEvidenceCategory(category: DatasetCategory): boolean {
  return MARKET_ACCURACY_EVIDENCE_CATEGORIES.includes(category);
}

/** Human-readable purpose of each category, rendered in the report. */
export const DATASET_CATEGORY_PURPOSE: Record<DatasetCategory, string> = {
  synthetic_adversarial:
    "Authored to drive the metric code into a specific regime. Measures the authoring, never the forecast.",
  benchmark_fixture:
    "Authored as a well-behaved reference case. Pins arithmetic and report shape; cannot confirm the benchmark it was authored around.",
  real_historical:
    "A completed project with recorded telemetry. The only category that may be counted as evidence about real-world accuracy.",
  holdout_evaluation:
    "Reserved for scoring unfamiliar shapes. Never in the reference corpus, never evidence for any forecast.",
};

/**
 * Where an outcome record came from. The ONLY axis the metric code uses to
 * decide whether a number may be presented as evidence.
 */
export type ActualOrigin =
  /** Hand-authored by a fixture author. Never evidence. */
  | "synthetic_authored"
  /** Parsed from a real provider usage export. */
  | "recorded_provider_export"
  /** Logged by a human against a completed analysis. */
  | "recorded_manual";

export const SYNTHETIC_ORIGINS: readonly ActualOrigin[] = ["synthetic_authored"];

export function isSyntheticOrigin(origin: ActualOrigin): boolean {
  return SYNTHETIC_ORIGINS.includes(origin);
}

/**
 * A project SHAPE label. Deliberately a free string rather than an enum:
 * real telemetry will bring shapes this repository has never named, and the
 * hold-out logic is keyed on "a shape the reference corpus has not seen",
 * which an enum would quietly prevent.
 */
export type ProjectType = string;

/** Composition template id — the execution strategy the plan ran. */
export type ExecutionStrategy =
  | "ai_heavy"
  | "balanced_hybrid"
  | "intern_friendly"
  | "contractor_boost"
  | "engineer_only";

export interface FixturePacketSpec {
  id: string;
  /** Human-equivalent expected effort-hours. */
  effortHours: number;
  /** True when the packet was executed by an AI agent. */
  ai: boolean;
  aiSuitability?: number;
  /** Drives the estimator's complexity band (<0.25 simple, <0.5 medium, else complex). */
  reviewIntensity?: number;
  category?: string;
  securitySensitivity?: SensitivityLevel;
}

// ---------------------------------------------------------------------------
// The completed-project dataset contract (accuracy standard §4).
//
// Every block below is OPTIONAL on a fixture. A record that does not carry a
// field leaves it undefined and the report counts it as absent; nothing is
// defaulted, because a defaulted benchmark reads as a measurement two files
// later.
// ---------------------------------------------------------------------------

/**
 * REPOSITORY SIGNALS — the codebase the agents actually read.
 *
 * MIRRORS the core repository-signal type being written in parallel
 * (`@cba/core`, `packages/core/src/plan/repo-signals.ts`). Declared LOCALLY
 * and STRUCTURALLY here on purpose: this package must compile and its
 * fixtures must be authorable before that module lands, and a structural
 * duplicate can be replaced by a one-line `import type` with no change to a
 * single fixture. If the core shape diverges from this one, the core shape
 * wins and this declaration is the thing that changes.
 *
 * KNOWN DIVERGENCES from `RepositorySignals` as it now stands in core, left
 * here deliberately rather than papered over:
 *  - core's `provenance` is a structured `RepositorySignalProvenance`, not a
 *    free sentence. Both carry the same obligation; the sentence is what this
 *    report prints.
 *  - core records `linesOfCodeByLanguage: Record<string, number>` where this
 *    carries `languages: string[]` — a name list, not a size split.
 *  - core carries further signals this does not (deployable services,
 *    dependency count and depth, coverage, build systems, change surface).
 * Nothing in this package reads these values, so the divergence changes no
 * number. It changes only what a fixture can express until the import lands.
 *
 * This is the largest hole in the estimator: per-loop cached context (~60% of
 * the forecast token total) is a constant, and no signal anywhere in the
 * system varies it. The field exists so a fixture CAN carry the signal the
 * day one is available, and so the report can count how many carry it — today
 * the honest answer is "authored, never scanned".
 */
export interface EvalsRepositorySignals {
  totalLinesOfCode?: number | null;
  sourceFileCount?: number | null;
  packageCount?: number | null;
  testFileCount?: number | null;
  /** Language names, largest share first. Free strings, not an enum. */
  languages?: string[] | null;
  monorepo?: boolean | null;
  /**
   * REQUIRED. Where these numbers came from — a scan, an export, or an
   * author's imagination. A repository signal with no provenance is a defect:
   * it is indistinguishable from a measurement once it reaches a report.
   */
  provenance: string;
}

/**
 * What was known BEFORE execution began — i.e. at forecast time.
 *
 * The leakage guard. Anything an accuracy framework feeds a forecast must
 * have existed before the project ran; a "forecast" built from post-hoc
 * knowledge measures hindsight. `unknownAtForecastTime` names the fields that
 * did NOT exist yet, so a future reader cannot quietly promote one into an
 * input.
 */
export interface PreExecutionContext {
  /** One sentence: what the forecaster actually had in front of them. */
  summary: string;
  knownBacklogItems?: number | null;
  estimatedEffortHours?: number | null;
  plannedAgentCount?: number | null;
  plannedDurationWeeks?: number | null;
  /** Facts that only became available after execution. Never forecast inputs. */
  unknownAtForecastTime?: string[] | null;
}

/**
 * The company's AI environment, by reference.
 *
 * An opaque id plus a sentence is deliberately all this carries. The real
 * shape (approved tools, models, providers, billing connections, policies,
 * review requirements, concurrency limits) belongs in contracts and has no
 * editable surface in the product today; inventing a schema for it here would
 * create a second, competing definition.
 */
export interface AiEnvironmentRef {
  id: string;
  description: string;
}

export interface BacklogComplexityBand {
  complexity: "simple" | "medium" | "complex";
  items: number;
}

/**
 * Backlog characteristics as known before execution. An ARRAY rather than a
 * keyed record so the rendered order is fixed by the data, not by object
 * key-insertion order.
 */
export interface BacklogCharacteristics {
  itemCount: number;
  complexityMix: BacklogComplexityBand[];
  /** Items whose requirements were still open when the forecast was made. */
  unspecifiedItems?: number | null;
}

/** Recorded tokens split the way a provider invoice splits them. */
export interface ActualTokensByType {
  uncachedInput?: number | null;
  cachedRead?: number | null;
  cacheWrite?: number | null;
  tool?: number | null;
  output?: number | null;
}

/**
 * Recorded usage attributed to ONE model.
 *
 * Layer 1 cannot currently express a mix: `inferAiWorkload` hard-codes
 * `modelMix: [{ modelId, share: 1 }]`. A record that carries two models is
 * therefore un-forecastable by construction, and the report says so rather
 * than averaging the two rates into a number that matches neither.
 */
export interface ActualModelUsage {
  modelId: string;
  provider?: string | null;
  totalTokens: number;
  tokensByType?: ActualTokensByType | null;
  providerSpendUsd?: number | null;
}

export interface ActualToolUsage {
  /** Distinct tool calls recorded (test runs, file reads, searches). */
  invocations?: number | null;
  /** Tokens ingested from tool and test output. */
  tokens?: number | null;
  /** Named tools the project actually used. */
  tools?: string[] | null;
}

export interface ActualScopeChange {
  description: string;
  direction: "added" | "removed";
  /** Human-equivalent effort-hours added or removed after the forecast. */
  effortHoursDelta: number;
}

/**
 * STRUCTURED provenance, alongside — not instead of — the `provenance`
 * sentence. The sentence is what a reader sees next to every number; this is
 * what a machine can gate on.
 */
export interface ActualDataProvenance {
  method: "authored" | "provider_export" | "manual_entry" | "telemetry_pipeline";
  /** Who or what produced the record. */
  capturedBy: string;
  completeness: "complete" | "partial" | "unknown";
  /** Anything a reader must know before quoting a number from this record. */
  caveats: string[];
}

/** The recorded (here: authored) outcome of a completed project. */
export interface CompletedProjectActual {
  origin: ActualOrigin;
  /** One sentence on how this record came to exist. Rendered in the report. */
  provenance: string;
  /** Total tokens consumed across the project. */
  totalTokens: number;
  /** Provider spend actually billed, in USD. */
  providerSpendUsd: number;
  /** ACTIVE agent operating hours over the project. */
  agentHours: number;
  /**
   * Human-equivalent effort-hours of the AI-assigned work as delivered.
   * NOT recorded by any product surface today.
   */
  aiEffortHours: number;
  /** AI-assigned work items the usage covered. NOT recorded today. */
  aiItems: number;
  loops: number;
  retriesObserved: number;

  // --- Optional dataset-contract fields. Honestly absent when unknown. ---

  /** Tokens by provider billing category. Optional; NOT recorded today. */
  tokensByType?: ActualTokensByType | null;
  /**
   * Tokens BY MODEL. More than one entry means the project ran a real model
   * mix, which Layer 1 cannot express — see `ActualModelUsage`.
   */
  tokensByModel?: ActualModelUsage[] | null;
  /** Internal compute cost actually incurred (self-hosted / committed capacity). */
  internalComputeUsd?: number | null;
  /** Elapsed duration actually taken, in weeks. Forecast as a Triplet; recorded as a scalar. */
  durationWeeksActual?: number | null;
  /** Tool and test-output ingestion as it actually happened. */
  toolUsage?: ActualToolUsage | null;
  /** Human hours spent reviewing AI output. */
  reviewHours?: number | null;
  /** Human hours spent reworking AI output that was accepted and then changed. */
  reworkHours?: number | null;
  /** Scope that moved after the forecast was made. */
  scopeChanges?: ActualScopeChange[] | null;
  /** Machine-gateable provenance. The sentence above stays either way. */
  dataProvenance?: ActualDataProvenance | null;
}

export interface CompletedProjectFixture {
  id: string;
  /**
   * What this record may be used for. Enforced by the suite, not by
   * convention — see `DatasetCategory`.
   */
  category: DatasetCategory;
  /** Which company delivered it. Groups the "error by company" metric. */
  companyId: string;
  /** Project shape. Groups "error by project type" and hold-out detection. */
  projectType: ProjectType;
  /** Execution strategy = the composition template the plan ran. */
  strategy: ExecutionStrategy;
  modelId: string;
  provider: string;
  /** What this fixture exists to stress in the metric code. */
  challenge: string;
  /**
   * Excluded from the reference corpus. A hold-out fixture is scored as an
   * UNFAMILIAR project: its shape must not appear in the reference set, and
   * no company-history evidence derived from it may reach any forecast.
   *
   * Kept as its own boolean rather than derived from `category`: the two are
   * asserted equivalent by the suite, so a fixture that sets one and forgets
   * the other fails loudly instead of silently leaking into the reference set.
   */
  holdout: boolean;
  packets: FixturePacketSpec[];
  durationWeeks: Triplet;
  agentQuantity: number;
  aiPricing: AiModelPricing;
  costProfile?: AiCostProfileInput;
  /**
   * Benchmark override for this fixture's forecast. Absent on every committed
   * fixture (they all use `DEFAULT_AI_USAGE_BENCHMARKS`); present only so the
   * suite can inject a mis-stated UNCERTAINTY BAND, which is a different
   * defect from a mis-stated expected value and needs a different injector.
   */
  benchmarks?: AiUsageBenchmarks;

  // --- Optional dataset-contract blocks. Honestly absent when unknown. ---

  /** What was known before execution. The leakage guard. */
  preExecutionContext?: PreExecutionContext;
  /** The company's AI environment, by opaque reference. */
  aiEnvironment?: AiEnvironmentRef;
  /** Backlog size and complexity mix as known at forecast time. */
  backlog?: BacklogCharacteristics;
  /** The codebase the agents read. Never scanned today — see the type. */
  repositorySignals?: EvalsRepositorySignals;

  actual: CompletedProjectActual;
}

const AI_REF = "ai";
const HUMAN_REF = "eng";

/** Build the estimator's packet shape from the compact fixture spec. */
export function fixturePackets(fixture: CompletedProjectFixture): WorkPacket[] {
  return fixture.packets.map((spec) => ({
    id: spec.id,
    taskRefs: [spec.id],
    category: spec.category ?? "feature",
    effortHours: {
      optimistic: Math.round((spec.effortHours / 1.4) * 100) / 100,
      expected: spec.effortHours,
      pessimistic: Math.round(spec.effortHours * 1.4 * 100) / 100,
    },
    aiSuitability: spec.aiSuitability ?? (spec.ai ? 0.8 : 0.2),
    reviewIntensity: spec.reviewIntensity,
    requiredSkills: [],
    securitySensitivity: spec.securitySensitivity ?? "none",
    dependencies: [],
  }));
}

export function fixtureAssignments(fixture: CompletedProjectFixture): Assignment[] {
  return fixture.packets.map((spec) => ({
    packetId: spec.id,
    resourceRef: spec.ai ? AI_REF : HUMAN_REF,
    share: 1,
    executionMode: spec.ai ? "ai_generation" : "human",
  }));
}

// ---------------------------------------------------------------------------
// Pricing anchors used by the fixtures (public list rates, not negotiated).
// ---------------------------------------------------------------------------

const SONNET_PRICING: AiModelPricing = { inputPer1M: 3, outputPer1M: 15 };
const OPUS_PRICING: AiModelPricing = { inputPer1M: 15, outputPer1M: 75 };
const FRONTIER_PRICING: AiModelPricing = { inputPer1M: 2.5, outputPer1M: 10 };

function authored(
  provenance: string,
  actual: Omit<CompletedProjectActual, "origin" | "provenance">,
): CompletedProjectActual {
  return { origin: "synthetic_authored", provenance, ...actual };
}

// ---------------------------------------------------------------------------
// The corpus.
//
// Reference set (holdout: false) — 8 fixtures over 3 companies and 3 project
// types, each type appearing at least twice so "familiar" means the corpus
// has genuinely seen the shape more than once. Five are `benchmark_fixture`
// (well-behaved reference cases) and three are `synthetic_adversarial`
// (authored to drive a specific regime: a coverage miss, a single-sample
// gate, an unavailable company-history check).
//
// Hold-out set (holdout: true, category `holdout_evaluation`) — 2 fixtures
// whose project types appear NOWHERE in the reference set. They are scored as
// unfamiliar projects and never contribute company-history evidence to
// anything.
//
// `real_historical` — ZERO. There is no telemetry in this repository, and the
// suite asserts the count is zero rather than leaving it to a reader to check.
//
// The optional dataset-contract blocks (pre-execution context, AI
// environment, backlog, repository signals, tokens by model/type, tool usage,
// review and rework hours, scope changes, structured provenance) are carried
// by a DELIBERATE SUBSET of fixtures, not by all of them. Filling every block
// on every fixture would hide the thing worth seeing: the report's coverage
// table counts how many records carry each field, and on a real corpus most
// of them will be absent because no surface records them.
// ---------------------------------------------------------------------------

export const COMPLETED_PROJECT_FIXTURES: CompletedProjectFixture[] = [
  {
    id: "nw-payments-ledger",
    category: "benchmark_fixture",
    companyId: "synthetic-northwind",
    projectType: "payments_platform",
    strategy: "ai_heavy",
    modelId: "anthropic/claude-sonnet-5",
    provider: "anthropic",
    challenge:
      "Baseline: a modest over-forecast that lands INSIDE the optimistic-pessimistic range.",
    holdout: false,
    packets: Array.from({ length: 6 }, (_, i) => ({
      id: `nw-pl-${i + 1}`,
      effortHours: 40,
      ai: true,
      category: "feature",
    })),
    durationWeeks: { optimistic: 5, expected: 6, pessimistic: 8 },
    agentQuantity: 4,
    aiPricing: SONNET_PRICING,
    // The fullest dataset-contract record in the corpus. It is the anchor
    // fixture and the target of the defect-injection regression, so it is the
    // one worth showing the whole contract on.
    preExecutionContext: {
      summary:
        "Six profiled backlog items, a four-agent staffing decision and a six-week schedule were all fixed before the first agent ran.",
      knownBacklogItems: 6,
      estimatedEffortHours: 240,
      plannedAgentCount: 4,
      plannedDurationWeeks: 6,
      unknownAtForecastTime: [
        "actual retry rate",
        "actual cached-context volume per loop",
        "review turnaround, which set how long agents idled between iterations",
      ],
    },
    aiEnvironment: { id: "env-northwind-standard", description: "Approved company AI tooling, single frontier provider, two concurrent agents per engineer." },
    backlog: {
      itemCount: 6,
      complexityMix: [
        { complexity: "simple", items: 1 },
        { complexity: "medium", items: 4 },
        { complexity: "complex", items: 1 },
      ],
      unspecifiedItems: 0,
    },
    repositorySignals: {
      totalLinesOfCode: 180_000,
      sourceFileCount: 1_450,
      packageCount: 6,
      testFileCount: 410,
      languages: ["typescript", "sql"],
      monorepo: true,
      provenance:
        "AUTHORED — no repository was scanned. Carried to prove the field reaches the report; it is not a measurement and nothing in the estimator reads it.",
    },
    actual: authored(
      "Authored: forecast reduced by ~16% to model a team that hit first-pass review more often than the benchmark assumes.",
      {
        totalTokens: 268_000_000,
        providerSpendUsd: 524,
        agentHours: 410,
        aiEffortHours: 235,
        aiItems: 6,
        loops: 3_300,
        retriesObserved: 780,
        tokensByType: {
          uncachedInput: 34_000_000,
          cachedRead: 150_000_000,
          cacheWrite: 18_000_000,
          tool: 52_000_000,
          output: 14_000_000,
        },
        internalComputeUsd: 0,
        durationWeeksActual: 6.5,
        toolUsage: {
          invocations: 24_800,
          tokens: 52_000_000,
          tools: ["test-runner", "file-read", "repo-search"],
        },
        reviewHours: 96,
        reworkHours: 38,
        scopeChanges: [
          {
            description: "Reconciliation report moved out of scope after the second review cycle.",
            direction: "removed",
            effortHoursDelta: -20,
          },
        ],
        dataProvenance: {
          method: "authored",
          capturedBy: "fixture author",
          completeness: "complete",
          caveats: [
            "Every figure was chosen to exercise a metric regime, not observed.",
            "The token-type split is internally consistent with the total but was not measured.",
          ],
        },
      },
    ),
  },
  {
    id: "nw-internal-tooling",
    category: "benchmark_fixture",
    companyId: "synthetic-northwind",
    projectType: "internal_tooling",
    strategy: "balanced_hybrid",
    modelId: "anthropic/claude-sonnet-5",
    provider: "anthropic",
    challenge: "Under-forecast (actual above expected) but still inside the range.",
    holdout: false,
    packets: [
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `nw-it-${i + 1}`,
        effortHours: 24,
        ai: true,
        category: "feature",
      })),
      { id: "nw-it-h1", effortHours: 30, ai: false, category: "infra" },
      { id: "nw-it-h2", effortHours: 18, ai: false, category: "auth" },
    ],
    durationWeeks: { optimistic: 3, expected: 4, pessimistic: 6 },
    agentQuantity: 3,
    aiPricing: SONNET_PRICING,
    actual: authored(
      "Authored: forecast raised by ~35% to model a tooling project that churned on unclear requirements.",
      {
        totalTokens: 214_000_000,
        providerSpendUsd: 418,
        agentHours: 318,
        aiEffortHours: 132,
        aiItems: 5,
        loops: 2_560,
        retriesObserved: 900,
        reviewHours: 71,
        reworkHours: 44,
        durationWeeksActual: 5,
        dataProvenance: {
          method: "authored",
          capturedBy: "fixture author",
          completeness: "partial",
          caveats: [
            "Token type split not authored — a partial record is the normal case and the report must show one.",
          ],
        },
      },
    ),
  },
  {
    id: "nw-legacy-migration",
    category: "benchmark_fixture",
    companyId: "synthetic-northwind",
    projectType: "legacy_migration",
    strategy: "ai_heavy",
    modelId: "anthropic/claude-opus-5",
    provider: "anthropic",
    challenge: "Near-exact outcome on a frontier-priced model; complex review intensity.",
    holdout: false,
    packets: Array.from({ length: 9 }, (_, i) => ({
      id: `nw-lm-${i + 1}`,
      effortHours: 60,
      ai: true,
      reviewIntensity: 0.6,
      category: "refactor",
    })),
    durationWeeks: { optimistic: 9, expected: 11, pessimistic: 15 },
    agentQuantity: 4,
    aiPricing: OPUS_PRICING,
    actual: authored(
      "Authored: within a few percent of forecast, to keep a well-behaved case in the corpus.",
      {
        totalTokens: 520_000_000,
        providerSpendUsd: 5_120,
        agentHours: 1_050,
        aiEffortHours: 545,
        aiItems: 9,
        loops: 6_200,
        retriesObserved: 1_650,
        // A REAL MODEL MIX. Layer 1 hard-codes `modelMix: [{ modelId, share:
        // 1 }]`, so this project is un-forecastable as delivered: the
        // estimate prices 100% of the tokens at the Opus rate. The record
        // carries the truth; the report names the gap.
        tokensByModel: [
          {
            modelId: "anthropic/claude-opus-5",
            provider: "anthropic",
            totalTokens: 330_000_000,
            providerSpendUsd: 4_300,
          },
          {
            modelId: "anthropic/claude-sonnet-5",
            provider: "anthropic",
            totalTokens: 190_000_000,
            providerSpendUsd: 820,
          },
        ],
        internalComputeUsd: 0,
        durationWeeksActual: 11,
        reviewHours: 240,
        reworkHours: 96,
        dataProvenance: {
          method: "authored",
          capturedBy: "fixture author",
          completeness: "partial",
          caveats: [
            "Two models were authored precisely because the estimator cannot express a mix; the per-model split is not a measurement.",
          ],
        },
      },
    ),
  },
  {
    id: "nw-payments-fraud",
    category: "benchmark_fixture",
    companyId: "synthetic-northwind",
    projectType: "payments_platform",
    strategy: "balanced_hybrid",
    modelId: "anthropic/claude-sonnet-5",
    provider: "anthropic",
    challenge:
      "Second sample for both the company and the project type, so per-group N can exceed 1.",
    holdout: false,
    packets: [
      ...Array.from({ length: 4 }, (_, i) => ({
        id: `nw-pf-${i + 1}`,
        effortHours: 30,
        ai: true,
        category: "feature",
      })),
      {
        id: "nw-pf-h1",
        effortHours: 45,
        ai: false,
        category: "auth",
        securitySensitivity: "high" as SensitivityLevel,
      },
    ],
    durationWeeks: { optimistic: 4, expected: 5, pessimistic: 7 },
    agentQuantity: 3,
    aiPricing: SONNET_PRICING,
    actual: authored(
      "Authored: forecast reduced by ~18%, the same direction as nw-payments-ledger so the company shows a consistent signed bias.",
      {
        totalTokens: 130_000_000,
        providerSpendUsd: 254,
        agentHours: 220,
        aiEffortHours: 118,
        aiItems: 4,
        loops: 1_640,
        retriesObserved: 430,
      },
    ),
  },
  {
    id: "hl-payments-gateway",
    category: "synthetic_adversarial",
    companyId: "synthetic-harborlight",
    projectType: "payments_platform",
    strategy: "ai_heavy",
    modelId: "openai/gpt-frontier",
    provider: "openai",
    challenge:
      "Large under-forecast that lands OUTSIDE the pessimistic bound — a range-coverage miss.",
    holdout: false,
    packets: Array.from({ length: 7 }, (_, i) => ({
      id: `hl-pg-${i + 1}`,
      effortHours: 45,
      ai: true,
      category: "feature",
    })),
    durationWeeks: { optimistic: 6, expected: 8, pessimistic: 11 },
    agentQuantity: 4,
    aiPricing: FRONTIER_PRICING,
    preExecutionContext: {
      summary:
        "Seven items and an eight-week schedule were fixed before execution; the payment provider's sandbox behaviour was not yet known.",
      knownBacklogItems: 7,
      estimatedEffortHours: 315,
      plannedAgentCount: 4,
      plannedDurationWeeks: 8,
      unknownAtForecastTime: [
        "third-party sandbox instability, which drove most of the retry volume",
        "the volume of compliance rework requested after the first review",
      ],
    },
    aiEnvironment: {
      id: "env-harborlight-restricted",
      description:
        "Restricted environment: one approved external provider, no self-hosted models, mandatory human review on every merge.",
    },
    backlog: {
      itemCount: 7,
      complexityMix: [
        { complexity: "medium", items: 3 },
        { complexity: "complex", items: 4 },
      ],
      unspecifiedItems: 2,
    },
    repositorySignals: {
      totalLinesOfCode: 940_000,
      sourceFileCount: 7_600,
      packageCount: 23,
      testFileCount: 2_100,
      languages: ["typescript", "go", "sql"],
      monorepo: true,
      provenance:
        "AUTHORED — no repository was scanned. Chosen ~5x larger than nw-payments-ledger to make the point that both fixtures receive the SAME 50k cached-read constant per loop.",
    },
    actual: authored(
      "Authored: 2.1x the forecast, above the pessimistic bound, to give the coverage metric a genuine miss.",
      {
        totalTokens: 880_000_000,
        providerSpendUsd: 1_460,
        agentHours: 1_290,
        aiEffortHours: 330,
        aiItems: 7,
        loops: 10_400,
        retriesObserved: 3_900,
        tokensByType: {
          uncachedInput: 110_000_000,
          cachedRead: 520_000_000,
          cacheWrite: 62_000_000,
          tool: 160_000_000,
          output: 28_000_000,
        },
        internalComputeUsd: 0,
        durationWeeksActual: 12,
        toolUsage: {
          invocations: 96_400,
          tokens: 160_000_000,
          tools: ["test-runner", "file-read", "repo-search", "sandbox-http"],
        },
        reviewHours: 310,
        reworkHours: 180,
        scopeChanges: [
          {
            description: "Two compliance items added after the first review cycle.",
            direction: "added",
            effortHoursDelta: 64,
          },
        ],
        dataProvenance: {
          method: "authored",
          capturedBy: "fixture author",
          completeness: "complete",
          caveats: [
            "Authored at 2.1x the forecast specifically to produce a range-coverage miss.",
            "Scope was authored to move AFTER the forecast, which is exactly the condition under which a forecast may not be judged — the report counts it, it does not excuse it.",
          ],
        },
      },
    ),
  },
  {
    id: "hl-legacy-migration",
    category: "synthetic_adversarial",
    companyId: "synthetic-harborlight",
    projectType: "legacy_migration",
    strategy: "intern_friendly",
    modelId: "openai/gpt-frontier",
    provider: "openai",
    challenge: "Only sample for its execution strategy — per-strategy N stays at 1 on purpose.",
    holdout: false,
    packets: [
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `hl-lm-${i + 1}`,
        effortHours: 36,
        ai: true,
        category: "refactor",
      })),
      { id: "hl-lm-h1", effortHours: 40, ai: false, category: "infra" },
    ],
    durationWeeks: { optimistic: 5, expected: 7, pessimistic: 10 },
    agentQuantity: 3,
    aiPricing: FRONTIER_PRICING,
    actual: authored(
      "Authored: ~30% above forecast, inside the range.",
      {
        totalTokens: 310_000_000,
        providerSpendUsd: 515,
        agentHours: 455,
        aiEffortHours: 186,
        aiItems: 5,
        loops: 3_700,
        retriesObserved: 1_180,
      },
    ),
  },
  {
    id: "hl-internal-tooling",
    category: "benchmark_fixture",
    companyId: "synthetic-harborlight",
    projectType: "internal_tooling",
    strategy: "balanced_hybrid",
    modelId: "anthropic/claude-sonnet-5",
    provider: "anthropic",
    challenge: "Small project; over-forecast, inside the range.",
    holdout: false,
    packets: [
      ...Array.from({ length: 4 }, (_, i) => ({
        id: `hl-it-${i + 1}`,
        effortHours: 20,
        ai: true,
        reviewIntensity: 0.2,
        category: "feature",
      })),
      { id: "hl-it-h1", effortHours: 16, ai: false, category: "bugfix" },
    ],
    durationWeeks: { optimistic: 2, expected: 3, pessimistic: 4 },
    agentQuantity: 2,
    aiPricing: SONNET_PRICING,
    actual: authored(
      "Authored: ~22% below forecast.",
      {
        totalTokens: 104_000_000,
        providerSpendUsd: 203,
        agentHours: 128,
        aiEffortHours: 74,
        aiItems: 4,
        loops: 1_240,
        retriesObserved: 330,
      },
    ),
  },
  {
    id: "cb-legacy-migration",
    category: "synthetic_adversarial",
    companyId: "synthetic-cobalt",
    projectType: "legacy_migration",
    strategy: "ai_heavy",
    modelId: "anthropic/claude-sonnet-5",
    provider: "anthropic",
    challenge:
      "Sole reference fixture for its company, so leave-one-out company history is unavailable for it.",
    holdout: false,
    packets: Array.from({ length: 8 }, (_, i) => ({
      id: `cb-lm-${i + 1}`,
      effortHours: 50,
      ai: true,
      category: "refactor",
    })),
    durationWeeks: { optimistic: 7, expected: 9, pessimistic: 12 },
    agentQuantity: 4,
    aiPricing: SONNET_PRICING,
    actual: authored(
      "Authored: ~8% above forecast.",
      {
        totalTokens: 574_000_000,
        providerSpendUsd: 1_120,
        agentHours: 845,
        aiEffortHours: 408,
        aiItems: 8,
        loops: 6_800,
        retriesObserved: 1_900,
      },
    ),
  },

  // ----- HOLD-OUT: project shapes the reference corpus has never seen -----

  {
    id: "cb-ml-experimentation",
    category: "holdout_evaluation",
    companyId: "synthetic-cobalt",
    projectType: "ml_experimentation",
    strategy: "ai_heavy",
    modelId: "openai/gpt-frontier",
    provider: "openai",
    challenge:
      "Unfamiliar shape, badly under-forecast (3x). Company has too little history to check it.",
    holdout: true,
    packets: Array.from({ length: 6 }, (_, i) => ({
      id: `cb-ml-${i + 1}`,
      effortHours: 55,
      ai: true,
      reviewIntensity: 0.7,
      category: "feature",
    })),
    durationWeeks: { optimistic: 6, expected: 8, pessimistic: 12 },
    agentQuantity: 4,
    aiPricing: FRONTIER_PRICING,
    preExecutionContext: {
      summary:
        "Six exploratory items with deliberately open acceptance criteria; nobody knew how many attempts a result would take.",
      knownBacklogItems: 6,
      estimatedEffortHours: 330,
      plannedAgentCount: 4,
      plannedDurationWeeks: 8,
      unknownAtForecastTime: [
        "how many discarded experiment branches would be needed",
        "whether any approach would converge at all",
      ],
    },
    aiEnvironment: {
      id: "env-cobalt-open",
      description:
        "Open environment: multiple approved providers, self-hosted evaluation cluster, review required only on production merges.",
    },
    backlog: {
      itemCount: 6,
      complexityMix: [{ complexity: "complex", items: 6 }],
      unspecifiedItems: 6,
    },
    repositorySignals: {
      totalLinesOfCode: 62_000,
      sourceFileCount: 480,
      packageCount: 3,
      testFileCount: 90,
      languages: ["python"],
      monorepo: false,
      provenance:
        "AUTHORED — no repository was scanned. Deliberately SMALL against the corpus's largest recorded token total, to show that repository size and consumption are not the same axis.",
    },
    actual: authored(
      "Authored: 3x the forecast — exploratory research work with far more discarded attempts than sustained delivery.",
      {
        totalTokens: 980_000_000,
        providerSpendUsd: 1_630,
        agentHours: 1_910,
        aiEffortHours: 348,
        aiItems: 6,
        loops: 11_600,
        retriesObserved: 5_400,
        tokensByType: {
          uncachedInput: 150_000_000,
          cachedRead: 470_000_000,
          cacheWrite: 56_000_000,
          tool: 250_000_000,
          output: 54_000_000,
        },
        internalComputeUsd: 2_400,
        durationWeeksActual: 9,
        toolUsage: {
          invocations: 141_000,
          tokens: 250_000_000,
          tools: ["eval-harness", "file-read", "notebook-exec"],
        },
        reviewHours: 130,
        reworkHours: 210,
        dataProvenance: {
          method: "authored",
          capturedBy: "fixture author",
          completeness: "complete",
          caveats: [
            "The only record in the corpus with non-zero internal compute; authored so the field is exercised at least once.",
            "Authored at 3x the forecast to make an unfamiliar shape visibly worse than a familiar one.",
          ],
        },
      },
    ),
  },
  {
    id: "hl-embedded-firmware",
    category: "holdout_evaluation",
    companyId: "synthetic-harborlight",
    projectType: "embedded_firmware",
    strategy: "balanced_hybrid",
    modelId: "anthropic/claude-opus-5",
    provider: "anthropic",
    challenge:
      "Unfamiliar shape, badly OVER-forecast (0.45x) so the unfamiliar group has both signs and its bias is not a magnitude in disguise.",
    holdout: true,
    packets: [
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `hl-ef-${i + 1}`,
        effortHours: 28,
        ai: true,
        category: "infra",
      })),
      { id: "hl-ef-h1", effortHours: 60, ai: false, category: "infra" },
    ],
    durationWeeks: { optimistic: 5, expected: 6, pessimistic: 9 },
    agentQuantity: 2,
    aiPricing: OPUS_PRICING,
    actual: authored(
      "Authored: 0.45x the forecast — tightly-scoped firmware work where agents needed far less repository context than the benchmark assumes.",
      {
        totalTokens: 84_000_000,
        providerSpendUsd: 830,
        agentHours: 132,
        aiEffortHours: 142,
        aiItems: 5,
        loops: 1_010,
        retriesObserved: 190,
      },
    ),
  },
];

/**
 * DELIBERATE DEFECT INJECTOR — used only by the framework's own regression.
 *
 * Multiplies every packet's human-equivalent effort by `factor`, leaving the
 * item count and the recorded actual untouched. That is precisely the failure
 * mode the validation agent proved the system is blind to: the forecast is
 * proportional to AI effort-hours with gain 1.0, so a 10x error here moves
 * every forecast number by 10x and moves every ratio-based scale check by
 * exactly zero.
 *
 * A framework that cannot see this injection is measuring nothing.
 */
export function withEffortScaled(
  fixture: CompletedProjectFixture,
  factor: number,
): CompletedProjectFixture {
  return {
    ...fixture,
    id: `${fixture.id}@x${factor}`,
    challenge: `DEFECT INJECTION: every packet's effort multiplied by ${factor}. ${fixture.challenge}`,
    packets: fixture.packets.map((spec) => ({
      ...spec,
      effortHours: spec.effortHours * factor,
    })),
  };
}

/**
 * DELIBERATE DEFECT INJECTOR — a mis-stated UNCERTAINTY BAND.
 *
 * Widens (or narrows) the optimistic/pessimistic edges of every per-loop
 * token benchmark around its unchanged expected value, so the forecast's
 * low-high band changes SHAPE while its expected value does not move at all.
 *
 * This is a different defect from `withEffortScaled` and it must be caught by
 * a different statistic. A point-error metric — MdAPE, WAPE, log-ratio error
 * — cannot see it, because the expected forecast is byte-identical. Interval
 * coverage and `medianIntervalWidthRatio` can, and a framework that reports
 * coverage WITHOUT width can be gamed by exactly this move: widen the band
 * until every actual falls inside it and declare improved coverage.
 */
export function withForecastBandScaled(
  fixture: CompletedProjectFixture,
  factor: number,
  benchmarks: AiUsageBenchmarks,
): CompletedProjectFixture {
  const spread = (t: Triplet): Triplet => ({
    optimistic: t.expected - (t.expected - t.optimistic) * factor,
    expected: t.expected,
    pessimistic: t.expected + (t.pessimistic - t.expected) * factor,
  });
  const per = benchmarks.perLoopTokens;
  return {
    ...fixture,
    id: `${fixture.id}@band${factor}`,
    challenge: `DEFECT INJECTION: forecast uncertainty band scaled x${factor} around an unchanged expected value. ${fixture.challenge}`,
    benchmarks: {
      ...benchmarks,
      perLoopTokens: {
        uncachedInput: spread(per.uncachedInput),
        cachedRead: spread(per.cachedRead),
        tool: spread(per.tool),
        output: spread(per.output),
      },
    },
  };
}

/**
 * TEST SUPPORT — restate a fixture's recorded outcome at a different scale.
 *
 * Multiplies every recorded quantity, leaving the forecast inputs untouched.
 * Used to exercise token-scale buckets the committed corpus does not reach
 * (nothing here exceeds 10^9 recorded tokens) without adding a fixture to the
 * corpus, which would silently change every reported group count.
 *
 * NOT a defect injector: it moves the ACTUAL, so it changes what "true" means
 * rather than breaking the forecast.
 */
export function withActualScaled(
  fixture: CompletedProjectFixture,
  factor: number,
): CompletedProjectFixture {
  const a = fixture.actual;
  const scaleTokens = (t: ActualTokensByType | null | undefined) =>
    t
      ? {
          uncachedInput: t.uncachedInput === null || t.uncachedInput === undefined ? t.uncachedInput : t.uncachedInput * factor,
          cachedRead: t.cachedRead === null || t.cachedRead === undefined ? t.cachedRead : t.cachedRead * factor,
          cacheWrite: t.cacheWrite === null || t.cacheWrite === undefined ? t.cacheWrite : t.cacheWrite * factor,
          tool: t.tool === null || t.tool === undefined ? t.tool : t.tool * factor,
          output: t.output === null || t.output === undefined ? t.output : t.output * factor,
        }
      : t;
  return {
    ...fixture,
    id: `${fixture.id}@actual-x${factor}`,
    challenge: `RECORDED OUTCOME RESTATED x${factor}. ${fixture.challenge}`,
    actual: {
      ...a,
      provenance: `${a.provenance} [TEST-ONLY: recorded quantities restated x${factor}]`,
      totalTokens: a.totalTokens * factor,
      providerSpendUsd: a.providerSpendUsd * factor,
      agentHours: a.agentHours * factor,
      aiEffortHours: a.aiEffortHours * factor,
      loops: a.loops * factor,
      retriesObserved: a.retriesObserved * factor,
      tokensByType: scaleTokens(a.tokensByType),
    },
  };
}

/** Fixtures that form the reference corpus (never the hold-out ones). */
export function referenceFixtures(
  fixtures: CompletedProjectFixture[] = COMPLETED_PROJECT_FIXTURES,
): CompletedProjectFixture[] {
  return fixtures.filter((f) => !f.holdout);
}

/**
 * May this record's figures be presented as evidence about real-world
 * accuracy? BOTH axes must agree: the category must permit it AND the outcome
 * must have a recorded origin. A `real_historical` label on an authored
 * number is a labelling mistake, not a promotion, and this is the function
 * that refuses to honour it.
 */
export function isMarketAccuracyEvidence(fixture: CompletedProjectFixture): boolean {
  return (
    isMarketAccuracyEvidenceCategory(fixture.category) &&
    !isSyntheticOrigin(fixture.actual.origin)
  );
}

/** Fixture counts per dataset category, in the declared category order. */
export function countByCategory(
  fixtures: CompletedProjectFixture[] = COMPLETED_PROJECT_FIXTURES,
): Array<{ category: DatasetCategory; count: number }> {
  return DATASET_CATEGORIES.map((category) => ({
    category,
    count: fixtures.filter((f) => f.category === category).length,
  }));
}

/** Project shapes the reference corpus has seen. */
export function familiarProjectTypes(
  fixtures: CompletedProjectFixture[] = COMPLETED_PROJECT_FIXTURES,
): Set<ProjectType> {
  return new Set(referenceFixtures(fixtures).map((f) => f.projectType));
}
