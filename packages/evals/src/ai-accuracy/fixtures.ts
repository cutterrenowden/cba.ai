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
 */
import type {
  AiCostProfileInput,
  AiModelPricing,
  Assignment,
  WorkPacket,
} from "@cba/core";
import type { SensitivityLevel, Triplet } from "@cba/contracts";

/** Bump whenever any fixture's content changes; stamped into every report. */
export const AI_ACCURACY_FIXTURES_VERSION = "1.0.0";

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
}

export interface CompletedProjectFixture {
  id: string;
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
   */
  holdout: boolean;
  packets: FixturePacketSpec[];
  durationWeeks: Triplet;
  agentQuantity: number;
  aiPricing: AiModelPricing;
  costProfile?: AiCostProfileInput;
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
// has genuinely seen the shape more than once.
//
// Hold-out set (holdout: true) — 2 fixtures whose project types appear
// NOWHERE in the reference set. They are scored as unfamiliar projects and
// never contribute company-history evidence to anything.
// ---------------------------------------------------------------------------

export const COMPLETED_PROJECT_FIXTURES: CompletedProjectFixture[] = [
  {
    id: "nw-payments-ledger",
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
      },
    ),
  },
  {
    id: "nw-internal-tooling",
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
      },
    ),
  },
  {
    id: "nw-legacy-migration",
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
      },
    ),
  },
  {
    id: "nw-payments-fraud",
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
      },
    ),
  },
  {
    id: "hl-legacy-migration",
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
      },
    ),
  },
  {
    id: "hl-embedded-firmware",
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

/** Fixtures that form the reference corpus (never the hold-out ones). */
export function referenceFixtures(
  fixtures: CompletedProjectFixture[] = COMPLETED_PROJECT_FIXTURES,
): CompletedProjectFixture[] {
  return fixtures.filter((f) => !f.holdout);
}

/** Project shapes the reference corpus has seen. */
export function familiarProjectTypes(
  fixtures: CompletedProjectFixture[] = COMPLETED_PROJECT_FIXTURES,
): Set<ProjectType> {
  return new Set(referenceFixtures(fixtures).map((f) => f.projectType));
}
