/**
 * QUESTION A — the token-category PARTITION, pinned structurally.
 *
 * `ai-cost-reconciliation.test.ts` proves the displayed $898.49 recomputes
 * from the token table and the rates. That is a multiplication check, and it
 * would pass just as happily on a table that counted tool traffic twice — the
 * dollars would still add up, they would simply be the wrong dollars.
 *
 * This file pins the thing the multiplication cannot see: that the five
 * categories are DISJOINT, and specifically that "tool tokens" are their own
 * billed category rather than something already sitting inside fresh or
 * cached context.
 *
 * THE VERDICT (also stated in the ai-usage.ts module header and rendered by
 * `reconcileAiUsage`): tool traffic is a separate, disjoint category, billed
 * at the INPUT rate. The provider's single `input_tokens` line is
 * `uncachedInput + tool`, so modeling them apart PARTITIONS that line rather
 * than adding a charge on top of it.
 *
 * THE METHOD. A double-count and a silent fold are both failures of
 * INDEPENDENCE between the benchmark knobs and the output categories, so the
 * test perturbs one knob at a time and requires that exactly one category
 * moves. If `tool` were folded into `uncachedInput`, bumping the tool
 * benchmark would move fresh input (or nothing at all). If it were counted in
 * both, bumping it would move two categories. Either way these tests fail.
 */
import { describe, expect, it } from "vitest";

import {
  AI_TOKEN_CATEGORIES,
  DEFAULT_AI_USAGE_BENCHMARKS,
  calculateAiCost,
  estimateAiUsage,
  inferAiWorkload,
  reconcileAiUsage,
  resolveAiCostProfile,
  type AiTokenCategoryKey,
  type AiUsageBenchmarks,
  type EstimateAiUsageInputs,
} from "./ai-usage";
import type { Assignment, WorkPacket } from "./types";

const PRICING = { inputPer1M: 3, outputPer1M: 15 };
const BANDS = ["optimistic", "expected", "pessimistic"] as const;
const KEYS: AiTokenCategoryKey[] = [
  "uncachedInput",
  "cachedRead",
  "cacheWrite",
  "tool",
  "output",
];

function packet(id: string, effortExpected: number): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "feature",
    effortHours: {
      optimistic: effortExpected / 1.4,
      expected: effortExpected,
      pessimistic: effortExpected * 1.4,
    },
    aiSuitability: 0.7,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
  };
}

function aiAssignment(packetId: string): Assignment {
  return { packetId, resourceRef: "ai", share: 1, executionMode: "ai_generation" };
}

function inputs(overrides: Partial<EstimateAiUsageInputs> = {}): EstimateAiUsageInputs {
  const packets = Array.from({ length: 8 }, (_, i) => packet(`p${i + 1}`, 50));
  return {
    templateId: "ai_heavy",
    packets,
    assignments: packets.map((p) => aiAssignment(p.id)),
    durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
    agentQuantity: 4,
    modelId: "anthropic/claude-sonnet-5",
    aiPricing: PRICING,
    ...overrides,
  };
}

function withPerLoop(
  key: "uncachedInput" | "cachedRead" | "tool" | "output",
  factor: number,
): AiUsageBenchmarks {
  const base = DEFAULT_AI_USAGE_BENCHMARKS.perLoopTokens[key];
  return {
    ...DEFAULT_AI_USAGE_BENCHMARKS,
    perLoopTokens: {
      ...DEFAULT_AI_USAGE_BENCHMARKS.perLoopTokens,
      [key]: {
        optimistic: base.optimistic * factor,
        expected: base.expected * factor,
        pessimistic: base.pessimistic * factor,
      },
    },
  };
}

describe("token categories are a partition — one knob moves exactly one category", () => {
  const baseline = inferAiWorkload(inputs())!;

  /**
   * `cacheWrite` is DEFINED as a fraction of `cachedRead`, so moving the
   * cached-read knob moves both. That is a stated derivation, not an overlap:
   * the two sit on different provider lines at different rates and neither
   * contains the other's tokens. Every other knob owns exactly one category.
   */
  const expectedMovers: Record<string, AiTokenCategoryKey[]> = {
    uncachedInput: ["uncachedInput"],
    cachedRead: ["cachedRead", "cacheWrite"],
    tool: ["tool"],
    output: ["output"],
  };

  for (const knob of ["uncachedInput", "cachedRead", "tool", "output"] as const) {
    it(`the ${knob} benchmark moves ${expectedMovers[knob].join(" + ")} and nothing else`, () => {
      const bumped = inferAiWorkload(inputs({ benchmarks: withPerLoop(knob, 3) }))!;
      const moved = KEYS.filter(
        (key) => bumped.tokensByType[key].expected !== baseline.tokensByType[key].expected,
      );
      expect(moved.sort()).toEqual([...expectedMovers[knob]].sort());
      // …and the categories it moved moved by exactly the knob's factor.
      for (const key of expectedMovers[knob]) {
        expect(bumped.tokensByType[key].expected).toBeCloseTo(
          baseline.tokensByType[key].expected * 3,
          6,
        );
      }
    });
  }

  it("zeroing the tool benchmark removes exactly the tool tokens — nothing hides elsewhere", () => {
    // The decisive double-count probe. If tool traffic were ALSO inside fresh
    // input, the total would fall by LESS than the tool line (the duplicate
    // would survive). If tool were merely a re-labeled slice of fresh input,
    // fresh input would move too.
    const zeroed = inferAiWorkload(inputs({ benchmarks: withPerLoop("tool", 0) }))!;
    for (const band of BANDS) {
      expect(zeroed.tokensByType.tool[band]).toBe(0);
      expect(baseline.totalTokens[band] - zeroed.totalTokens[band]).toBeCloseTo(
        baseline.tokensByType.tool[band],
        6,
      );
      expect(zeroed.tokensByType.uncachedInput[band]).toBe(
        baseline.tokensByType.uncachedInput[band],
      );
      expect(zeroed.tokensByType.cachedRead[band]).toBe(baseline.tokensByType.cachedRead[band]);
    }
  });

  it("the five categories sum to the total in every band, with nothing left over", () => {
    for (const band of BANDS) {
      const sum = KEYS.reduce((total, key) => total + baseline.tokensByType[key][band], 0);
      expect(sum).toBeCloseTo(baseline.totalTokens[band], 6);
    }
    expect(AI_TOKEN_CATEGORIES.map((c) => c.key).sort()).toEqual([...KEYS].sort());
  });
});

describe("tool traffic is billed as input, on the provider's input line", () => {
  it("prices tool tokens at exactly the fresh-input rate", () => {
    const workload = inferAiWorkload(inputs())!;
    const profile = resolveAiCostProfile(PRICING);
    const cost = calculateAiCost(workload, profile);
    // Same rate, so the ratio of dollars equals the ratio of tokens.
    expect(cost.byType.tool.expected / cost.byType.uncachedInput.expected).toBeCloseTo(
      workload.tokensByType.tool.expected / workload.tokensByType.uncachedInput.expected,
      9,
    );
    expect(cost.byType.tool.expected).toBeCloseTo(
      (workload.tokensByType.tool.expected * profile.rates.inputPer1M) / 1e6,
      9,
    );
  });

  it("reports the invoice's input line as fresh input plus tool traffic", () => {
    const workload = inferAiWorkload(inputs())!;
    const profile = resolveAiCostProfile(PRICING);
    const ledger = reconcileAiUsage(workload, calculateAiCost(workload, profile), profile);

    expect(ledger.billedInputTokens).toBeCloseTo(
      workload.tokensByType.uncachedInput.expected + workload.tokensByType.tool.expected,
      6,
    );
    const inputLines = ledger.lines.filter((line) => line.providerLine === "input_tokens");
    expect(inputLines.map((line) => line.key).sort()).toEqual(["tool", "uncachedInput"]);
    expect(inputLines.reduce((sum, line) => sum + line.tokensExpected, 0)).toBeCloseTo(
      ledger.billedInputTokens,
      6,
    );
    // Each remaining category maps to its own distinct provider line.
    const lines = ledger.lines.map((line) => line.providerLine);
    expect(new Set(lines).size).toBe(4);
  });

  it("reconciles the ledger back to the reported totals", () => {
    const estimate = estimateAiUsage(inputs())!;
    const profile = resolveAiCostProfile(PRICING);
    const ledger = reconcileAiUsage(estimate.workload, estimate.cost, profile);
    expect(ledger.reconciles).toBe(true);
    expect(ledger.totalTokens).toBeCloseTo(estimate.workload.totalTokens.expected, 6);
    expect(ledger.providerTotalUsd).toBeCloseTo(estimate.cost.providerTotal.expected, 6);
  });
});

/**
 * The retry/cache convention, pinned so it cannot drift silently.
 *
 * The estimator scales the NON-CACHED components by retry × review and leaves
 * cached reads on the loop count. The alternative reading — every extra turn
 * is an extra request, and providers bill cache reads per request — is
 * documented in the module header with its quantified effect (+27% tokens,
 * +4.2% cost on the reconciled reference case). It is NOT applied, because no
 * evidence this system holds settles the question and a 27% move on an
 * unevidenced reading is exactly the unsupported adjustment the accuracy
 * standard forbids.
 *
 * These tests exist so that whichever way that question is eventually
 * settled, it is settled deliberately.
 */
describe("the retry/cache convention is explicit, not accidental", () => {
  it("retries scale fresh input, tool and output — and today do not scale cache reads", () => {
    const base = inferAiWorkload(inputs())!;
    const moreRetries = inferAiWorkload(
      inputs({
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          retryDebugMultiplier: { optimistic: 2.3, expected: 2.6, pessimistic: 3.1 },
        },
      }),
    )!;
    // Non-cached components double with the doubled retry multiplier…
    for (const key of ["uncachedInput", "tool", "output"] as const) {
      expect(moreRetries.tokensByType[key].expected).toBeCloseTo(
        base.tokensByType[key].expected * 2,
        6,
      );
    }
    // …and the cached pair does not move at all. THIS is the convention.
    expect(moreRetries.tokensByType.cachedRead.expected).toBe(
      base.tokensByType.cachedRead.expected,
    );
    expect(moreRetries.tokensByType.cacheWrite.expected).toBe(
      base.tokensByType.cacheWrite.expected,
    );
  });

  it("reports the effective iteration multiplier and the per-request context it implies", () => {
    const workload = inferAiWorkload(inputs())!;
    expect(workload.iterationMultiplier.expected).toBeCloseTo(1.3 * 1.12, 9);
    expect(workload.retryDebugMultiplier).toEqual(DEFAULT_AI_USAGE_BENCHMARKS.retryDebugMultiplier);
    expect(workload.reviewIterationMultiplier).toEqual(
      DEFAULT_AI_USAGE_BENCHMARKS.reviewIterationMultiplier,
    );
    // Requests = loops × iterations; per-request context is the input side
    // divided by them. At the default benchmarks that is ~50k — a normal
    // agentic turn, and the figure Layer 3 bounds independently.
    const inputSide =
      workload.tokensByType.uncachedInput.expected +
      workload.tokensByType.cachedRead.expected +
      workload.tokensByType.tool.expected;
    expect(workload.contextPerRequestTokens).toBeCloseTo(
      inputSide / (workload.loops * workload.iterationMultiplier.expected),
      6,
    );
    expect(workload.contextPerRequestTokens).toBeGreaterThan(40_000);
    expect(workload.contextPerRequestTokens).toBeLessThan(70_000);
  });

  it("quantifies the alternative reading rather than leaving it as prose", () => {
    // The alternative: every extra turn is an extra REQUEST, so cache READS
    // scale with iterations. Cache WRITES do not — a retry reuses the cache
    // entry it already paid to create. Computed here from the estimate's own
    // categories so the module header's +27% / +4.2% is a checked number
    // rather than a promise.
    const estimate = estimateAiUsage(inputs())!;
    const tokens = estimate.workload.tokensByType;
    const iterations = estimate.workload.iterationMultiplier.expected;

    const alternativeTokens =
      tokens.uncachedInput.expected +
      tokens.cachedRead.expected * iterations +
      tokens.cacheWrite.expected +
      tokens.tool.expected +
      tokens.output.expected;
    expect(alternativeTokens / estimate.workload.totalTokens.expected - 1).toBeCloseTo(0.275, 3);

    // Dollars, at the reference case's own snapshot rates ($2/M input,
    // $10/M output, cache read/write derived at 10%/125% of input).
    const usd = (t: number, rate: number) => (t * rate) / 1e6;
    const current =
      usd(tokens.uncachedInput.expected, 2) +
      usd(tokens.cachedRead.expected, 0.2) +
      usd(tokens.cacheWrite.expected, 2.5) +
      usd(tokens.tool.expected, 2) +
      usd(tokens.output.expected, 10);
    const alternative =
      usd(tokens.uncachedInput.expected, 2) +
      usd(tokens.cachedRead.expected * iterations, 0.2) +
      usd(tokens.cacheWrite.expected, 2.5) +
      usd(tokens.tool.expected, 2) +
      usd(tokens.output.expected, 10);
    expect(alternative / current - 1).toBeCloseTo(0.042, 3);

    // Both readings sit inside the validated burn band — which is exactly why
    // Layer 3 cannot settle the question, and why it is reported as open
    // rather than decided by whichever number looks better.
    for (const total of [estimate.workload.totalTokens.expected, alternativeTokens]) {
      const burn = total / estimate.workload.agentHours;
      expect(burn).toBeGreaterThan(300_000);
      expect(burn).toBeLessThan(900_000);
    }
    expect(estimate.validation.status).toBe("passed");
  });
});
