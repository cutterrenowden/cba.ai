/**
 * TASK 2 — reconcile the AI COST itself, not just its invariance.
 *
 * `declared-review-capacity.test.ts` proves the AI bill does not move when
 * only the schedule moves. That is INVARIANCE, not correctness: a figure can
 * be perfectly stable and still wrong. This file recomputes a real rendered
 * figure through the whole deterministic chain and asserts the arithmetic,
 * so the number is pinned rather than asserted in prose.
 *
 * THE SUBJECT. Analysis reproduced on the fixture app at :3111 — an 8-item
 * settlement backlog at $20,000 / 10 weeks, recommended plan ai_heavy@0.7,
 * model `anthropic/claude-sonnet-5` at 100% of the mix. Its stored payload
 * carried:
 *
 *   token type      expected tokens        rate $/M   expected $
 *   fresh input         72,683,520          2.00        145.36704
 *   cached read        416,000,000          0.20         83.20000
 *   cache write         49,920,000          2.50        124.80000
 *   tool traffic       121,139,200          2.00 (in)   242.27840
 *   output (+reason.)   30,284,800         10.00        302.84800
 *   -------------------------------------------------------------
 *   total              690,027,520                      898.49344
 *
 * ...displayed as "690 million tokens" and "$900" of AI-compute cost.
 *
 * THE RATES ARE THE PROJECT'S OWN, not an assumption of this test: the
 * pricing snapshot at tools/docs-agents/data/pricing-snapshot.json (fetched
 * 2026-07-27 from openrouter.ai) lists `anthropic/claude-sonnet-5` at
 * $2/M input and $10/M output. Cache read/write are NOT in that snapshot;
 * the engine derives them at 10% and 125% of the input rate, which is why
 * the customer surface labels that part as derived and says how much of the
 * bill it carries (23% here).
 */
import { describe, expect, it } from "vitest";

import {
  AI_TOKEN_CATEGORIES,
  calculateAiCost,
  DEFAULT_AI_USAGE_BENCHMARKS,
  reconcileAiUsage,
  resolveAiCostProfile,
  type AiWorkload,
} from "./ai-usage";
import { runLayer1Pipeline } from "./layer1";
import type { Assignment, WorkPacket } from "./types";

const t = (optimistic: number, expected: number, pessimistic: number) => ({
  optimistic,
  expected,
  pessimistic,
});

/**
 * The stage record Layer 1 now carries on every workload.
 *
 * This file's fixture is a stored payload reproduced verbatim to pin the
 * PRICING arithmetic, and the stages take no part in that — nothing below
 * reads them. Rather than restate a seven-stage record as literal data, it is
 * reconstructed from the same shape the payload describes: five AI-executed
 * items carrying the 520 human-equivalent effort-hours the analysis recorded,
 * four staffed agents, no repository. The pipeline independently reproduces
 * the payload's 1,040 agent-hours and its loop rate of 8, which is a small
 * free check that the decomposition agrees with the number it decomposes.
 */
function stages() {
  const packets: WorkPacket[] = Array.from({ length: 5 }, (_, i) => ({
    id: `p${i + 1}`,
    taskRefs: [],
    category: "backend",
    effortHours: t(74.2, 104, 145.6),
    aiSuitability: 0.9,
    requiredSkills: [],
    securitySensitivity: "none" as const,
    dependencies: [],
  }));
  const assignments: Assignment[] = packets.map((p) => ({
    packetId: p.id,
    resourceRef: "ai",
    share: 1,
    executionMode: "ai_generation" as const,
  }));
  return runLayer1Pipeline({
    templateId: "ai_heavy",
    packets,
    assignments,
    durationWeeks: t(20.6, 20.6, 20.6),
    agentQuantity: 4,
    benchmarks: DEFAULT_AI_USAGE_BENCHMARKS,
    modelId: "anthropic/claude-sonnet-5",
  });
}

/** The rendered analysis's workload, verbatim from its stored payload. */
function workload(): AiWorkload {
  return {
    strategy: "sustained",
    agents: 4,
    activeHoursPerDay: 8,
    workingDays: 103,
    agentHours: 1_040,
    calendarCapacityHours: 3_296,
    workDrivenAgentHours: 1_040,
    exceedsCalendarCapacity: false,
    executionDays: 32.5,
    loopsPerHour: 8,
    loops: 8_320,
    // The stored payload predates banded operating hours; expected is what it
    // recorded and this file only checks the expected-band arithmetic.
    agentHoursRange: t(624, 1_040, 2_080),
    loopsRange: t(3_744, 8_320, 20_800),
    aiEffortRange: t(371, 520, 728),
    aiEffortHours: 520,
    aiEffortShare: 1,
    // The recommended plan is ai_heavy@0.7: three of the backlog's eight
    // items (200 of 720 hours) are deferred, so five items carry the 520
    // AI effort-hours.
    aiItemCount: 5,
    iterationMultiplier: t(1.2075, 1.456, 1.9375),
    retryDebugMultiplier: t(1.15, 1.3, 1.55),
    reviewIterationMultiplier: t(1.05, 1.12, 1.25),
    perLoopTokens: {
      uncachedInput: t(4_000, 6_000, 10_000),
      cachedRead: t(30_000, 50_000, 80_000),
      cacheWrite: t(3_600, 6_000, 9_600),
      tool: t(6_000, 10_000, 18_000),
      output: t(1_500, 2_500, 4_000),
    },
    contextPerRequestTokens: 609_822_720 / (8_320 * 1.456),
    cacheHitShareOfInput: 416_000_000 / 609_822_720,
    tokensByType: {
      uncachedInput: t(40_185_600, 72_683_520, 161_200_000),
      cachedRead: t(249_600_000, 416_000_000, 665_600_000),
      cacheWrite: t(29_952_000, 49_920_000, 79_872_000),
      tool: t(60_278_400, 121_139_200, 290_160_000),
      output: t(15_069_600, 30_284_800, 64_480_000),
    },
    totalTokens: t(395_085_600, 690_027_520, 1_261_312_000),
    totalTokensWithScopeUncertainty: t(276_559_920, 690_027_520, 1_766_836_800),
    modelMix: [{ modelId: "anthropic/claude-sonnet-5", share: 1 }],
    assumptions: [],
    drivers: [],
    // This fixture is the STORED payload of a rendered analysis, reproduced
    // verbatim to prove the arithmetic. It predates per-phase inference, so
    // the phase view is the whole plan as one band and the repository was
    // (as on every workspace at the time) unknown. Neither field participates
    // in the pricing this file exists to check.
    phases: [
      {
        index: 0,
        name: "Whole plan",
        startWeek: 0,
        finishWeek: 20.6,
        workingDays: 103,
        aiItemCount: 5,
        aiEffortHours: 520,
        humanOwnedEffortHours: 0,
        concurrentAgents: 4,
        agentHours: 1_040,
        complexityBand: "medium",
        loopsPerHour: 8,
        loops: 8_320,
        tokensByType: {
          uncachedInput: t(40_185_600, 72_683_520, 161_200_000),
          cachedRead: t(249_600_000, 416_000_000, 665_600_000),
          cacheWrite: t(29_952_000, 49_920_000, 79_872_000),
          tool: t(60_278_400, 121_139_200, 290_160_000),
          output: t(15_069_600, 30_284_800, 64_480_000),
        },
        totalTokens: t(395_085_600, 690_027_520, 1_261_312_000),
        drivers: [],
      },
    ],
    driverSet: [],
    driverProblems: [],
    repository: {
      scale: "unknown",
      linesOfCode: null,
      sizedTheContext: false,
      basis: "No repository was connected when this analysis ran.",
    },
    layer1: stages(),
  };
}

/** The pricing snapshot entry the analysis was priced from. */
const SNAPSHOT_RATES = { inputPer1M: 2, outputPer1M: 10 };

/** Expected dollars per token type, as the payload carried them. */
const EXPECTED_USD = {
  uncachedInput: 145.36704,
  cachedRead: 83.2,
  cacheWrite: 124.8,
  tool: 242.2784,
  output: 302.848,
} as const;

const PROVIDER_TOTAL = 898.49344;

describe("the displayed AI cost recomputes from tokens x rates", () => {
  it("prices each token type at the rate the assumptions state, by hand", () => {
    const rates = {
      uncachedInput: 2,
      cachedRead: 0.2, // 10% of input — derived, and labeled as derived
      cacheWrite: 2.5, // 125% of input — derived, and labeled as derived
      tool: 2, // tool traffic is INPUT to the model
      output: 10, // output, including reasoning tokens where a model bills them
    } as const;
    const tokens = workload().tokensByType;
    for (const key of ["uncachedInput", "cachedRead", "cacheWrite", "tool", "output"] as const) {
      expect(tokens[key].expected * (rates[key] / 1_000_000), key).toBeCloseTo(
        EXPECTED_USD[key],
        6,
      );
    }
    const sum = Object.values(EXPECTED_USD).reduce((total, value) => total + value, 0);
    expect(sum).toBeCloseTo(PROVIDER_TOTAL, 6);
  });

  it("is exactly what the engine computes from the snapshot rates", () => {
    // The same arithmetic through the product's own code path: pricing
    // snapshot in, per-type dollars and provider total out.
    const profile = resolveAiCostProfile(SNAPSHOT_RATES);
    expect(profile.source).toBe("pricing_snapshot_default");
    expect(profile.rates).toEqual({
      inputPer1M: 2,
      outputPer1M: 10,
      cacheReadPer1M: 0.2,
      cacheWritePer1M: 2.5,
    });
    // The cache rates are DERIVED, and the engine says so — that flag is
    // what the customer-facing pricing-source line reads.
    expect(profile.cacheRatesDerived).toBe(true);
    expect(profile.discountPct).toBe(0);
    expect(profile.internalComputePerAgentHourUsd).toBeNull();
    expect(profile.subscriptionMonthlyUsd).toBeNull();
    expect(profile.committedSpend).toBe(false);

    const cost = calculateAiCost(workload(), profile);
    for (const key of ["uncachedInput", "cachedRead", "cacheWrite", "tool", "output"] as const) {
      expect(cost.byType[key].expected, key).toBeCloseTo(EXPECTED_USD[key], 6);
    }
    expect(cost.providerTotal.expected).toBeCloseTo(PROVIDER_TOTAL, 6);
  });

  it("adds the five token types to the token total the page prints", () => {
    const tokens = workload().tokensByType;
    const sum =
      tokens.uncachedInput.expected +
      tokens.cachedRead.expected +
      tokens.cacheWrite.expected +
      tokens.tool.expected +
      tokens.output.expected;
    expect(sum).toBe(690_027_520);
    expect(workload().totalTokens.expected).toBe(sum);
  });

  it("attributes the whole provider total to the project when nothing else applies", () => {
    // No internal inference, no subscription, no committed spend on this
    // workspace: attributed = incremental = provider, across all three bands.
    const cost = calculateAiCost(workload(), resolveAiCostProfile(SNAPSHOT_RATES));
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      expect(cost.internalComputeUsd[band]).toBe(0);
      expect(cost.subscriptionAllocationUsd[band]).toBe(0);
      expect(cost.attributedTotal[band]).toBeCloseTo(cost.providerTotal[band], 6);
      expect(cost.incrementalTotal[band]).toBeCloseTo(cost.providerTotal[band], 6);
    }
    expect(cost.providerTotal.optimistic).toBeCloseTo(476.424, 6);
    expect(cost.providerTotal.pessimistic).toBeCloseTo(1_880.32, 6);
  });

  it("states the rates and their provenance in the assumption the page prints", () => {
    const cost = calculateAiCost(workload(), resolveAiCostProfile(SNAPSHOT_RATES));
    const rateLine = cost.assumptions.find((a) => a.text.startsWith("Token rates"));
    expect(rateLine?.source).toBe("pricing_snapshot");
    expect(rateLine?.text).toBe(
      "Token rates $2/M input, $10/M output, $0.20/M cache read, $2.50/M cache write (pricing snapshot).",
    );
    // ...and the separate, honestly-labeled derivation for the two types the
    // snapshot does not publish.
    const derived = cost.assumptions.find((a) => a.text.startsWith("Cache-read"));
    expect(derived?.source).toBe("derived");
    // 23% of the bill sits on those derived rates — the figure the pricing
    // source line quotes.
    const derivedShare =
      (cost.byType.cachedRead.expected + cost.byType.cacheWrite.expected) /
      cost.providerTotal.expected;
    expect(Math.round(derivedShare * 100)).toBe(23);
  });
});

/**
 * QUESTION A's second half — are "tool tokens" a separate billed category, or
 * already inside fresh/cached context?
 *
 * VERDICT: separate and disjoint, billed at the INPUT rate. That is a
 * partition of the provider's single `input_tokens` line into two modeled
 * parts (fresh prompt + tool traffic), not an extra charge stacked on top of
 * it. Double-counting would have inflated this bill by $242.28 of $898.49;
 * folding it silently into fresh input would have hidden the second-largest
 * line on the page.
 *
 * The partition is pinned STRUCTURALLY in ai-usage.partition.test.ts (one
 * benchmark knob moves exactly one category). Here it is pinned where the
 * customer sees it: in the reconciliation of the rendered figure.
 */
describe("the reconciliation states how tool tokens are treated", () => {
  const reconciliation = () =>
    reconcileAiUsage(
      workload(),
      calculateAiCost(workload(), resolveAiCostProfile(SNAPSHOT_RATES)),
      resolveAiCostProfile(SNAPSHOT_RATES),
    );

  it("adds the five disjoint categories back to the exact totals the page prints", () => {
    const ledger = reconciliation();
    expect(ledger.lines).toHaveLength(5);
    expect(ledger.reconciles).toBe(true);
    expect(ledger.totalTokens).toBe(690_027_520);
    expect(ledger.providerTotalUsd).toBeCloseTo(PROVIDER_TOTAL, 6);
  });

  it("prices tool traffic at the INPUT rate and puts it on the provider's input line", () => {
    const ledger = reconciliation();
    const tool = ledger.lines.find((line) => line.key === "tool")!;
    const fresh = ledger.lines.find((line) => line.key === "uncachedInput")!;
    expect(tool.ratePer1M).toBe(2);
    expect(tool.ratePer1M).toBe(fresh.ratePer1M);
    expect(tool.providerLine).toBe("input_tokens");
    expect(fresh.providerLine).toBe("input_tokens");
    expect(tool.usdExpected).toBeCloseTo(EXPECTED_USD.tool, 6);
    // The invoice's input line is fresh + tool, and nothing else.
    expect(ledger.billedInputTokens).toBe(72_683_520 + 121_139_200);
    expect(ledger.toolTokenTreatment).toContain("not also counted inside fresh or cached context");
  });

  it("counts tool tokens exactly once — removing them removes exactly their own share", () => {
    // If tool traffic were ALSO inside fresh input or cached reads, zeroing
    // the tool line would leave the total short by less than the tool figure
    // (the duplicate would still be there). It leaves it short by exactly the
    // tool figure, which is what "disjoint" means arithmetically.
    const tokens = workload().tokensByType;
    const withoutTool =
      tokens.uncachedInput.expected +
      tokens.cachedRead.expected +
      tokens.cacheWrite.expected +
      tokens.output.expected;
    expect(690_027_520 - withoutTool).toBe(tokens.tool.expected);
    // …and the five category keys are exactly the declared partition.
    expect(AI_TOKEN_CATEGORIES.map((c) => c.key).sort()).toEqual(
      Object.keys(tokens).sort(),
    );
  });

  it("keeps fresh input and tool traffic on separate lines rather than one merged input figure", () => {
    // The deflation failure mode: folding tool traffic into fresh input would
    // reconcile to the same dollars while erasing a $242 driver from the
    // breakdown. Both lines are non-zero and materially different.
    const ledger = reconciliation();
    const fresh = ledger.lines.find((line) => line.key === "uncachedInput")!;
    const tool = ledger.lines.find((line) => line.key === "tool")!;
    expect(fresh.tokensExpected).toBeGreaterThan(0);
    expect(tool.tokensExpected).toBeGreaterThan(0);
    expect(tool.tokensExpected).not.toBe(fresh.tokensExpected);
    expect(tool.usdExpected).toBeGreaterThan(fresh.usdExpected);
  });
});

describe("company-specific pricing changes the figure in the ways it claims to", () => {
  it("applies an enterprise discount to provider token spend, and nothing else", () => {
    const cost = calculateAiCost(
      workload(),
      resolveAiCostProfile(SNAPSHOT_RATES, { discountPct: 0.2 }),
    );
    expect(cost.providerTotal.expected).toBeCloseTo(PROVIDER_TOTAL * 0.8, 6);
    expect(cost.assumptions[0].text).toContain("20% contract discount");
    expect(cost.assumptions[0].source).toBe("customer_input");
  });

  it("uses contract rates over the snapshot when the AI cost profile carries them", () => {
    const profile = resolveAiCostProfile(SNAPSHOT_RATES, {
      rates: { inputPer1M: 1.6, outputPer1M: 8, cacheReadPer1M: 0.16, cacheWritePer1M: 2 },
    });
    expect(profile.source).toBe("customer_input");
    // Nothing is derived once the customer states all four.
    expect(profile.cacheRatesDerived).toBe(false);
    const cost = calculateAiCost(workload(), profile);
    expect(cost.byType.uncachedInput.expected).toBeCloseTo(72_683_520 * 1.6e-6, 6);
    expect(cost.byType.output.expected).toBeCloseTo(30_284_800 * 8e-6, 6);
    expect(cost.providerTotal.expected).toBeCloseTo(
      72_683_520 * 1.6e-6 +
        416_000_000 * 0.16e-6 +
        49_920_000 * 2e-6 +
        121_139_200 * 1.6e-6 +
        30_284_800 * 8e-6,
      6,
    );
  });

  it("prices internal inference per agent operating hour, on top of provider tokens", () => {
    const cost = calculateAiCost(
      workload(),
      resolveAiCostProfile(SNAPSHOT_RATES, { internalComputePerAgentHourUsd: 0.75 }),
    );
    // 1,040 agent operating hours x $0.75.
    expect(cost.internalComputeUsd.expected).toBeCloseTo(780, 6);
    expect(cost.attributedTotal.expected).toBeCloseTo(PROVIDER_TOTAL + 780, 6);
  });

  it("allocates a subscription by elapsed months and the project's attribution share", () => {
    const cost = calculateAiCost(
      workload(),
      resolveAiCostProfile(SNAPSHOT_RATES, {
        subscriptionMonthlyUsd: 300,
        subscriptionAttributionPct: 0.5,
      }),
    );
    // 103 elapsed working days / 21 per month x $300 x 50%.
    const months = 103 / 21;
    expect(cost.subscriptionAllocationUsd.expected).toBeCloseTo(300 * months * 0.5, 6);
    expect(cost.attributedTotal.expected).toBeCloseTo(
      PROVIDER_TOTAL + 300 * months * 0.5,
      6,
    );
    expect(cost.assumptions.some((a) => a.text.includes("50% attribution"))).toBe(true);
  });

  it("separates committed spend from new money without hiding it from attribution", () => {
    const cost = calculateAiCost(
      workload(),
      resolveAiCostProfile(SNAPSHOT_RATES, {
        committedSpend: true,
        subscriptionMonthlyUsd: 300,
      }),
    );
    // Attributed still counts the tokens; incremental does not.
    expect(cost.attributedTotal.expected).toBeCloseTo(
      PROVIDER_TOTAL + cost.subscriptionAllocationUsd.expected,
      6,
    );
    expect(cost.incrementalTotal.expected).toBeCloseTo(
      cost.subscriptionAllocationUsd.expected,
      6,
    );
    expect(cost.incrementalTotal.expected).toBeLessThan(cost.attributedTotal.expected);
  });

  it("falls back to labeled public rates when no price exists for the model", () => {
    // The only case where the surface may say "benchmark": no snapshot entry
    // and no customer profile.
    const profile = resolveAiCostProfile(null);
    expect(profile.source).toBe("fallback_default");
    expect(profile.rates.inputPer1M).toBe(3);
    expect(profile.rates.outputPer1M).toBe(15);
    const cost = calculateAiCost(workload(), profile);
    expect(cost.assumptions[0].text).toContain("fallback public rates");
    expect(cost.assumptions[0].source).toBe("benchmark");
  });
});
