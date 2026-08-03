import { describe, expect, it } from "vitest";

import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  estimateAiUsage,
  resolveAiCostProfile,
  type AiUsageBenchmarks,
  type EstimateAiUsageInputs,
} from "./ai-usage";
import { T } from "./triplet";
import type { Assignment, WorkPacket } from "./types";

const PRICING = { inputPer1M: 3, outputPer1M: 15 };

function packet(id: string, effortExpected: number, overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "feature",
    effortHours: {
      optimistic: Math.round((effortExpected / 1.4) * 100) / 100,
      expected: effortExpected,
      pessimistic: Math.round(effortExpected * 1.4 * 100) / 100,
    },
    aiSuitability: 0.7,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
    ...overrides,
  };
}

function aiAssignment(packetId: string, share = 1): Assignment {
  return { packetId, resourceRef: "ai", share, executionMode: "ai_generation" };
}

function humanAssignment(packetId: string, share = 1): Assignment {
  return { packetId, resourceRef: "eng", share, executionMode: "human" };
}

/**
 * The spec's scale-sanity anchor: ai_heavy, 4 agents, 25 working days
 * (5-week expected duration), all work AI-executed, 800 agent operating
 * hours.
 *
 * plan-engine-v8: the 800 comes from the WORK — 8 packets × 50
 * human-equivalent effort-hours = 400 AI effort-hours × 2 operating hours
 * each. It used to come from `4 agents × 8 active hours × 25 days`, which
 * made the per-packet effort inert, so the fixture carried 100h packets
 * (800 AI effort-hours) while being priced as if it carried 400. The
 * anchor's scale claim — 800 agent-hours, 6,400 loops, 300–600M tokens,
 * $700–$2,500 — is unchanged; the fixture now actually contains the work
 * that produces it.
 */
function anchorInputs(overrides: Partial<EstimateAiUsageInputs> = {}): EstimateAiUsageInputs {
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

const BANDS = ["optimistic", "expected", "pessimistic"] as const;

describe("estimateAiUsage — scale anchors", () => {
  it("returns null when the plan has no AI-executed work (engineer_only)", () => {
    const inputs = anchorInputs();
    expect(
      estimateAiUsage({
        ...inputs,
        templateId: "engineer_only",
        assignments: inputs.packets.map((p) => humanAssignment(p.id)),
      }),
    ).toBeNull();
    expect(estimateAiUsage({ ...inputs, agentQuantity: 0 })).toBeNull();
  });

  it("ai_heavy 4 agents × 8h × 25 working days lands at hundreds of millions of tokens, hundreds-to-low-thousands of dollars", () => {
    const estimate = estimateAiUsage(anchorInputs())!;
    const { workload, cost, validation } = estimate;

    expect(workload.agents).toBe(4);
    expect(workload.activeHoursPerDay).toBe(8);
    expect(workload.workingDays).toBe(25);
    expect(workload.agentHours).toBe(800);
    expect(workload.loops).toBe(6400); // 8 loops/hour, medium complexity

    // Spec anchor: expected tokens within 300–600M …
    expect(workload.totalTokens.expected).toBeGreaterThanOrEqual(300e6);
    expect(workload.totalTokens.expected).toBeLessThanOrEqual(600e6);
    // … and provider cost within $700–$2,500 at in=3/out=15, cacheRead=0.3,
    // cacheWrite=3.75 per 1M (derived 10%/125% of input).
    expect(cost.providerTotal.expected).toBeGreaterThanOrEqual(700);
    expect(cost.providerTotal.expected).toBeLessThanOrEqual(2500);

    expect(validation.status).toBe("passed");
    expect(validation.revisions).toBe(0);
    expect(validation.unresolved).toEqual([]);
    expect(estimate.audit).toHaveLength(1);
    expect(estimate.audit[0].change).toBe("validation passed");

    // Every assumption is labeled with a real source.
    const sources = new Set(estimate.assumptions.map((a) => a.source));
    expect(estimate.assumptions.length).toBeGreaterThan(0);
    expect(sources.has("benchmark")).toBe(true);
    for (const source of sources) {
      expect(["benchmark", "company_history", "customer_input", "derived", "pricing_snapshot"]).toContain(source);
    }
    // Rates came from the pricing snapshot, cache rates derived from it.
    expect(estimate.assumptions.some((a) => a.source === "pricing_snapshot")).toBe(true);
    expect(
      estimate.assumptions.some((a) => a.source === "derived" && a.text.includes("derived from pricing snapshot")),
    ).toBe(true);
  });

  it("reconciles exactly: token types sum to totals, cost types sum to provider, components sum to attributed", () => {
    const estimate = estimateAiUsage(anchorInputs())!;
    const { workload, cost } = estimate;
    for (const band of BANDS) {
      const tokenSum = Object.values(workload.tokensByType).reduce((sum, t) => sum + t[band], 0);
      expect(tokenSum).toBeCloseTo(workload.totalTokens[band], 6);
      const costSum = Object.values(cost.byType).reduce((sum, t) => sum + t[band], 0);
      expect(costSum).toBeCloseTo(cost.providerTotal[band], 6);
      expect(
        cost.providerTotal[band] + cost.internalComputeUsd[band] + cost.subscriptionAllocationUsd[band],
      ).toBeCloseTo(cost.attributedTotal[band], 6);
      // No committed spend: incremental equals attributed.
      expect(cost.incrementalTotal[band]).toBeCloseTo(cost.attributedTotal[band], 6);
    }
    expect(T.isValid(workload.totalTokens)).toBe(true);
    expect(T.isValid(cost.providerTotal)).toBe(true);
    expect(T.isValid(cost.attributedTotal)).toBe(true);
  });

  it("a balanced hybrid consumes fewer tokens than ai_heavy for the same scope", () => {
    const aiHeavy = estimateAiUsage(anchorInputs())!;
    const inputs = anchorInputs();
    const hybrid = estimateAiUsage({
      ...inputs,
      templateId: "balanced_hybrid",
      agentQuantity: 2,
      assignments: inputs.packets.flatMap((p) => [aiAssignment(p.id, 0.5), humanAssignment(p.id, 0.5)]),
    })!;
    expect(hybrid.workload.strategy).toBe("scaled");
    expect(hybrid.workload.totalTokens.expected).toBeLessThan(aiHeavy.workload.totalTokens.expected);
  });

  it("handles a billions-of-tokens scenario (40 weeks, high context) finitely and safely", () => {
    const benchmarks: AiUsageBenchmarks = {
      ...DEFAULT_AI_USAGE_BENCHMARKS,
      perLoopTokens: {
        ...DEFAULT_AI_USAGE_BENCHMARKS.perLoopTokens,
        cachedRead: { optimistic: 100_000, expected: 150_000, pessimistic: 250_000 },
      },
    };
    const estimate = estimateAiUsage(
      anchorInputs({
        durationWeeks: { optimistic: 30, expected: 40, pessimistic: 55 },
        agentQuantity: 8, // capped at 4 concurrent
        benchmarks,
      }),
    )!;
    expect(estimate.workload.agents).toBe(4);
    expect(estimate.workload.totalTokens.expected).toBeGreaterThan(1e9);
    for (const band of BANDS) {
      expect(Number.isFinite(estimate.workload.totalTokens[band])).toBe(true);
      expect(Number.isFinite(estimate.cost.attributedTotal[band])).toBe(true);
      expect(estimate.cost.attributedTotal[band]).toBeGreaterThanOrEqual(0);
    }
    expect(estimate.workload.totalTokens.pessimistic).toBeLessThan(2 ** 50);
    expect(estimate.validation.status).toBe("passed");
  });

  it("is deterministic", () => {
    const a = JSON.stringify(estimateAiUsage(anchorInputs()));
    const b = JSON.stringify(estimateAiUsage(anchorInputs()));
    expect(a).toBe(b);
  });
});

describe("estimateAiUsage — monotonicity", () => {
  it("a higher retry multiplier never lowers cost", () => {
    const base = estimateAiUsage(anchorInputs())!;
    const bumped = estimateAiUsage(
      anchorInputs({
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          retryDebugMultiplier: T.scale(DEFAULT_AI_USAGE_BENCHMARKS.retryDebugMultiplier, 1.25),
        },
      }),
    )!;
    expect(bumped.cost.providerTotal.expected).toBeGreaterThanOrEqual(base.cost.providerTotal.expected);
    expect(bumped.workload.totalTokens.expected).toBeGreaterThanOrEqual(base.workload.totalTokens.expected);
  });

  it("a longer OR shorter duration never lowers tokens — the same AI work bills the same", () => {
    const base = estimateAiUsage(anchorInputs())!;
    const longer = estimateAiUsage(
      anchorInputs({ durationWeeks: { optimistic: 6, expected: 7.5, pessimistic: 10 } }),
    )!;
    const shorter = estimateAiUsage(
      anchorInputs({ durationWeeks: { optimistic: 0.8, expected: 1, pessimistic: 1.4 } }),
    )!;
    // plan-engine-v8: elapsed calendar is not an input to consumption in
    // either direction, so both probes are EQUAL — which satisfies
    // "never lower" and is the property the reported defect violated twice
    // (inflating on a stretch, deflating on a compression).
    for (const probe of [longer, shorter]) {
      expect(probe.workload.agentHours).toBe(base.workload.agentHours);
      expect(probe.workload.totalTokens.expected).toBe(base.workload.totalTokens.expected);
      expect(probe.cost.providerTotal.expected).toBe(base.cost.providerTotal.expected);
    }
    // The compressed probe's calendar genuinely cannot hold those hours —
    // reported as a note, never as a discount.
    expect(shorter.workload.exceedsCalendarCapacity).toBe(true);
    expect(longer.workload.exceedsCalendarCapacity).toBe(false);
  });

  it("more concurrency (below the cap) never lowers tokens", () => {
    const two = estimateAiUsage(anchorInputs({ agentQuantity: 2 }))!;
    const three = estimateAiUsage(anchorInputs({ agentQuantity: 3 }))!;
    expect(three.workload.totalTokens.expected).toBeGreaterThanOrEqual(two.workload.totalTokens.expected);
  });
});

describe("estimateAiUsage — Layer 3 validation and revision", () => {
  it("rejects and revises a Layer-1 output rigged to the retired ~45k tokens/effort-hour scale", () => {
    // 1 agent on 40 AI effort-hours ⇒ 80 agent operating hours across a
    // multi-week sustained plan, calibrated to the OLD formula's burn:
    // 80 agent-hours × 45k ⇒ 3.6M tokens ⇒ ~$7 of provider usage.
    // Validation must fail this and revise upward.
    const rigged = Array.from({ length: 8 }, (_, i) => packet(`rig${i + 1}`, 5));
    const estimate = estimateAiUsage(
      anchorInputs({
        packets: rigged,
        assignments: rigged.map((p) => aiAssignment(p.id)),
        agentQuantity: 1,
        durationWeeks: { optimistic: 1.6, expected: 2, pessimistic: 3 },
        calibration: { tokensPerAgentHour: 45_000 },
      }),
    )!;
    expect(estimate.workload.agentHours).toBe(80);

    const initialCodes = estimate.audit[0].failures.map((f) => f.code);
    expect(initialCodes).toContain("BURN_OUT_OF_RANGE");
    expect(initialCodes).toContain("SCALE_IMPLAUSIBLY_SMALL");
    expect(initialCodes).toContain("TOP_DOWN_MISMATCH");

    expect(estimate.validation.status).toBe("revised");
    expect(estimate.validation.revisions).toBeGreaterThanOrEqual(1);
    expect(estimate.validation.unresolved).toEqual([]);
    expect(estimate.audit.length).toBeGreaterThanOrEqual(2);
    expect(estimate.audit.some((a) => a.change.includes("revised Layer-1 burn"))).toBe(true);

    // Revised upward to a plausible sustained burn: at least the benchmark
    // floor of 300k tokens per agent-hour, and out of the trivial-cost zone.
    expect(estimate.workload.totalTokens.expected).toBeGreaterThanOrEqual(80 * 300_000);
    expect(estimate.cost.providerTotal.expected).toBeGreaterThanOrEqual(50);
    expect(
      estimate.assumptions.some((a) => a.source === "derived" && a.text.includes("revised")),
    ).toBe(true);
  });

  it("detects one-call-per-task workloads (loops < AI-assigned items) and floors the loops", () => {
    const estimate = estimateAiUsage(
      anchorInputs({
        agentQuantity: 1,
        durationWeeks: { optimistic: 0.8, expected: 1, pessimistic: 1.4 },
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          loopsPerHourByComplexity: { simple: 0.001, medium: 0.001, complex: 0.001 },
        },
      }),
    )!;
    const allCodes = estimate.audit.flatMap((a) => a.failures.map((f) => f.code));
    expect(allCodes).toContain("ONE_CALL_PER_TASK");
    expect(estimate.workload.loops).toBeGreaterThanOrEqual(8); // ≥ one per AI item
    expect(estimate.validation.status).toBe("revised");
  });

  it("returns status unresolved with notes and a best-supported range when validators conflict", () => {
    // A degenerate top-down anchor of 1 token/agent-hour cannot be
    // reconciled with the burn floor: revision oscillates and gives up.
    const estimate = estimateAiUsage(
      anchorInputs({
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          topDownBurnPerAgentHour: { optimistic: 1, expected: 1, pessimistic: 1 },
        },
      }),
    )!;
    expect(estimate.validation.status).toBe("unresolved");
    expect(estimate.validation.revisions).toBeLessThanOrEqual(3);
    expect(estimate.validation.unresolved.length).toBeGreaterThan(0);
    expect(estimate.validation.failures.length).toBeGreaterThan(0);
    // The best-supported range is still finite and usable.
    for (const band of BANDS) {
      expect(Number.isFinite(estimate.workload.totalTokens[band])).toBe(true);
      expect(Number.isFinite(estimate.cost.attributedTotal[band])).toBe(true);
    }
  });

  it("caps revisions at 3", () => {
    const estimate = estimateAiUsage(
      anchorInputs({
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          topDownBurnPerAgentHour: { optimistic: 1, expected: 1, pessimistic: 1 },
        },
      }),
    )!;
    expect(estimate.validation.revisions).toBeLessThanOrEqual(3);
    // audit: one entry per applied revision plus the terminal entry.
    expect(estimate.audit.length).toBeLessThanOrEqual(4);
  });
});

describe("calculateAiCost — cost profile economics", () => {
  it("applies customer rates, discount, internal compute, subscription, and committed spend", () => {
    const estimate = estimateAiUsage(
      anchorInputs({
        aiPricing: PRICING,
        costProfile: {
          rates: { inputPer1M: 2, outputPer1M: 10, cacheReadPer1M: 0.2, cacheWritePer1M: 2.5 },
          discountPct: 0.5,
          internalComputePerAgentHourUsd: 1,
          subscriptionMonthlyUsd: 2_100,
          subscriptionAttributionPct: 0.5,
          committedSpend: true,
        },
      }),
    )!;
    const { workload, cost } = estimate;

    // Internal compute: 800 agent-hours × $1.
    expect(cost.internalComputeUsd.expected).toBeCloseTo(800, 6);
    // Subscription: $2,100/month × (25 working days / 21) × 50%.
    expect(cost.subscriptionAllocationUsd.expected).toBeCloseTo(2_100 * (25 / 21) * 0.5, 6);
    // Provider spend is discounted 50%: re-derive from the token totals.
    const undiscounted =
      (workload.tokensByType.uncachedInput.expected * 2 +
        workload.tokensByType.cachedRead.expected * 0.2 +
        workload.tokensByType.cacheWrite.expected * 2.5 +
        workload.tokensByType.tool.expected * 2 +
        workload.tokensByType.output.expected * 10) /
      1_000_000;
    expect(cost.providerTotal.expected).toBeCloseTo(undiscounted * 0.5, 6);
    // Committed spend: incremental excludes provider tokens.
    for (const band of BANDS) {
      expect(cost.incrementalTotal[band]).toBeCloseTo(
        cost.internalComputeUsd[band] + cost.subscriptionAllocationUsd[band],
        6,
      );
      expect(cost.incrementalTotal[band]).toBeLessThan(cost.attributedTotal[band]);
    }
    expect(estimate.assumptions.some((a) => a.text.includes("committed-spend"))).toBe(true);
    expect(estimate.assumptions.some((a) => a.text.includes("Internal inference"))).toBe(true);
    expect(estimate.assumptions.some((a) => a.text.includes("subscription"))).toBe(true);
  });
});

describe("resolveAiCostProfile", () => {
  it("derives cache rates from the pricing snapshot when no override exists", () => {
    const profile = resolveAiCostProfile(PRICING);
    expect(profile.source).toBe("pricing_snapshot_default");
    expect(profile.rates.inputPer1M).toBe(3);
    expect(profile.rates.outputPer1M).toBe(15);
    expect(profile.rates.cacheReadPer1M).toBeCloseTo(0.3, 10); // 10% of input
    expect(profile.rates.cacheWritePer1M).toBeCloseTo(3.75, 10); // 125% of input
    expect(profile.cacheRatesDerived).toBe(true);
  });

  it("prefers customer rates over the snapshot and keeps provided cache rates", () => {
    const profile = resolveAiCostProfile(PRICING, {
      rates: { inputPer1M: 5, cacheReadPer1M: 1 },
    });
    expect(profile.source).toBe("customer_input");
    expect(profile.rates.inputPer1M).toBe(5);
    expect(profile.rates.outputPer1M).toBe(15); // snapshot fills the gap
    expect(profile.rates.cacheReadPer1M).toBe(1);
    expect(profile.rates.cacheWritePer1M).toBeCloseTo(6.25, 6); // derived from 5
    expect(profile.cacheRatesDerived).toBe(false);
  });

  it("falls back to labeled public anchor rates when nothing is available", () => {
    const profile = resolveAiCostProfile(null);
    expect(profile.source).toBe("fallback_default");
    expect(profile.rates.inputPer1M).toBe(3);
    expect(profile.rates.outputPer1M).toBe(15);
  });
});
