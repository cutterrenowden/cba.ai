/**
 * Pass-3 Part 14 — 30-scenario engine matrix for the three-layer AI-usage
 * estimator (ai-usage.ts). Every required scenario is an assertable test;
 * this map is the audit trail (EXISTS = covered by a pre-existing test,
 * NEW = added here).
 *
 *  S1  Tiny 1-agent few-day hybrid            NEW    "S1: tiny project — 1 agent, few days, hybrid — small but above the plausibility floor"
 *  S2  Small team, 2-week ai_heavy            NEW    "S2: small team 2-week ai_heavy — ~100M tokens, low hundreds of dollars"
 *  S3  Mid-size 4-agent anchor (~530M)        EXISTS ai-usage.test.ts "ai_heavy 4 agents × 8h × 25 working days lands at hundreds of millions of tokens, hundreds-to-low-thousands of dollars" (6,400 loops × ~83k tokens/loop = ~531M expected)
 *  S4  500-engineer 40-week program           NEW    "S4: 500-engineer 40-week ai_heavy program — billions of tokens, finite, Number-safe" (also EXISTS, modified benchmarks: ai-usage.test.ts "handles a billions-of-tokens scenario (40 weeks, high context) finitely and safely")
 *  S5  Very long duration (72+ weeks)         NEW    "S5: very long duration (78 weeks) — no overflow, monotone vs 40 weeks"
 *  S6  High cache-hit variant                 NEW    "S6/S7: high-cache vs low-cache token mix at the same scope — low-cache costs more per token"
 *  S7  Low cache-hit variant                  NEW    (same test as S6 — the two variants are asserted against each other)
 *  S8  Model mix between cheap/expensive      NEW    "S8: blended sonnet/opus-class rates price between the all-cheap and all-expensive bounds"
 *  S9  Pricier mix ⇒ cost non-decreasing      NEW    "S9: pricier rates never lower provider cost; engine monotonicity probes stay clean"
 *  S10 Internal model (zero provider rates)   NEW    "S10: internal model — internal compute only, zero provider rates, sane attributed vs incremental"
 *  S11 Committed spend                        EXISTS ai-usage.test.ts "applies customer rates, discount, internal compute, subscription, and committed spend" (incremental < attributed per band)
 *  S12 Enterprise discount 40%                NEW    "S12: a 40% enterprise discount prices provider tokens at exactly 0.6× undiscounted"
 *  S13 Subscription seats                     NEW    "S13: subscription allocates months × attribution, included in attributed, excluded from provider token cost" (also EXISTS combined: ai-usage.test.ts "applies customer rates, discount, internal compute, subscription, and committed spend")
 *  S14 Runaway agent (>5M tokens/agent-hour)  NEW    "S14: runaway calibrated burn (8M tokens/agent-hour) fails the scale bound and is revised down"
 *  S15 Implausibly small ($17 class)          EXISTS ai-usage.test.ts "rejects and revises a Layer-1 output rigged to the retired ~45k tokens/effort-hour scale" (BURN_OUT_OF_RANGE + SCALE_IMPLAUSIBLY_SMALL + TOP_DOWN_MISMATCH, revised upward, audited)
 *  S16 One-call-per-task detection            EXISTS ai-usage.test.ts "detects one-call-per-task workloads (loops < AI-assigned items) and floors the loops" (ONE_CALL_PER_TASK)
 *  S17 Zero-AI plan (engineer_only)           EXISTS ai-usage.test.ts "returns null when the plan has no AI-executed work (engineer_only)"; scenario.test.ts "gives engineer-only plans no estimate and a zero ai bucket"
 *  S18 Hybrid share scaling 25% vs 75%        NEW    "S18: hybrid AI-share scaling — a 25% AI share runs fewer agent-hours and tokens than 75%"
 *  S19 More agents ⇒ tokens non-decreasing    EXISTS ai-usage.test.ts "more concurrency (below the cap) never lowers tokens"
 *  S20 More retries ⇒ cost non-decreasing     EXISTS ai-usage.test.ts "a higher retry multiplier never lowers cost"
 *  S21 Longer duration ⇒ tokens non-decr.     EXISTS ai-usage.test.ts "more agent-hours (longer duration) never lower tokens"
 *  S22 Reconciliation (tokens + cost sums)    EXISTS ai-usage.test.ts "reconciles exactly: token types sum to totals, cost types sum to provider, components sum to attributed"; NEW supplement with nonzero internal/subscription: "S22: reconciliation holds exactly with internal compute, subscription, discount, and committed spend in play"
 *  S23 Cross-strategy ordering                EXISTS engine-level: ai-usage.test.ts "a balanced hybrid consumes fewer tokens than ai_heavy for the same scope"; scenario-level: scenario.test.ts "orders expected tokens engineer_only (0) <= balanced_hybrid <= ai_heavy at the same scope" (crossStrategyTokenWarnings)
 *  S24 Company-history calibration (800k)     NEW    "S24: company-history calibration at 800k tokens/agent-hour is used, labeled company_history, and passes"
 *  S25 Custom customer rates flow through     NEW    "S25: customer rates flow through to the cost math and are labeled customer_input" (also EXISTS: ai-usage.test.ts "applies customer rates…", "prefers customer rates over the snapshot…"; scenario.test.ts "estimates from the customer AI cost profile when the pricing snapshot is unavailable")
 *  S26 Extreme complexity (all complex)       NEW    "S26: all-complex items run 6 loops/hour with high multipliers and still validate"
 *  S27 All-simple items                       NEW    "S27: all-simple items run 10 loops/hour; per-loop tokens follow the complexity-independent benchmark"
 *  S28 Range integrity (low ≤ exp ≤ high)     NEW    "S28: optimistic ≤ expected ≤ pessimistic for every workload and cost triplet across scenarios"
 *  S29 Determinism                            EXISTS ai-usage.test.ts "is deterministic"
 *  S30 Validation audit structure             NEW    "S30: revised runs record step/failures/change in the audit; unresolved runs list unresolved notes" (also EXISTS partial: ai-usage.test.ts "returns status unresolved with notes and a best-supported range when validators conflict")
 *
 * plan-engine-v5 adds S31–S36 (work-bound operating hours) in the final
 * describe block below; S1, S4, S5 and S18 carry corrected-semantics
 * comments where the calendar stopped being the sole driver of agent-hours.
 */
import { describe, expect, it } from "vitest";

import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  calculateAiCost,
  estimateAiUsage,
  resolveAiCostProfile,
  type AiUsageBenchmarks,
  type AiUsageEstimate,
  type EstimateAiUsageInputs,
} from "./ai-usage";
import type { Triplet } from "@cba/contracts";

import { T } from "./triplet";
import type { Assignment, WorkPacket } from "./types";

const PRICING = { inputPer1M: 3, outputPer1M: 15 };
const PRICING_EXPENSIVE = { inputPer1M: 15, outputPer1M: 75 };
const PRICING_BLENDED = { inputPer1M: 9, outputPer1M: 45 }; // 50/50 sonnet/opus-class mix

const BANDS = ["optimistic", "expected", "pessimistic"] as const;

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
 * Same anchor as ai-usage.test.ts: ai_heavy, 4 agents, 5-week expected,
 * 400 AI effort-hours ⇒ 800 agent operating hours (see the note there on
 * why the per-packet effort moved from 100 to 50 in plan-engine-v8).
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

/** A 500-engineer, 40-week ai_heavy program (concurrency capped by the engine). */
function largeProgramInputs(overrides: Partial<EstimateAiUsageInputs> = {}): EstimateAiUsageInputs {
  const packets = Array.from({ length: 40 }, (_, i) => packet(`prog${i + 1}`, 400));
  return anchorInputs({
    packets,
    assignments: packets.map((p) => aiAssignment(p.id)),
    durationWeeks: { optimistic: 32, expected: 40, pessimistic: 52 },
    agentQuantity: 500,
    ...overrides,
  });
}

describe("AI-usage scenario matrix — size and duration (S1, S2, S4, S5)", () => {
  it("S1: tiny project — 1 agent, few days, hybrid — small but above the plausibility floor", () => {
    const packets = [packet("t1", 12), packet("t2", 12)];
    const estimate = estimateAiUsage(
      anchorInputs({
        templateId: "balanced_hybrid",
        packets,
        assignments: packets.flatMap((p) => [aiAssignment(p.id, 0.5), humanAssignment(p.id, 0.5)]),
        durationWeeks: { optimistic: 0.4, expected: 0.6, pessimistic: 1 },
        agentQuantity: 1,
      }),
    )!;
    expect(estimate).not.toBeNull();
    const { workload, cost, validation } = estimate;
    expect(workload.strategy).toBe("scaled");
    expect(workload.agents).toBe(1);
    // plan-engine-v5: workingDays is the plan's ELAPSED calendar (ceil(0.6 × 5)
    // = 3) for every strategy — the old "halve the calendar by the AI share"
    // haircut is gone, because the work-driven bound expresses the same fact
    // directly. plan-engine-v8: agent-hours ARE the work term (12 AI
    // effort-hours × 2 = 24); the calendar figure (1 × 8 × 3 = 24) is
    // reported alongside as information and happens to coincide here.
    expect(workload.workingDays).toBe(3);
    expect(workload.calendarCapacityHours).toBe(24);
    expect(workload.workDrivenAgentHours).toBe(24);
    expect(workload.agentHours).toBe(24);
    expect(workload.exceedsCalendarCapacity).toBe(false);
    // Tens of millions of tokens or below…
    expect(workload.totalTokens.expected).toBeGreaterThan(1e6);
    expect(workload.totalTokens.expected).toBeLessThanOrEqual(50e6);
    // …cost small but at/above the $0.05/agent-hour plausibility floor.
    expect(cost.providerTotal.expected).toBeLessThan(100);
    expect(cost.providerTotal.expected).toBeGreaterThanOrEqual(workload.agentHours * 0.05);
    // The engine accepts this outright — no revision or unresolved caveat needed.
    expect(validation.status).toBe("passed");
    expect(validation.unresolved).toEqual([]);
  });

  it("S2: small team 2-week ai_heavy — ~100M tokens, low hundreds of dollars", () => {
    // 80 AI effort-hours × 2 operating hours each = 160 agent-hours, the
    // figure this scenario has always been anchored on (see anchorInputs on
    // why the per-packet effort moved in plan-engine-v8).
    const packets = Array.from({ length: 6 }, (_, i) => packet(`s${i + 1}`, 80 / 6));
    const estimate = estimateAiUsage(
      anchorInputs({
        packets,
        assignments: packets.map((p) => aiAssignment(p.id)),
        durationWeeks: { optimistic: 1.6, expected: 2, pessimistic: 2.8 },
        agentQuantity: 2,
      }),
    )!;
    const { workload, cost, validation } = estimate;
    expect(workload.agents).toBe(2);
    expect(workload.workingDays).toBe(10);
    expect(workload.agentHours).toBeCloseTo(160, 6);
    // 1,280 loops × ~83k tokens/loop ⇒ ~106M expected tokens, ~$200 provider spend.
    expect(workload.totalTokens.expected).toBeGreaterThanOrEqual(50e6);
    expect(workload.totalTokens.expected).toBeLessThanOrEqual(250e6);
    expect(cost.providerTotal.expected).toBeGreaterThanOrEqual(100);
    expect(cost.providerTotal.expected).toBeLessThanOrEqual(600);
    // 10 sustained working days is inside the SCALE_IMPLAUSIBLY_SMALL window,
    // and the estimate clears it on real numbers rather than an exemption.
    expect(validation.status).toBe("passed");
    expect(validation.revisions).toBe(0);
  });

  it("S4: 500-engineer 40-week ai_heavy program — billions of tokens, finite, Number-safe", () => {
    const estimate = estimateAiUsage(largeProgramInputs())!;
    const { workload, cost, validation } = estimate;
    // 500 staffed agents cap at 4 concurrent; 200 elapsed working days hold
    // 6,400 agent-hours.
    expect(workload.agents).toBe(4);
    expect(workload.workingDays).toBe(200);
    expect(workload.calendarCapacityHours).toBe(6_400);
    // plan-engine-v8: the bill follows the WORK. 16,000 AI effort-hours need
    // 32,000 agent operating hours — five times what 4 concurrent agents can
    // run in 200 days — so the estimate reports 32,000 and flags the
    // schedule as unable to hold them. Capping at 6,400 would have priced a
    // program that delivers only a fifth of the backlog.
    expect(workload.aiEffortHours).toBe(16_000);
    expect(workload.workDrivenAgentHours).toBe(32_000);
    expect(workload.agentHours).toBe(32_000);
    expect(workload.exceedsCalendarCapacity).toBe(true);
    expect(
      estimate.assumptions.some((a) => a.text.includes("more concurrent agents or longer agent days")),
    ).toBe(true);
    // BILLIONS of tokens, still safely inside plain-Number range.
    expect(workload.totalTokens.expected).toBeGreaterThan(1e9);
    expect(workload.totalTokens.pessimistic).toBeLessThan(2 ** 50);
    for (const band of BANDS) {
      expect(Number.isFinite(workload.totalTokens[band])).toBe(true);
      expect(Number.isFinite(cost.attributedTotal[band])).toBe(true);
    }
    // Real money at this scale — thousands of dollars, not $17.
    expect(cost.providerTotal.expected).toBeGreaterThan(1000);

    // plan-engine-v12: this fixture's items are 400 human-equivalent hours
    // EACH — ten person-weeks on one tracked backlog entry — so the
    // independent backlog route refuses to bless it at 800 agent operating
    // hours per item, and the estimate publishes as `unresolved` with the
    // reason attached. That is the intended behaviour and not a regression:
    // the same 16,000 hours decomposed into ordinarily-sized items passes
    // cleanly (see S4b), so the bound keys on item size, not on programme
    // size. The arithmetic this scenario exists to protect — billions of
    // tokens, finite, Number-safe — is asserted above and is unchanged.
    expect(validation.status).toBe("unresolved");
    expect(validation.failures.map((f) => f.code)).toContain("INDEPENDENT_SCALE_MISMATCH");
    expect(validation.unresolved.join(" ")).toContain("agent operating hours per work item");
  });

  it("S4b: the same 16,000 AI effort-hours in ordinarily-sized items validates cleanly", () => {
    // The control for S4. Identical total work, decomposed into 320 items of
    // 50 hours instead of 40 items of 400, so operating hours per item land at
    // 100 rather than 800.
    const packets = Array.from({ length: 320 }, (_, i) => packet(`ok${i + 1}`, 50));
    const estimate = estimateAiUsage(
      anchorInputs({
        packets,
        assignments: packets.map((p) => aiAssignment(p.id)),
        durationWeeks: { optimistic: 32, expected: 40, pessimistic: 52 },
        agentQuantity: 500,
      }),
    )!;
    expect(estimate.workload.aiEffortHours).toBe(16_000);
    expect(estimate.workload.agentHours).toBe(32_000);
    expect(estimate.workload.agentHours / estimate.workload.aiItemCount).toBe(100);
    expect(estimate.workload.totalTokens.expected).toBeGreaterThan(1e9);
    expect(estimate.validation.status).toBe("passed");
    expect(estimate.validation.unresolved).toEqual([]);
  });

  it("S5: very long duration (78 weeks) — no overflow, and identical to 40 weeks for the same work", () => {
    const base = estimateAiUsage(largeProgramInputs())!;
    const long = estimateAiUsage(
      largeProgramInputs({ durationWeeks: { optimistic: 60, expected: 78, pessimistic: 100 } }),
    )!;
    expect(long.workload.workingDays).toBe(390);
    // plan-engine-v8: the schedule is not an input to consumption in either
    // direction, so doubling the calendar over the SAME 16,000 AI
    // effort-hours changes nothing that is billed. Only the informational
    // calendar figure moves (6,400 → 12,480 agent-hours it could hold).
    expect(base.workload.calendarCapacityHours).toBe(6_400);
    expect(long.workload.calendarCapacityHours).toBe(12_480);
    expect(long.workload.agentHours).toBe(base.workload.agentHours);
    // Non-decreasing in duration for the same scope — here, exactly equal.
    for (const band of BANDS) {
      expect(long.workload.totalTokens[band]).toBe(base.workload.totalTokens[band]);
      expect(Number.isFinite(long.workload.totalTokens[band])).toBe(true);
      expect(Number.isFinite(long.cost.attributedTotal[band])).toBe(true);
    }
    // No overflow: inside the 2^50 guard, so no TOKEN_OVERFLOW failure fires.
    expect(long.workload.totalTokens.pessimistic).toBeLessThan(2 ** 50);
    expect(long.validation.failures.map((f) => f.code)).not.toContain("TOKEN_OVERFLOW");
    // Inherits S4's epic-sized items, so the backlog route refuses both runs
    // identically — which is itself the point of this scenario: the verdict,
    // like the tokens, is a function of the WORK and not of the calendar.
    expect(long.validation.status).toBe(base.validation.status);
    expect(long.validation.failures.map((f) => f.code)).toEqual(
      base.validation.failures.map((f) => f.code),
    );
  });
});

describe("AI-usage scenario matrix — cache mix and rates (S6/S7, S8, S9)", () => {
  it("S6/S7: high-cache vs low-cache token mix at the same scope — low-cache costs more per token", () => {
    const highCache: AiUsageBenchmarks = {
      ...DEFAULT_AI_USAGE_BENCHMARKS,
      perLoopTokens: {
        ...DEFAULT_AI_USAGE_BENCHMARKS.perLoopTokens,
        uncachedInput: { optimistic: 1_000, expected: 2_000, pessimistic: 3_500 },
        cachedRead: { optimistic: 20_000, expected: 70_000, pessimistic: 110_000 },
      },
    };
    const lowCache: AiUsageBenchmarks = {
      ...DEFAULT_AI_USAGE_BENCHMARKS,
      perLoopTokens: {
        ...DEFAULT_AI_USAGE_BENCHMARKS.perLoopTokens,
        uncachedInput: { optimistic: 40_000, expected: 62_000, pessimistic: 100_000 },
        cachedRead: { optimistic: 3_000, expected: 10_000, pessimistic: 16_000 },
      },
    };
    const high = estimateAiUsage(anchorInputs({ benchmarks: highCache }))!;
    const low = estimateAiUsage(anchorInputs({ benchmarks: lowCache }))!;

    // Same scope and schedule — the mix, not the workload shape, differs.
    expect(high.workload.agentHours).toBe(low.workload.agentHours);
    expect(high.validation.status).toBe("passed");
    expect(low.validation.status).toBe("passed");
    // The mixes really are opposite: cache-read dominant vs uncached dominant.
    expect(high.workload.tokensByType.cachedRead.expected).toBeGreaterThan(
      high.workload.tokensByType.uncachedInput.expected,
    );
    expect(low.workload.tokensByType.uncachedInput.expected).toBeGreaterThan(
      low.workload.tokensByType.cachedRead.expected,
    );

    // Directional cost relation: with cacheRead at 0.1× the input rate, the
    // low-cache variant pays MORE per token overall.
    const perToken = (e: AiUsageEstimate) =>
      e.cost.providerTotal.expected / e.workload.totalTokens.expected;
    expect(perToken(low)).toBeGreaterThan(perToken(high));
    expect(perToken(low)).toBeGreaterThan(perToken(high) * 1.5); // decisively, not by noise
  });

  it("S8: blended sonnet/opus-class rates price between the all-cheap and all-expensive bounds", () => {
    const cheap = estimateAiUsage(anchorInputs({ aiPricing: PRICING }))!;
    const blended = estimateAiUsage(anchorInputs({ aiPricing: PRICING_BLENDED }))!;
    const expensive = estimateAiUsage(anchorInputs({ aiPricing: PRICING_EXPENSIVE }))!;
    // Pricing never changes the inferred workload.
    expect(blended.workload.totalTokens.expected).toBeCloseTo(cheap.workload.totalTokens.expected, 6);
    expect(expensive.workload.totalTokens.expected).toBeCloseTo(cheap.workload.totalTokens.expected, 6);
    for (const band of BANDS) {
      expect(blended.cost.providerTotal[band]).toBeGreaterThan(cheap.cost.providerTotal[band]);
      expect(blended.cost.providerTotal[band]).toBeLessThan(expensive.cost.providerTotal[band]);
    }
  });

  it("S9: pricier rates never lower provider cost; engine monotonicity probes stay clean", () => {
    const estimate = estimateAiUsage(anchorInputs())!;
    // Same workload, pricier profile ⇒ every band non-decreasing (strictly up here).
    const cheapCost = calculateAiCost(estimate.workload, resolveAiCostProfile(PRICING));
    const priceyCost = calculateAiCost(estimate.workload, resolveAiCostProfile(PRICING_EXPENSIVE));
    for (const band of BANDS) {
      expect(priceyCost.providerTotal[band]).toBeGreaterThanOrEqual(cheapCost.providerTotal[band]);
    }
    expect(priceyCost.providerTotal.expected).toBeGreaterThan(cheapCost.providerTotal.expected);
    // The engine's own monotonicity probes (retry, duration, concurrency) ran
    // at step 0 and raised nothing.
    expect(estimate.audit[0].failures.map((f) => f.code)).not.toContain("MONOTONICITY");
    expect(estimate.validation.failures.map((f) => f.code)).not.toContain("MONOTONICITY");
  });
});

describe("AI-usage scenario matrix — cost-profile economics (S10, S12, S13, S22, S25)", () => {
  it("S10: internal model — internal compute only, zero provider rates, sane attributed vs incremental", () => {
    const estimate = estimateAiUsage(
      anchorInputs({
        costProfile: {
          rates: { inputPer1M: 0, outputPer1M: 0, cacheReadPer1M: 0, cacheWritePer1M: 0 },
          internalComputePerAgentHourUsd: 2.5,
        },
      }),
    )!;
    const { workload, cost, validation } = estimate;
    for (const band of BANDS) {
      // Provider token spend is exactly zero at zero rates…
      expect(cost.providerTotal[band]).toBe(0);
      // …so attributed = internal compute (+ zero subscription).
      expect(cost.internalComputeUsd[band]).toBeCloseTo(workload.agentHours * 2.5, 6);
      expect(cost.attributedTotal[band]).toBeCloseTo(cost.internalComputeUsd[band], 6);
      // Nothing rides committed spend, so incremental equals attributed.
      expect(cost.incrementalTotal[band]).toBeCloseTo(cost.attributedTotal[band], 6);
    }
    expect(cost.internalComputeUsd.expected).toBeCloseTo(800 * 2.5, 6);
    // Custom economics (customer_input + internal rate) legitimately exempt the
    // per-hour cost floor, so validation passes rather than flagging $0 tokens.
    expect(validation.status).toBe("passed");
    expect(estimate.assumptions.some((a) => a.text.includes("Internal inference"))).toBe(true);
  });

  it("S12: a 40% enterprise discount prices provider tokens at exactly 0.6× undiscounted", () => {
    const workload = estimateAiUsage(anchorInputs())!.workload;
    const undiscounted = calculateAiCost(workload, resolveAiCostProfile(PRICING));
    // NOTE: discountPct is a 0-1 fraction — 40% = 0.4 (the engine clamps to [0,1]).
    const discounted = calculateAiCost(workload, resolveAiCostProfile(PRICING, { discountPct: 0.4 }));
    for (const band of BANDS) {
      expect(discounted.providerTotal[band]).toBeCloseTo(0.6 * undiscounted.providerTotal[band], 6);
      for (const type of Object.keys(discounted.byType) as (keyof typeof discounted.byType)[]) {
        expect(discounted.byType[type][band]).toBeCloseTo(0.6 * undiscounted.byType[type][band], 8);
      }
    }
  });

  it("S13: subscription allocates months × attribution, included in attributed, excluded from provider token cost", () => {
    const baseline = estimateAiUsage(anchorInputs())!;
    const withSeats = estimateAiUsage(
      anchorInputs({
        costProfile: { subscriptionMonthlyUsd: 4_200, subscriptionAttributionPct: 0.25 },
      }),
    )!;
    // Seats math: $4,200/month × (25 working days / 21 per month) × 25% = $1,250.
    for (const band of BANDS) {
      expect(withSeats.cost.subscriptionAllocationUsd[band]).toBeCloseTo(4_200 * (25 / 21) * 0.25, 6);
      // Included in attributed…
      expect(withSeats.cost.attributedTotal[band]).toBeCloseTo(
        withSeats.cost.providerTotal[band] + withSeats.cost.subscriptionAllocationUsd[band],
        6,
      );
      // …and excluded from provider token cost (identical to the no-seats run).
      expect(withSeats.cost.providerTotal[band]).toBeCloseTo(baseline.cost.providerTotal[band], 6);
    }
    expect(
      withSeats.assumptions.some((a) => a.source === "customer_input" && a.text.includes("subscription")),
    ).toBe(true);
  });

  it("S22: reconciliation holds exactly with internal compute, subscription, discount, and committed spend in play", () => {
    const estimate = estimateAiUsage(
      anchorInputs({
        costProfile: {
          rates: { inputPer1M: 2, outputPer1M: 10 },
          discountPct: 0.25,
          internalComputePerAgentHourUsd: 1.5,
          subscriptionMonthlyUsd: 1_050,
          subscriptionAttributionPct: 0.5,
          committedSpend: true,
        },
      }),
    )!;
    const { workload, cost } = estimate;
    for (const band of BANDS) {
      const tokenSum = Object.values(workload.tokensByType).reduce((sum, t) => sum + t[band], 0);
      expect(tokenSum).toBeCloseTo(workload.totalTokens[band], 6);
      const costSum = Object.values(cost.byType).reduce((sum, t) => sum + t[band], 0);
      expect(costSum).toBeCloseTo(cost.providerTotal[band], 6);
      expect(
        cost.providerTotal[band] + cost.internalComputeUsd[band] + cost.subscriptionAllocationUsd[band],
      ).toBeCloseTo(cost.attributedTotal[band], 6);
      // Committed spend: incremental = attributed − provider tokens, to the cent.
      expect(cost.incrementalTotal[band]).toBeCloseTo(
        cost.internalComputeUsd[band] + cost.subscriptionAllocationUsd[band],
        6,
      );
      expect(cost.incrementalTotal[band]).toBeLessThanOrEqual(cost.attributedTotal[band]);
    }
  });

  it("S25: customer rates flow through to the cost math and are labeled customer_input", () => {
    const estimate = estimateAiUsage(
      anchorInputs({
        costProfile: {
          source: "customer_input",
          rates: { inputPer1M: 4, outputPer1M: 20, cacheReadPer1M: 0.5, cacheWritePer1M: 5 },
        },
      }),
    )!;
    const { workload, cost } = estimate;
    // Re-derive provider cost from the tokens at the CUSTOMER rates exactly.
    const rederived =
      (workload.tokensByType.uncachedInput.expected * 4 +
        workload.tokensByType.cachedRead.expected * 0.5 +
        workload.tokensByType.cacheWrite.expected * 5 +
        workload.tokensByType.tool.expected * 4 +
        workload.tokensByType.output.expected * 20) /
      1_000_000;
    expect(cost.providerTotal.expected).toBeCloseTo(rederived, 6);
    // Labeled: the rate assumption carries the customer_input source.
    expect(
      estimate.assumptions.some(
        (a) => a.source === "customer_input" && a.text.includes("your AI cost profile"),
      ),
    ).toBe(true);
  });
});

describe("AI-usage scenario matrix — validation behaviors (S14, S24, S30)", () => {
  it("S14: runaway calibrated burn (8M tokens/agent-hour) fails the scale bound and is revised down", () => {
    const estimate = estimateAiUsage(
      anchorInputs({ calibration: { tokensPerAgentHour: 8_000_000 } }),
    )!;
    // The initial pass trips the >5M/agent-hour ceiling (and the top-down anchor).
    const initialCodes = estimate.audit[0].failures.map((f) => f.code);
    expect(initialCodes).toContain("BURN_OUT_OF_RANGE");
    expect(initialCodes).toContain("TOP_DOWN_MISMATCH");
    // A bounded revision resolves it (or it would surface as unresolved with
    // the same code) — here one downward revision lands in range.
    expect(estimate.validation.status).toBe("revised");
    expect(estimate.validation.revisions).toBeGreaterThanOrEqual(1);
    expect(estimate.audit.some((a) => a.change.includes("revised Layer-1 burn"))).toBe(true);
    const finalBurn = estimate.workload.totalTokens.expected / estimate.workload.agentHours;
    expect(finalBurn).toBeLessThanOrEqual(5_000_000);
    expect(finalBurn).toBeGreaterThanOrEqual(50_000);
    // The calibration input stays visible (labeled) even after revision.
    expect(estimate.assumptions.some((a) => a.source === "company_history")).toBe(true);
  });

  it("S24: company-history calibration at 800k tokens/agent-hour is used, labeled company_history, and passes", () => {
    const estimate = estimateAiUsage(
      anchorInputs({ calibration: { tokensPerAgentHour: 800_000 } }),
    )!;
    const { workload, validation } = estimate;
    // The calibrated burn is actually USED: expected burn reproduces 800k/agent-hour.
    expect(workload.totalTokens.expected / workload.agentHours).toBeCloseTo(800_000, 1);
    // Labeled as company history, not a benchmark.
    expect(
      estimate.assumptions.some(
        (a) => a.source === "company_history" && a.text.includes("800k tokens per active agent-hour"),
      ),
    ).toBe(true);
    // 800k sits inside every plausibility band, so validation passes untouched.
    expect(validation.status).toBe("passed");
    expect(validation.revisions).toBe(0);
    expect(validation.unresolved).toEqual([]);
  });

  it("S30: revised runs record step/failures/change in the audit; unresolved runs list unresolved notes", () => {
    // Revised run: the runaway-calibration scenario from S14.
    const revised = estimateAiUsage(
      anchorInputs({ calibration: { tokensPerAgentHour: 8_000_000 } }),
    )!;
    expect(revised.validation.status).toBe("revised");
    expect(revised.audit.length).toBeGreaterThanOrEqual(2);
    const first = revised.audit[0];
    expect(first.step).toBe(0);
    expect(first.failures.length).toBeGreaterThanOrEqual(1);
    for (const failure of first.failures) {
      expect(failure.code.length).toBeGreaterThan(0);
      expect(failure.detail.length).toBeGreaterThan(0);
      expect([1, 2]).toContain(failure.layer);
    }
    expect(first.change).toMatch(/revised Layer-1 burn|floored Layer-1 execution loops/);
    // The terminal entry closes the trail explicitly.
    expect(revised.audit[revised.audit.length - 1].change).toBe("validation passed");

    // Unresolved run: a degenerate top-down anchor no revision can reconcile.
    const unresolved = estimateAiUsage(
      anchorInputs({
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          topDownBurnPerAgentHour: { optimistic: 1, expected: 1, pessimistic: 1 },
        },
      }),
    )!;
    expect(unresolved.validation.status).toBe("unresolved");
    expect(unresolved.validation.unresolved.length).toBeGreaterThan(0);
    for (const note of unresolved.validation.unresolved) {
      // Each note is a customer-readable sentence. It must NOT carry a raw
      // enum: these strings reach the page, and prefixing them with the code
      // put "Provide INDEPENDENT_SCALE_MISMATCH: …" in front of a reader
      // (evaluator finding). The code travels on `failures` instead.
      expect(note).not.toMatch(/^[A-Z_]+: /);
      expect(note.length).toBeGreaterThan(20);
    }
    // Codes are still available for the audit trail, just not as prose.
    expect(unresolved.validation.failures.length).toBeGreaterThan(0);
    // …and ONE specific ask, chosen by what failed, replaces the generic
    // sentence that used to be appended to every note.
    expect(unresolved.validation.highestValueMissingInput).toBeTruthy();
    expect(unresolved.audit[unresolved.audit.length - 1].change).toMatch(
      /revision budget exhausted|no revision available/,
    );
  });
});

describe("AI-usage scenario matrix — workload shape (S18, S26, S27, S28)", () => {
  function hybridWithAiShare(
    aiShare: number,
    overrides: Partial<EstimateAiUsageInputs> = {},
  ): EstimateAiUsageInputs {
    const packets = Array.from({ length: 8 }, (_, i) => packet(`h${i + 1}`, 100));
    return anchorInputs({
      templateId: "balanced_hybrid",
      packets,
      assignments: packets.flatMap((p) => [
        aiAssignment(p.id, aiShare),
        humanAssignment(p.id, 1 - aiShare),
      ]),
      agentQuantity: 2,
      ...overrides,
    });
  }

  it("S18: hybrid AI-share scaling — agent-hours track the AI work at any schedule length", () => {
    // plan-engine-v8 corrected semantics. The AI share does not haircut the
    // calendar; it changes how much AI WORK there is, and agent-hours are
    // the work term. The schedule is not in the formula at all, so the same
    // proportionality has to hold on a roomy calendar and a tight one.
    //
    // (a) Roomy schedule (20 weeks ⇒ the calendar could hold 2 × 8 × 100 =
    //     1,600 agent-hours): tokens scale with the AI share exactly, and
    //     NOT with the (identical) calendar.
    const longSchedule = { optimistic: 16, expected: 20, pessimistic: 26 };
    const quarter = estimateAiUsage(hybridWithAiShare(0.25, { durationWeeks: longSchedule }))!;
    const threeQuarters = estimateAiUsage(hybridWithAiShare(0.75, { durationWeeks: longSchedule }))!;
    expect(quarter.workload.aiEffortShare).toBeCloseTo(0.25, 3);
    expect(threeQuarters.workload.aiEffortShare).toBeCloseTo(0.75, 3);
    // Same elapsed calendar on both sides — the difference is work, not days.
    expect(quarter.workload.workingDays).toBe(100);
    expect(threeQuarters.workload.workingDays).toBe(100);
    // 200 vs 600 AI effort-hours × 2 agent-hours each.
    expect(quarter.workload.agentHours).toBeCloseTo(400, 6);
    expect(threeQuarters.workload.agentHours).toBeCloseTo(1_200, 6);
    expect(quarter.workload.totalTokens.expected).toBeLessThan(
      threeQuarters.workload.totalTokens.expected,
    );
    expect(
      quarter.workload.totalTokens.expected / threeQuarters.workload.totalTokens.expected,
    ).toBeCloseTo(0.25 / 0.75, 6);
    expect(quarter.validation.status).toBe("passed");
    expect(threeQuarters.validation.status).toBe("passed");

    // (b) The SAME two plans on the original 5-week schedule (whose calendar
    //     could hold only 400 agent-hours). Under the retired
    //     min(calendar, work) rule both sides collapsed onto 400 agent-hours
    //     and consumed identical tokens — a 75% AI share priced exactly like
    //     a 25% one. Now each still runs its own work, and the compressed
    //     calendar changes neither figure: identical to (a), token for token.
    const quarterTight = estimateAiUsage(hybridWithAiShare(0.25))!;
    const threeQuartersTight = estimateAiUsage(hybridWithAiShare(0.75))!;
    expect(quarterTight.workload.calendarCapacityHours).toBe(400);
    expect(quarterTight.workload.exceedsCalendarCapacity).toBe(false);
    expect(threeQuartersTight.workload.exceedsCalendarCapacity).toBe(true);
    expect(quarterTight.workload.agentHours).toBeCloseTo(400, 6);
    expect(threeQuartersTight.workload.agentHours).toBeCloseTo(1_200, 6);
    expect(quarterTight.workload.totalTokens.expected).toBe(
      quarter.workload.totalTokens.expected,
    );
    expect(threeQuartersTight.workload.totalTokens.expected).toBe(
      threeQuarters.workload.totalTokens.expected,
    );
    // Ordering holds STRICTLY on the tight schedule too.
    expect(quarterTight.workload.totalTokens.expected).toBeLessThan(
      threeQuartersTight.workload.totalTokens.expected,
    );
  });

  function complexityInputs(reviewIntensity: number): EstimateAiUsageInputs {
    const packets = Array.from({ length: 8 }, (_, i) => packet(`c${i + 1}`, 100, { reviewIntensity }));
    return anchorInputs({ packets, assignments: packets.map((p) => aiAssignment(p.id)) });
  }

  it("S26: all-complex items run 6 loops/hour with high multipliers and still validate", () => {
    const estimate = estimateAiUsage(complexityInputs(0.8))!;
    expect(estimate.workload.loopsPerHour).toBe(6);
    expect(estimate.workload.loops).toBe(estimate.workload.agentHours * 6);
    expect(
      estimate.assumptions.some((a) => a.source === "derived" && a.text.includes('read as "complex"')),
    ).toBe(true);
    // Retry/review multipliers are applied (per-loop tokens exceed the raw sum
    // of the un-multiplied benchmarks: 6k+50k+6k+10k+2.5k = 74.5k).
    const perLoop = estimate.workload.totalTokens.expected / estimate.workload.loops;
    expect(perLoop).toBeGreaterThan(74_500);
    // Slower looping is still a plausible sustained workload.
    expect(estimate.validation.status).toBe("passed");
  });

  it("S27: all-simple items run 10 loops/hour; per-loop tokens follow the complexity-independent benchmark", () => {
    const simple = estimateAiUsage(complexityInputs(0.1))!;
    const complex = estimateAiUsage(complexityInputs(0.8))!;
    expect(simple.workload.loopsPerHour).toBe(10);
    expect(
      simple.assumptions.some((a) => a.source === "derived" && a.text.includes('read as "simple"')),
    ).toBe(true);
    // The engine models complexity through loop RATE, not per-loop size: the
    // per-loop token cost is the same benchmark either way, so simple work
    // burns more loops/hour but identical tokens per loop.
    const perLoop = (e: AiUsageEstimate) => e.workload.totalTokens.expected / e.workload.loops;
    expect(perLoop(simple)).toBeCloseTo(perLoop(complex), 6);
    // Same duration ⇒ the faster loop rate dominates total consumption.
    expect(simple.workload.totalTokens.expected).toBeGreaterThan(complex.workload.totalTokens.expected);
    expect(simple.validation.status).toBe("passed");
  });

  it("S28: optimistic ≤ expected ≤ pessimistic for every workload and cost triplet across scenarios", () => {
    const estimates = [
      estimateAiUsage(anchorInputs())!,
      estimateAiUsage(largeProgramInputs())!,
      estimateAiUsage(hybridWithAiShare(0.25))!,
      // A revised run keeps range integrity too.
      estimateAiUsage(anchorInputs({ calibration: { tokensPerAgentHour: 8_000_000 } }))!,
      // Full economics: internal compute + subscription + discount.
      estimateAiUsage(
        anchorInputs({
          costProfile: {
            rates: { inputPer1M: 2, outputPer1M: 10 },
            discountPct: 0.25,
            internalComputePerAgentHourUsd: 1.5,
            subscriptionMonthlyUsd: 1_050,
            subscriptionAttributionPct: 0.5,
            committedSpend: true,
          },
        }),
      )!,
    ];
    for (const estimate of estimates) {
      // plan-engine-v8: agent-hours are the work term (a Layer-3 cap can
      // only lower them), and the calendar figure is reported alongside as
      // information — it never bounds this number in either direction.
      expect(estimate.workload.agentHours).toBeLessThanOrEqual(
        estimate.workload.workDrivenAgentHours + 1e-9,
      );
      expect(estimate.workload.exceedsCalendarCapacity).toBe(
        estimate.workload.agentHours > estimate.workload.calendarCapacityHours + 1e-9,
      );
      const triplets: Triplet[] = [
        ...Object.values(estimate.workload.tokensByType),
        estimate.workload.totalTokens,
        ...Object.values(estimate.cost.byType),
        estimate.cost.providerTotal,
        estimate.cost.internalComputeUsd,
        estimate.cost.subscriptionAllocationUsd,
        estimate.cost.attributedTotal,
        estimate.cost.incrementalTotal,
      ];
      for (const triplet of triplets) {
        expect(T.isValid(triplet)).toBe(true);
      }
    }
  });
});

/**
 * plan-engine-v5/v8 — work-bound agent operating hours (S31–S38).
 *
 * The originally reported defect: AI token volume and AI compute cost were
 * a function of the plan's CALENDAR duration, not of the work delivered. A
 * plan stretched to 98 working days by human review-capacity waits billed
 * proportionally more AI tokens than the same scope at 41 working days,
 * because Layer 1 modeled 4 agents as running 8 hours every elapsed
 * working day (1,312 "active agent-hours" for ~235 human-equivalent
 * effort-hours of AI-assigned work).
 *
 * v7's `min(calendarCapacity, workDrivenNeed)` fixed that direction and
 * created its mirror image: a COMPRESSED schedule pushed the calendar term
 * below the work requirement, so the same backlog got cheaper when the
 * schedule got shorter (S37 pins the evaluator's reproduction). v8 removes
 * the cap: consumption follows the work in both directions, and the
 * calendar is reported as a feasibility note (S38).
 *
 *  S31 Duration independence for fixed AI work (stretched)
 *  S32 Work sensitivity at fixed duration/agents
 *  S33 Monotonicity holds NON-STRICTLY in the work-bound regime
 *  S34 Scale preserved (hundreds of millions of tokens, hundreds of $)
 *  S35 Layer 3 catches agent-hours disproportionate to the AI work
 *  S36 No AI-executed work still produces no estimate
 *  S37 Duration independence for fixed AI work (compressed) — 3.2 vs 80
 *      declared review h/week over one fixed backlog
 *  S38 A schedule too short to hold the work is disclosed, not discounted
 */
describe("AI-usage scenario matrix — work-bound operating hours (S31–S38)", () => {
  /**
   * The rendered case the FinOps and adversarial reviewers reported:
   * ai_heavy, 4 agents, ~235 human-equivalent effort-hours of AI-assigned
   * work, schedule stretched by human review waits.
   */
  function reportedCase(workingDays: number, effortPerPacket = 23.5): EstimateAiUsageInputs {
    const packets = Array.from({ length: 10 }, (_, i) => packet(`r${i + 1}`, effortPerPacket));
    return anchorInputs({
      packets,
      assignments: packets.map((p) => aiAssignment(p.id)),
      // ceil(weeks × 5) working days; 8.2 weeks = 41 days, 19.6 weeks = 98.
      durationWeeks: {
        optimistic: workingDays / 5 - 1,
        expected: workingDays / 5,
        pessimistic: workingDays / 5 + 2,
      },
      agentQuantity: 4,
    });
  }

  it("S31: stretching the schedule 41 → 98 working days does not change tokens or cost for the same AI work", () => {
    const short = estimateAiUsage(reportedCase(41))!;
    const stretched = estimateAiUsage(reportedCase(98))!;

    expect(short.workload.workingDays).toBe(41);
    expect(stretched.workload.workingDays).toBe(98);
    // The old model's number is still computed and reported — as INFORMATION.
    expect(short.workload.calendarCapacityHours).toBe(1_312);
    expect(stretched.workload.calendarCapacityHours).toBe(3_136);
    // Both plans carry the same AI work, so both run the same agent-hours:
    // 235 effort-hours × 2 operating hours each = 470.
    expect(short.workload.aiEffortHours).toBeCloseTo(235, 6);
    expect(stretched.workload.aiEffortHours).toBeCloseTo(235, 6);
    expect(short.workload.exceedsCalendarCapacity).toBe(false);
    expect(stretched.workload.exceedsCalendarCapacity).toBe(false);
    expect(short.workload.agentHours).toBeCloseTo(470, 6);
    expect(stretched.workload.agentHours).toBe(short.workload.agentHours);
    // The acceptance property: identical, not merely "within a small factor".
    expect(stretched.workload.totalTokens.expected).toBe(short.workload.totalTokens.expected);
    expect(stretched.cost.providerTotal.expected).toBe(short.cost.providerTotal.expected);
    expect(stretched.validation.status).toBe("passed");
    // Elapsed calendar still drives seat/subscription allocation (months),
    // which is a calendar cost by nature — only TOKEN burn is work-bound.
    expect(stretched.workload.workingDays).toBeGreaterThan(short.workload.workingDays);
  });

  it("S32: doubling the AI-assigned effort at the same duration and agents materially increases tokens", () => {
    const base = estimateAiUsage(reportedCase(41))!;
    const doubled = estimateAiUsage(reportedCase(41, 47))!;
    expect(doubled.workload.aiEffortHours).toBeCloseTo(2 * base.workload.aiEffortHours, 6);
    // Agent-hours are the work term, so the response is exactly proportional.
    expect(doubled.workload.agentHours).toBeCloseTo(2 * base.workload.agentHours, 6);
    expect(doubled.workload.totalTokens.expected).toBeCloseTo(
      2 * base.workload.totalTokens.expected,
      6,
    );
    expect(doubled.cost.providerTotal.expected).toBeCloseTo(
      2 * base.cost.providerTotal.expected,
      6,
    );
  });

  it("S33: more retries / more agents / longer or shorter duration never LOWER tokens or cost (non-strict)", () => {
    const base = estimateAiUsage(reportedCase(41))!;
    const repeat = estimateAiUsage(reportedCase(41))!;
    const moreRetries = estimateAiUsage({
      ...reportedCase(41),
      benchmarks: {
        ...DEFAULT_AI_USAGE_BENCHMARKS,
        retryDebugMultiplier: T.scale(DEFAULT_AI_USAGE_BENCHMARKS.retryDebugMultiplier, 1.25),
      },
    })!;
    const moreAgents = estimateAiUsage({ ...reportedCase(41), agentQuantity: 8 })!;
    const longer = estimateAiUsage(reportedCase(98))!;
    const shorter = estimateAiUsage(reportedCase(10))!;

    expect(repeat.workload.totalTokens.expected).toBe(base.workload.totalTokens.expected);
    for (const probe of [moreRetries, moreAgents, longer, shorter]) {
      expect(probe.workload.totalTokens.expected).toBeGreaterThanOrEqual(
        base.workload.totalTokens.expected,
      );
      expect(probe.cost.providerTotal.expected).toBeGreaterThanOrEqual(
        base.cost.providerTotal.expected,
      );
    }
    // Retries still bite strictly; concurrency and duration are EQUAL here
    // because the work, not the schedule, bounds the agents — which is the
    // whole point of the correction, and is non-decreasing as required.
    expect(moreRetries.workload.totalTokens.expected).toBeGreaterThan(
      base.workload.totalTokens.expected,
    );
    expect(moreAgents.workload.totalTokens.expected).toBe(base.workload.totalTokens.expected);
    expect(longer.workload.totalTokens.expected).toBe(base.workload.totalTokens.expected);
    // …and COMPRESSING the calendar to a quarter of the plan's length is
    // equal too, which is the direction the v7 cap got wrong.
    expect(shorter.workload.totalTokens.expected).toBe(base.workload.totalTokens.expected);
    expect(shorter.cost.providerTotal.expected).toBe(base.cost.providerTotal.expected);
    // The engine's own monotonicity probes stay clean at step 0.
    expect(base.audit[0].failures.map((f) => f.code)).not.toContain("MONOTONICITY");
  });

  it("S34: the corrected representative plan keeps the validated scale (hundreds of millions of tokens, hundreds of dollars)", () => {
    const estimate = estimateAiUsage(reportedCase(41))!;
    const { workload, cost } = estimate;
    // Hundreds of millions of tokens, hundreds-to-low-thousands of dollars —
    // NOT the retired "$17 AI-heavy project".
    expect(workload.totalTokens.expected).toBeGreaterThanOrEqual(200e6);
    expect(workload.totalTokens.expected).toBeLessThanOrEqual(600e6);
    expect(cost.providerTotal.expected).toBeGreaterThanOrEqual(300);
    expect(cost.providerTotal.expected).toBeLessThanOrEqual(1_200);
    // Burn per agent-hour is untouched by this change: tokens still come
    // from loops × per-loop context, inside the validated 300k–900k band.
    const burn = workload.totalTokens.expected / workload.agentHours;
    expect(burn).toBeGreaterThanOrEqual(300_000);
    expect(burn).toBeLessThanOrEqual(900_000);
    // The correction is bounded: the retired calendar-only model billed
    // under 3× these agent-hours on this plan (1,312 vs 470). A larger drop
    // would mean the operating-hours benchmark, not the calendar, is wrong.
    expect(workload.calendarCapacityHours / workload.agentHours).toBeLessThan(3);
    // And the retired tokens-per-effort-hour rig stays firmly rejected:
    // ~1.3M tokens per AI effort-hour here vs the retired ~45k.
    expect(workload.totalTokens.expected / workload.aiEffortHours).toBeGreaterThan(20 * 45_000);
  });

  it("S35: Layer 3 flags and caps agent-hours grossly disproportionate to the AI work", () => {
    // A benchmark override loosens the work bound to 40 operating hours per
    // effort-hour, so Layer 1's own bound stops biting. The validator uses
    // an INDEPENDENT ceiling (5 operating hours per effort-hour), so it
    // still catches the disproportion and caps it.
    const packets = Array.from({ length: 8 }, (_, i) => packet(`d${i + 1}`, 10));
    const estimate = estimateAiUsage(
      anchorInputs({
        packets,
        assignments: packets.map((p) => aiAssignment(p.id)),
        durationWeeks: { optimistic: 16, expected: 20, pessimistic: 26 },
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          agentHoursPerEffortHour: { optimistic: 20, expected: 40, pessimistic: 60 },
        },
      }),
    )!;
    const initialCodes = estimate.audit[0].failures.map((f) => f.code);
    expect(initialCodes).toContain("AGENT_HOURS_DISPROPORTIONATE");
    expect(estimate.validation.status).toBe("revised");
    expect(
      estimate.audit.some((a) => a.change.includes("capped Layer-1 agent operating hours")),
    ).toBe(true);
    // Capped to 5 operating hours per AI effort-hour: 80 × 5 = 400.
    expect(estimate.workload.aiEffortHours).toBe(80);
    expect(estimate.workload.agentHours).toBe(400);
    expect(estimate.workload.agentHours / estimate.workload.aiEffortHours).toBeLessThanOrEqual(5);
    expect(
      estimate.assumptions.some((a) => a.source === "derived" && a.text.includes("capped")),
    ).toBe(true);
    expect(estimate.validation.failures).toEqual([]);

    // The default benchmarks never trip it: the reported plan runs 2.0
    // operating hours per effort-hour, well inside the ceiling.
    const healthy = estimateAiUsage(reportedCase(41))!;
    expect(healthy.validation.failures.map((f) => f.code)).not.toContain(
      "AGENT_HOURS_DISPROPORTIONATE",
    );
    expect(healthy.audit.flatMap((a) => a.failures.map((f) => f.code))).not.toContain(
      "AGENT_HOURS_DISPROPORTIONATE",
    );
  });

  it("S36: a plan with no AI-executed work still produces no estimate at any duration", () => {
    const inputs = reportedCase(98);
    expect(
      estimateAiUsage({
        ...inputs,
        templateId: "engineer_only",
        assignments: inputs.packets.map((p) => humanAssignment(p.id)),
      }),
    ).toBeNull();
  });

  /**
   * S37 — the evaluator's compressed-schedule reproduction, at the layer
   * where the number is produced. One fixed backlog, one AI staffing, one
   * set of assignments; the ONLY difference is the elapsed schedule the
   * declared review capacity produces (3.2 h/week stretches it, 80 h/week
   * compresses it). Under `min(calendarCapacity, workDrivenNeed)` the short
   * schedule's 14 working days held 448 agent-hours against the 630 the
   * work needs, cutting 955M tokens to 573M and $1,200 to $750.
   *
   * The end-to-end form of this case — the same two declared capacities
   * driven through generateScenarios, where the schedule length is computed
   * rather than asserted — is in scenario.test.ts.
   */
  it("S37: compressing the schedule (review capacity 3.2 → 80 h/week) leaves tokens and cost identical", () => {
    // 315 human-equivalent effort-hours of AI-assigned work either way.
    const stretched = reportedCase(60, 31.5); // 3.2 h/week of review: 12 weeks
    const compressed = reportedCase(14, 31.5); // 80 h/week of review: 2.8 weeks
    const slow = estimateAiUsage(stretched)!;
    const fast = estimateAiUsage(compressed)!;

    expect(slow.workload.workingDays).toBe(60);
    expect(fast.workload.workingDays).toBe(14);
    expect(slow.workload.aiEffortHours).toBeCloseTo(315, 6);
    expect(fast.workload.aiEffortHours).toBeCloseTo(315, 6);
    // The calendar figures differ by more than 4× and change nothing billed.
    expect(slow.workload.calendarCapacityHours).toBe(1_920);
    expect(fast.workload.calendarCapacityHours).toBe(448);

    // The acceptance property, on the full triplets: identical tokens and
    // identical cost, not "close".
    expect(fast.workload.agentHours).toBe(slow.workload.agentHours);
    for (const band of BANDS) {
      expect(fast.workload.totalTokens[band]).toBe(slow.workload.totalTokens[band]);
      expect(fast.cost.providerTotal[band]).toBe(slow.cost.providerTotal[band]);
      expect(fast.cost.attributedTotal[band]).toBe(slow.cost.attributedTotal[band]);
    }
    // Both are the WORK's number (630 agent-hours), not the compressed
    // schedule's 448.
    expect(fast.workload.agentHours).toBeCloseTo(630, 6);
  });

  it("S38: a schedule too short to hold the AI work is disclosed as a schedule problem, not discounted", () => {
    const compressed = estimateAiUsage(reportedCase(14, 31.5))!;
    expect(compressed.workload.exceedsCalendarCapacity).toBe(true);
    const note = compressed.assumptions.find((a) => a.text.startsWith("Schedule check:"));
    expect(note?.source).toBe("derived");
    expect(note?.text).toContain("448 agent-hours");
    expect(note?.text).toContain("more concurrent agents or longer agent days");
    expect(note?.text).toContain("a shorter calendar does not make the work cheaper");

    // The roomy version says the opposite, and says it plainly.
    const roomy = estimateAiUsage(reportedCase(60, 31.5))!;
    expect(roomy.workload.exceedsCalendarCapacity).toBe(false);
    const roomyNote = roomy.assumptions.find((a) => a.text.startsWith("Schedule check:"));
    expect(roomyNote?.text).toContain("could hold 1,920 agent-hours");
    expect(roomyNote?.text).toContain("idle time bills nothing");
    // And neither sentence claims the calendar is a ceiling on the bill.
    for (const text of [note?.text ?? "", roomyNote?.text ?? ""]) {
      expect(text).not.toMatch(/whichever .* is smaller|binding constraint|agents run flat out/);
    }
  });
});
