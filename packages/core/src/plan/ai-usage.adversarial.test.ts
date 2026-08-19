/**
 * ADVERSARIAL SUITE — every failure mode the accuracy standard names must
 * fail LOUDLY, with the specific code asserted.
 *
 * "Loudly" means one of two things, and the distinction is deliberate:
 *
 *  - REVISABLE defects (a burn rate off by 10^6, unmodeled retries, a
 *    collapsed loop count) are caught, routed to Layer 1, corrected, and
 *    written into the audit trail with the code that caused the correction.
 *    The test asserts the code in `audit[0].failures` and that the estimate
 *    actually moved.
 *  - NON-REVISABLE defects (wrong provider rates, an impossible cache mix, an
 *    estimate out of scale against its own backlog) end `unresolved` with the
 *    code named in `validation.unresolved`. Auto-correcting those would mean
 *    inventing a number, which is exactly what the standard forbids.
 *
 * The last block is not a defect test. It measures the LIMIT of Layer 3: it
 * scales the upstream AI effort estimate by 10× and shows which validators
 * move. Most do not — they are ratios that divide the error out. That is the
 * honest boundary of what this system can independently check today, and it
 * is pinned so a future reader cannot mistake "validation passed" for "the
 * scale was confirmed".
 */
import { describe, expect, it } from "vitest";

import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  calculateAiCost,
  estimateAiUsage,
  inferAiWorkload,
  resolveAiCostProfile,
  validateAiEstimate,
  type AiUsageBenchmarks,
  type AiValidationCode,
  type EstimateAiUsageInputs,
} from "./ai-usage";
import type { Assignment, WorkPacket } from "./types";

const PRICING = { inputPer1M: 3, outputPer1M: 15 };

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

/** An ai_heavy plan of `count` items at `hours` human-equivalent effort each. */
function plan(
  count: number,
  hours: number,
  overrides: Partial<EstimateAiUsageInputs> = {},
): EstimateAiUsageInputs {
  const packets = Array.from({ length: count }, (_, i) => packet(`p${i + 1}`, hours));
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

/** Every code raised anywhere in the run, including pre-revision steps. */
function allCodes(estimate: ReturnType<typeof estimateAiUsage>): AiValidationCode[] {
  return [
    ...(estimate?.audit.flatMap((a) => a.failures.map((f) => f.code)) ?? []),
    ...(estimate?.validation.failures.map((f) => f.code) ?? []),
  ];
}

// ---------------------------------------------------------------------------
// 1. Million-vs-billion unit errors
// ---------------------------------------------------------------------------

describe("unit errors of 10^3 and 10^6 fail loudly", () => {
  it("a burn rate entered as 500 instead of 500k fails BURN_OUT_OF_RANGE and is revised up", () => {
    const estimate = estimateAiUsage(plan(8, 50, { calibration: { tokensPerAgentHour: 500 } }))!;
    expect(estimate.audit[0].failures.map((f) => f.code)).toContain("BURN_OUT_OF_RANGE");
    const failure = estimate.audit[0].failures.find((f) => f.code === "BURN_OUT_OF_RANGE")!;
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("outside the plausible sustained range");
    // Corrected upward into the band, and the correction is in the audit.
    expect(estimate.validation.status).toBe("revised");
    expect(
      estimate.workload.totalTokens.expected / estimate.workload.agentHours,
    ).toBeGreaterThanOrEqual(50_000);
    expect(estimate.audit.some((a) => a.change.includes("revised Layer-1 burn"))).toBe(true);
  });

  it("a per-loop context entered in millions instead of thousands fails CONTEXT_WINDOW_EXCEEDED", () => {
    // Every per-loop size off by 10^6 — the classic "tokens" vs "thousands of
    // tokens" slip. The decisive check is that no model has ever had a
    // context window this large, and it reads an INDEPENDENT ceiling rather
    // than the benchmark that was mis-entered, so the bad benchmark cannot
    // silence its own validator.
    const scaleBy = (t: { optimistic: number; expected: number; pessimistic: number }) => ({
      optimistic: t.optimistic * 1e6,
      expected: t.expected * 1e6,
      pessimistic: t.pessimistic * 1e6,
    });
    const per = DEFAULT_AI_USAGE_BENCHMARKS.perLoopTokens;
    const benchmarks: AiUsageBenchmarks = {
      ...DEFAULT_AI_USAGE_BENCHMARKS,
      perLoopTokens: {
        uncachedInput: scaleBy(per.uncachedInput),
        cachedRead: scaleBy(per.cachedRead),
        tool: scaleBy(per.tool),
        output: scaleBy(per.output),
      },
    };
    const estimate = estimateAiUsage(plan(8, 50, { benchmarks }))!;

    const failure = estimate.audit[0].failures.find(
      (f) => f.code === "CONTEXT_WINDOW_EXCEEDED",
    )!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("larger than any shipped context window");
    // The check itself carries NO repair: an impossible context is a
    // benchmark error, not a knob to turn. It clears only because the burn
    // correction brings the whole model back to scale, and the audit says so.
    expect(failure.revisionHint).toBeUndefined();
    expect(estimate.validation.status).toBe("revised");
    expect(estimate.audit.some((a) => a.change.includes("revised Layer-1 burn"))).toBe(true);
    expect(estimate.workload.contextPerRequestTokens).toBeLessThan(2_000_000);
  });

  it("reports the impossible context with no repair of its own when nothing else corrects it", () => {
    // Run the validator directly, without the revision loop, so the failure
    // is observed exactly as raised.
    const workload = inferAiWorkload(plan(8, 50))!;
    const profile = resolveAiCostProfile(PRICING);
    const impossible = {
      ...workload,
      contextPerRequestTokens: 9_000_000,
    };
    const failures = validateAiEstimate(
      impossible,
      calculateAiCost(impossible, profile),
      profile,
    );
    const failure = failures.find((f) => f.code === "CONTEXT_WINDOW_EXCEEDED")!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(1);
    expect(failure.revisionHint).toBeUndefined();
    expect(failure.detail).toContain("9,000,000 input tokens per model request");
  });
});

// ---------------------------------------------------------------------------
// 2. Missing retries
// ---------------------------------------------------------------------------

describe("an estimate that models no rework fails loudly", () => {
  it("retry x1.0 and review x1.0 fail RETRIES_UNMODELED and are floored", () => {
    const one = { optimistic: 1, expected: 1, pessimistic: 1 };
    const estimate = estimateAiUsage(
      plan(8, 50, {
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          retryDebugMultiplier: one,
          reviewIterationMultiplier: one,
        },
      }),
    )!;
    const failure = estimate.audit[0].failures.find((f) => f.code === "RETRIES_UNMODELED")!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("essentially no failed attempts");
    expect(failure.revisionHint?.kind).toBe("floor_iterations");

    expect(estimate.validation.status).toBe("revised");
    expect(estimate.workload.iterationMultiplier.expected).toBeGreaterThanOrEqual(1.15);
    expect(estimate.audit.some((a) => a.change.includes("floored Layer-1 retry"))).toBe(true);
    expect(
      estimate.assumptions.some((a) => a.source === "derived" && a.text.includes("floored to")),
    ).toBe(true);

    // …and the floor really bought tokens: more than the un-reworked run.
    const noCheck = inferAiWorkload(
      plan(8, 50, {
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          retryDebugMultiplier: one,
          reviewIterationMultiplier: one,
        },
      }),
    )!;
    expect(estimate.workload.totalTokens.expected).toBeGreaterThan(
      noCheck.totalTokens.expected,
    );
  });
});

// ---------------------------------------------------------------------------
// 3. Double-counted tool tokens
// ---------------------------------------------------------------------------

describe("double-counted tool tokens fail loudly", () => {
  /**
   * The structural guarantee (one benchmark knob moves exactly one category)
   * is pinned in ai-usage.partition.test.ts. This is the runtime backstop: if
   * any future change folds tool traffic into fresh input while still
   * reporting it as its own line, the parts stop summing to the whole and
   * Layer 3 says so instead of pricing the duplicate.
   */
  it("a total that counts tool traffic twice fails TOKEN_PARTITION_VIOLATION", () => {
    const workload = inferAiWorkload(plan(8, 50))!;
    const profile = resolveAiCostProfile(PRICING);
    const doubled = {
      ...workload,
      tokensByType: {
        ...workload.tokensByType,
        // Tool traffic ALSO folded into fresh input, while the tool line stays.
        uncachedInput: {
          optimistic:
            workload.tokensByType.uncachedInput.optimistic + workload.tokensByType.tool.optimistic,
          expected:
            workload.tokensByType.uncachedInput.expected + workload.tokensByType.tool.expected,
          pessimistic:
            workload.tokensByType.uncachedInput.pessimistic +
            workload.tokensByType.tool.pessimistic,
        },
      },
    };
    const failures = validateAiEstimate(doubled, calculateAiCost(doubled, profile), profile);
    const partition = failures.filter((f) => f.code === "TOKEN_PARTITION_VIOLATION");
    expect(partition.length).toBeGreaterThan(0);
    expect(partition[0].layer).toBe(2);
    expect(partition[0].detail).toContain("double-counted or missing");
  });

  it("a total that dropped a category fails TOKEN_PARTITION_VIOLATION too", () => {
    const workload = inferAiWorkload(plan(8, 50))!;
    const profile = resolveAiCostProfile(PRICING);
    const dropped = {
      ...workload,
      totalTokens: {
        optimistic: workload.totalTokens.optimistic - workload.tokensByType.tool.optimistic,
        expected: workload.totalTokens.expected - workload.tokensByType.tool.expected,
        pessimistic: workload.totalTokens.pessimistic - workload.tokensByType.tool.pessimistic,
      },
    };
    const failures = validateAiEstimate(dropped, calculateAiCost(dropped, profile), profile);
    expect(failures.map((f) => f.code)).toContain("TOKEN_PARTITION_VIOLATION");
  });

  it("the healthy estimate raises no partition failure", () => {
    const workload = inferAiWorkload(plan(8, 50))!;
    const profile = resolveAiCostProfile(PRICING);
    const failures = validateAiEstimate(workload, calculateAiCost(workload, profile), profile);
    expect(failures.map((f) => f.code)).not.toContain("TOKEN_PARTITION_VIOLATION");
  });
});

// ---------------------------------------------------------------------------
// 4. Wrong provider rates
// ---------------------------------------------------------------------------

describe("wrong provider rates fail loudly", () => {
  const codesFor = (rates: Record<string, number>) => {
    const workload = inferAiWorkload(plan(8, 50))!;
    const profile = resolveAiCostProfile(PRICING, { rates });
    return validateAiEstimate(workload, calculateAiCost(workload, profile), profile);
  };

  it("a per-1k rate typed as per-1M fails RATE_OUT_OF_RANGE", () => {
    // $3/1k input entered as $3,000/1M — a 1,000x overcharge that every
    // workload-side check survives, because the tokens are perfectly fine.
    const failures = codesFor({ inputPer1M: 3_000, outputPer1M: 15_000 });
    const rate = failures.find((f) => f.code === "RATE_OUT_OF_RANGE")!;
    expect(rate).toBeDefined();
    expect(rate.layer).toBe(2);
    expect(rate.detail).toContain("per-1k rate entered as per-1M");
    expect(rate.revisionHint).toBeUndefined();
  });

  it("input and output rates swapped fail RATE_OUT_OF_RANGE", () => {
    const failures = codesFor({ inputPer1M: 15, outputPer1M: 3 });
    const rate = failures.find((f) => f.code === "RATE_OUT_OF_RANGE")!;
    expect(rate.detail).toContain("below the input rate");
  });

  it("a cache-read rate above the input rate fails RATE_OUT_OF_RANGE", () => {
    const failures = codesFor({ inputPer1M: 3, outputPer1M: 15, cacheReadPer1M: 5 });
    const rate = failures.find((f) => f.code === "RATE_OUT_OF_RANGE")!;
    expect(rate.detail).toContain("never a premium");
  });

  it("the check is NOT waived for customer-entered rates — that is where the error comes from", () => {
    // Every other cost validator exempts custom economics, because a
    // negotiated rate legitimately moves the dollars. A mis-scaled rate does
    // not, and this is the only check that still catches it.
    const estimate = estimateAiUsage(
      plan(8, 50, { costProfile: { rates: { inputPer1M: 3_000, outputPer1M: 15_000 } } }),
    )!;
    expect(allCodes(estimate)).toContain("RATE_OUT_OF_RANGE");
    expect(allCodes(estimate)).not.toContain("COST_PER_HOUR_OUT_OF_RANGE");
    expect(estimate.validation.status).toBe("unresolved");
    // The CODE lives on `failures` (audit trail); `unresolved` is the
    // customer-facing sentence and must not carry a raw enum.
    expect(estimate.validation.failures.map((f) => f.code)).toContain("RATE_OUT_OF_RANGE");
    expect(estimate.validation.unresolved.join(" ")).not.toMatch(/[A-Z_]{6,}/);
  });

  it("real snapshot and contract rates raise nothing", () => {
    expect(codesFor({ inputPer1M: 2, outputPer1M: 10 }).map((f) => f.code)).not.toContain(
      "RATE_OUT_OF_RANGE",
    );
    expect(
      codesFor({ inputPer1M: 1.6, outputPer1M: 8, cacheReadPer1M: 0.16, cacheWritePer1M: 2 }).map(
        (f) => f.code,
      ),
    ).not.toContain("RATE_OUT_OF_RANGE");
  });
});

// ---------------------------------------------------------------------------
// 5. Unrealistic cache assumptions
// ---------------------------------------------------------------------------

describe("impossible cache assumptions fail loudly", () => {
  const withCache = (over: Partial<AiUsageBenchmarks>) =>
    estimateAiUsage(plan(8, 50, { benchmarks: { ...DEFAULT_AI_USAGE_BENCHMARKS, ...over } }))!;

  it("cache reads with zero cache writes fail CACHE_ASSUMPTION_IMPLAUSIBLE", () => {
    // A free cache. Context must be written before it can be read back, and
    // writes are the premium-priced half — omitting them is a fabricated
    // discount, not an optimistic assumption.
    const estimate = withCache({ cacheWriteFractionOfCachedRead: 0 });
    const failure = estimate.validation.failures.find(
      (f) => f.code === "CACHE_ASSUMPTION_IMPLAUSIBLE",
    )!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("must be written before it can be read back");
    expect(estimate.validation.status).toBe("unresolved");
  });

  it("cache writes exceeding cache reads fail CACHE_ASSUMPTION_IMPLAUSIBLE", () => {
    const estimate = withCache({ cacheWriteFractionOfCachedRead: 3 });
    const failure = estimate.validation.failures.find(
      (f) => f.code === "CACHE_ASSUMPTION_IMPLAUSIBLE",
    )!;
    expect(failure.detail).toContain("never amortizes");
  });

  it("a ~100% cache-hit assumption fails CACHE_ASSUMPTION_IMPLAUSIBLE", () => {
    // Pricing the WHOLE prompt at the cache-read rate understates spend by
    // roughly 10x. Every turn carries some fresh input.
    const estimate = withCache({
      perLoopTokens: {
        ...DEFAULT_AI_USAGE_BENCHMARKS.perLoopTokens,
        uncachedInput: { optimistic: 0, expected: 0, pessimistic: 0 },
        tool: { optimistic: 0, expected: 0, pessimistic: 0 },
      },
    });
    const failure = estimate.validation.failures.find(
      (f) => f.code === "CACHE_ASSUMPTION_IMPLAUSIBLE",
    )!;
    expect(failure.detail).toContain("cache hits");
    expect(estimate.workload.cacheHitShareOfInput).toBeGreaterThan(0.98);
  });

  it("a low cache-hit rate is NOT flagged — running without caching is a real setup", () => {
    const estimate = withCache({
      perLoopTokens: {
        ...DEFAULT_AI_USAGE_BENCHMARKS.perLoopTokens,
        uncachedInput: { optimistic: 40_000, expected: 62_000, pessimistic: 100_000 },
        cachedRead: { optimistic: 3_000, expected: 10_000, pessimistic: 16_000 },
      },
    });
    expect(allCodes(estimate)).not.toContain("CACHE_ASSUMPTION_IMPLAUSIBLE");
    expect(estimate.workload.cacheHitShareOfInput).toBeLessThan(0.2);
    expect(estimate.validation.status).toBe("passed");
  });
});

// ---------------------------------------------------------------------------
// 6. One-call-per-task AI-heavy estimate
// ---------------------------------------------------------------------------

describe("an AI-heavy estimate that collapsed to one call per task fails loudly", () => {
  it("fails ONE_CALL_PER_TASK and is floored to loops the agent-hours can justify", () => {
    const estimate = estimateAiUsage(
      plan(8, 50, {
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          loopsPerHourByComplexity: { simple: 0.001, medium: 0.001, complex: 0.001 },
        },
      }),
    )!;
    const failure = estimate.audit
      .flatMap((a) => a.failures)
      .find((f) => f.code === "ONE_CALL_PER_TASK")!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("collapsed to single calls");
    expect(failure.revisionHint?.kind).toBe("floor_loops");

    // The floor is scale-aware: at least one loop per agent operating hour,
    // not merely a handful per item. Flooring only per-item forced the burn
    // revision to inflate per-loop context past any real context window.
    expect(estimate.workload.loops).toBeGreaterThanOrEqual(estimate.workload.agentHours);
    expect(estimate.workload.contextPerRequestTokens).toBeLessThan(2_000_000);
    expect(estimate.validation.status).toBe("revised");
    // The shape repair runs BEFORE the burn rescale, so the estimator never
    // passes through the state where it hits a plausible tokens-per-agent-hour
    // by inflating the prompt past any real context window.
    expect(allCodes(estimate)).not.toContain("CONTEXT_WINDOW_EXCEEDED");
    expect(estimate.audit[0].change).toContain("floored Layer-1 execution loops");
  });
});

// ---------------------------------------------------------------------------
// 7. Runaway agent usage
// ---------------------------------------------------------------------------

describe("runaway agent usage fails loudly", () => {
  it("8M tokens per agent-hour fails BURN_OUT_OF_RANGE and is revised down", () => {
    const estimate = estimateAiUsage(
      plan(8, 50, { calibration: { tokensPerAgentHour: 8_000_000 } }),
    )!;
    const failure = estimate.audit[0].failures.find((f) => f.code === "BURN_OUT_OF_RANGE")!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("5000k");
    const burn = estimate.workload.totalTokens.expected / estimate.workload.agentHours;
    expect(burn).toBeLessThanOrEqual(5_000_000);
    expect(estimate.validation.status).toBe("revised");
  });
});

// ---------------------------------------------------------------------------
// 8/9. Backlog-scale mismatches — the checks that survive a ratio
// ---------------------------------------------------------------------------

describe("estimates out of scale against their own backlog fail loudly", () => {
  it("a 2-item project forecast at billions of tokens per item fails TOKENS_PER_ITEM_OUT_OF_RANGE", () => {
    // The realistic shape: effort entered in the wrong unit upstream (two
    // items at 3,000 hours each instead of 3). Every ratio-based validator
    // passes — burn, cost per hour, top-down, and operating-hours
    // proportionality are all unchanged, because the error cancels in each of
    // them. Only the backlog-keyed check moves.
    const estimate = estimateAiUsage(plan(2, 3_000))!;
    const failure = estimate.validation.failures.find(
      (f) => f.code === "TOKENS_PER_ITEM_OUT_OF_RANGE",
    )!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("backlog decomposition or the AI effort estimate");
    // Not auto-corrected: rescaling to the nearest bound would invent a number.
    expect(failure.revisionHint).toBeUndefined();
    expect(estimate.validation.status).toBe("unresolved");
    expect(estimate.validation.failures.map((f) => f.code)).toContain(
      "TOKENS_PER_ITEM_OUT_OF_RANGE",
    );
    expect(estimate.validation.unresolved.join(" ")).not.toMatch(/[A-Z_]{6,}/);

    // The ratio checks it slipped past, named explicitly.
    const codes = allCodes(estimate);
    expect(codes).not.toContain("BURN_OUT_OF_RANGE");
    expect(codes).not.toContain("TOP_DOWN_MISMATCH");
    expect(codes).not.toContain("AGENT_HOURS_DISPROPORTIONATE");
    expect(codes).not.toContain("COST_PER_HOUR_OUT_OF_RANGE");
  });

  it("a 200-item backlog forecast at a few thousand tokens per item fails on the low side", () => {
    const estimate = estimateAiUsage(
      plan(200, 4, {
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          loopsPerHourByComplexity: { simple: 0.0001, medium: 0.0001, complex: 0.0001 },
        },
      }),
    )!;
    const codes = estimate.audit[0].failures.map((f) => f.code);
    expect(codes).toContain("TOKENS_PER_ITEM_OUT_OF_RANGE");
    expect(codes).toContain("ONE_CALL_PER_TASK");
    const failure = estimate.audit[0].failures.find(
      (f) => f.code === "TOKENS_PER_ITEM_OUT_OF_RANGE",
    )!;
    expect(failure.detail).toContain("below the");
    expect(failure.detail).toContain("floor");
    // The loop floor repairs the shape, and the published estimate clears it.
    expect(estimate.validation.status).toBe("revised");
    expect(estimate.validation.failures).toEqual([]);
  });

  it("the reference-scale plan passes the backlog check with real headroom", () => {
    // The reconciled rendered case: 5 AI-assigned items, 520 AI effort-hours,
    // 690M tokens => 138M per item, inside the [100k, 1,000M] envelope.
    const estimate = estimateAiUsage(plan(5, 104))!;
    expect(estimate.workload.aiItemCount).toBe(5);
    expect(estimate.workload.aiEffortHours).toBe(520);
    expect(estimate.workload.agentHours).toBe(1_040);
    expect(estimate.workload.totalTokens.expected).toBeCloseTo(690_027_520, 0);
    expect(allCodes(estimate)).not.toContain("TOKENS_PER_ITEM_OUT_OF_RANGE");
    expect(estimate.validation.status).toBe("passed");
  });
});

// ---------------------------------------------------------------------------
// The limit of Layer 3 — pinned, not hidden
// ---------------------------------------------------------------------------

describe("what Layer 3 can and cannot see when the effort estimate is wrong", () => {
  it("every RATIO-based validator is still blind to a 10x effort error — and the backlog route is not", () => {
    const base = estimateAiUsage(plan(5, 104))!;
    const inflated = estimateAiUsage(plan(5, 1_040))!;

    // The error still propagates with a gain of exactly 1: ten times the
    // effort, ten times the agent-hours, ten times the tokens, ten times the
    // bill. Nothing here rescales the forecast to hide it.
    expect(inflated.workload.aiEffortHours / base.workload.aiEffortHours).toBeCloseTo(10, 6);
    expect(inflated.workload.agentHours / base.workload.agentHours).toBeCloseTo(10, 6);
    expect(
      inflated.workload.totalTokens.expected / base.workload.totalTokens.expected,
    ).toBeCloseTo(10, 6);
    expect(
      inflated.cost.providerTotal.expected / base.cost.providerTotal.expected,
    ).toBeCloseTo(10, 6);

    // …and every quantity that is a RATIO with agent-hours on both sides is
    // still IDENTICAL, because the error divides out of all of them. This is
    // unchanged and must stay pinned: it is the reason a ledger of passing
    // ratio checks proves nothing about scale.
    const burn = (e: typeof base) => e.workload.totalTokens.expected / e.workload.agentHours;
    const perEffortHour = (e: typeof base) => e.workload.agentHours / e.workload.aiEffortHours;
    const costPerHour = (e: typeof base) =>
      e.cost.providerTotal.expected / e.workload.agentHours;
    expect(burn(inflated)).toBeCloseTo(burn(base), 6);
    expect(perEffortHour(inflated)).toBeCloseTo(perEffortHour(base), 6);
    expect(costPerHour(inflated)).toBeCloseTo(costPerHour(base), 6);
    expect(inflated.workload.contextPerRequestTokens).toBeCloseTo(
      base.workload.contextPerRequestTokens,
      6,
    );
    expect(inflated.workload.cacheHitShareOfInput).toBeCloseTo(
      base.workload.cacheHitShareOfInput,
      6,
    );
    for (const method of [
      "burn_per_agent_hour",
      "cost_per_agent_hour",
      "bottom_up_vs_top_down",
      "agent_hours_proportionate",
    ] as const) {
      const of = (e: typeof base) =>
        e.validation.scaleChecks.find((c) => c.method === method)!;
      expect(of(inflated).status).toBe(of(base).status);
      expect(of(inflated).independentOfEffortEstimate).toBe(false);
    }

    // THE CHANGE. `backlog_operating_hours` is keyed on the item count and the
    // profiled complexity, both of which come from the customer's own work
    // tracker, so the effort error moves the forecast without moving the
    // bound — and the estimate is refused rather than published.
    expect(base.validation.status).toBe("passed");
    const backlogRoute = (e: typeof base) =>
      e.validation.topDown.routes.find((r) => r.method === "backlog_operating_hours")!;
    expect(backlogRoute(base).status).toBe("passed");
    expect(backlogRoute(inflated).status).toBe("failed");
    expect(backlogRoute(inflated).direction).toBe("over");
    expect(backlogRoute(inflated).independentOfEffortEstimate).toBe(true);

    expect(inflated.validation.status).toBe("unresolved");
    expect(inflated.validation.failures.map((f) => f.code)).toContain(
      "INDEPENDENT_SCALE_MISMATCH",
    );

    // And it is REPORTED, never silently repaired: an estimate out of scale
    // against its own backlog is an input problem, and capping the hours to
    // the nearest bound would publish a number chosen to quiet a validator.
    const failure = inflated.validation.failures.find(
      (f) => f.code === "INDEPENDENT_SCALE_MISMATCH",
    )!;
    expect(failure.revisionHint).toBeUndefined();
    expect(inflated.validation.revisions).toBe(0);
  });

  it("keys on item SIZE, not project size: a large well-decomposed programme passes", () => {
    // The guard against the obvious way this check could have gone wrong —
    // flagging every big project. 500 ordinary items consume 50,000 agent
    // operating hours in total and 100 apiece, and 100 is what the bound sees.
    const large = estimateAiUsage(plan(500, 50))!;
    expect(large.workload.agentHours).toBe(50_000);
    expect(large.workload.agentHours / large.workload.aiItemCount).toBe(100);
    expect(
      large.validation.topDown.routes.find((r) => r.method === "backlog_operating_hours")!.status,
    ).toBe("passed");
    expect(large.validation.status).toBe("passed");

    // The same total work in 25 epic-sized items does NOT pass — 2,000 hours
    // on one tracked item is the decomposition talking, not the token model.
    const epics = estimateAiUsage(plan(25, 1_000))!;
    expect(epics.workload.agentHours / epics.workload.aiItemCount).toBe(2_000);
    expect(epics.validation.status).toBe("unresolved");
  });

  it("cannot catch a 10x UNDER-estimate from the backlog alone, and says so", () => {
    // The honest limit. Five items at 10 hours each is an ordinary small
    // project; five at 104 is an ordinary larger one. Nothing about the item
    // COUNT distinguishes an under-estimate from small work, so this passes —
    // correctly, on the evidence available.
    const deflated = estimateAiUsage(plan(5, 10.4))!;
    expect(deflated.workload.agentHours / deflated.workload.aiItemCount).toBeCloseTo(20.8, 6);
    expect(deflated.validation.status).toBe("passed");

    // Only a MEASURED size signal closes it. With this company's own recorded
    // tokens-per-item, the same under-estimate is caught.
    const withHistory = estimateAiUsage(
      plan(5, 10.4, {
        evidence: { tokensPerAiItem: 138_000_000, sampleSize: 4 },
      }),
    )!;
    const route = withHistory.validation.topDown.routes.find(
      (r) => r.method === "company_history_per_item",
    )!;
    expect(route.status).toBe("failed");
    expect(route.direction).toBe("under");
    expect(route.independentOfEffortEstimate).toBe(true);
  });

  it("reports per-method which scale checks ran, which passed, and which could not run", () => {
    const estimate = estimateAiUsage(plan(5, 104))!;
    const checks = estimate.validation.scaleChecks;
    const by = (method: string) => checks.find((c) => c.method === method)!;

    // The independent routes that still cannot run on a bare workspace are
    // reported as unavailable — never as passed.
    expect(by("repository_scale").status).toBe("unavailable");
    expect(by("repository_scale").detail).toContain("No repository is connected");
    expect(by("company_history_burn").status).toBe("unavailable");
    expect(by("company_history_per_item").status).toBe("unavailable");
    expect(by("comparable_completed_projects").status).toBe("unavailable");

    // The per-agent-hour top-down check is marked as NOT independent of the
    // effort estimate, because both of its sides multiply the same hours.
    expect(by("bottom_up_vs_top_down").status).toBe("passed");
    expect(by("bottom_up_vs_top_down").independentOfEffortEstimate).toBe(false);
    expect(by("burn_per_agent_hour").independentOfEffortEstimate).toBe(false);
    expect(by("agent_hours_proportionate").independentOfEffortEstimate).toBe(false);
    // Corrected after the accuracy framework caught the contradiction: this
    // route DOES move under an effort-only injection, so declaring it blind
    // under-sold a working check.
    expect(by("schedule_capacity").independentOfEffortEstimate).toBe(true);

    // …and the one that IS, on a workspace with nothing recorded and no
    // repository connected, is the backlog route.
    expect(by("backlog_operating_hours").status).toBe("passed");
    expect(by("backlog_operating_hours").independentOfEffortEstimate).toBe(true);
    expect(
      checks.filter((c) => c.independentOfEffortEstimate && c.status === "passed").length,
    ).toBeGreaterThan(0);

    // "passed" is never claimed for a check that did not run.
    for (const check of checks) {
      expect(["passed", "failed", "unavailable"]).toContain(check.status);
      expect(check.detail.length).toBeGreaterThan(0);
    }
  });

  it("uses MEASURED company burn as a genuinely independent check when it exists", () => {
    // The only route out of benchmark-checks-benchmark. Supplied here; not
    // supplied by the engine today (scenario.ts passes no evidence).
    const measured = estimateAiUsage(
      plan(5, 104, { evidence: { tokensPerAgentHour: 120_000, sampleSize: 5 } }),
    )!;
    const failure = measured.audit[0].failures.find(
      (f) => f.code === "COMPANY_HISTORY_MISMATCH",
    )!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("5 recorded outcome(s)");
    expect(failure.detail).toContain("5.5×");
    // Measured history OUTRANKS the benchmark: the estimate is pulled toward
    // what this company actually burns, and the audit records it.
    expect(measured.validation.status).toBe("revised");
    expect(measured.audit.some((a) => a.change.includes("120k tokens/agent-hour"))).toBe(true);
    expect(
      measured.workload.totalTokens.expected / measured.workload.agentHours,
    ).toBeCloseTo(120_000, -3);
    expect(
      measured.validation.scaleChecks.find((c) => c.method === "company_history_burn")!.status,
    ).toBe("passed");

    // Agreeing history passes and is reported as an available check.
    const agreeing = estimateAiUsage(
      plan(5, 104, { evidence: { tokensPerAgentHour: 700_000, sampleSize: 5 } }),
    )!;
    expect(agreeing.validation.status).toBe("passed");
    expect(
      agreeing.validation.scaleChecks.find((c) => c.method === "company_history_burn")!.status,
    ).toBe("passed");
  });
});
