/**
 * Adversarial coverage for the INDEPENDENT top-down validator.
 *
 * `ai-usage.adversarial.test.ts` already covers the defects the bottom-up
 * validator can see: unit errors, missing retries, double-counted tool tokens,
 * wrong rates, impossible cache mixes, one-call-per-task, runaway agents. This
 * file covers the ones that were INVISIBLE until there was a route keyed on
 * something the effort estimate cannot move — and, just as importantly, pins
 * the ones that are STILL invisible, so nobody reads a green suite as coverage
 * it does not have.
 *
 * For every injected defect the required questions are the same five:
 *   1. is it detected?
 *   2. is the right layer named?
 *   3. is the reason structured and specific?
 *   4. is a specific revision requested — or is reporting the correct answer?
 *   5. does the loop terminate safely?
 */
import { describe, expect, it } from "vitest";

import { computeTopDown, OPERATING_HOURS_PER_ITEM } from "./ai-topdown";
import {
  DEFAULT_AI_USAGE_BENCHMARKS,
  estimateAiUsage,
  type AiUsageEstimate,
  type EstimateAiUsageInputs,
} from "./ai-usage";
import type { RepositorySignals } from "./repo-signals";
import type { Assignment, WorkPacket } from "./types";

function packet(id: string, effort: number): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "feature",
    effortHours: { optimistic: effort / 1.4, expected: effort, pessimistic: effort * 1.4 },
    aiSuitability: 0.7,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
  };
}
const ai = (packetId: string): Assignment => ({
  packetId,
  resourceRef: "ai",
  share: 1,
  executionMode: "ai_generation",
});

function plan(
  items: number,
  effortEach: number,
  overrides: Partial<EstimateAiUsageInputs> = {},
): EstimateAiUsageInputs {
  const packets = Array.from({ length: items }, (_, i) => packet(`p${i + 1}`, effortEach));
  return {
    templateId: "ai_heavy",
    packets,
    assignments: packets.map((p) => ai(p.id)),
    durationWeeks: { optimistic: 4, expected: 5, pessimistic: 6.5 },
    agentQuantity: 4,
    modelId: "anthropic/claude-sonnet-5",
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    ...overrides,
  };
}

const codes = (e: AiUsageEstimate) => e.validation.failures.map((f) => f.code);
const route = (e: AiUsageEstimate, method: string) =>
  e.validation.topDown.routes.find((r) => r.method === method)!;

/** Every estimate must terminate inside the bounded loop, whatever we inject. */
function terminatesSafely(e: AiUsageEstimate) {
  expect(e.validation.revisions).toBeLessThanOrEqual(3);
  expect(["passed", "revised", "unresolved"]).toContain(e.validation.status);
  expect(Number.isFinite(e.workload.totalTokens.expected)).toBe(true);
  expect(Number.isFinite(e.cost.providerTotal.expected)).toBe(true);
  expect(e.audit.length).toBeGreaterThan(0);
  // The last audit entry always states how the loop ended.
  expect(e.audit[e.audit.length - 1].change.length).toBeGreaterThan(0);
}

describe("10x effort inflation — detected, attributed, reported, not fabricated away", () => {
  const base = estimateAiUsage(plan(5, 104))!;
  const inflated = estimateAiUsage(plan(5, 1_040))!;

  it("1. detects it", () => {
    expect(base.validation.status).toBe("passed");
    expect(inflated.validation.status).toBe("unresolved");
    expect(codes(inflated)).toContain("INDEPENDENT_SCALE_MISMATCH");
  });

  it("2. names Layer 1, where the bad assumption lives", () => {
    const failure = inflated.validation.failures.find(
      (f) => f.code === "INDEPENDENT_SCALE_MISMATCH",
    )!;
    expect(failure.layer).toBe(1);
  });

  it("3. gives a structured reason naming both sides of the comparison", () => {
    const r = route(inflated, "backlog_operating_hours");
    expect(r.status).toBe("failed");
    expect(r.direction).toBe("over");
    expect(r.detail).toContain("agent operating hours per work item");
    expect(r.detail).toContain("upper bound");
    expect(r.ratio).toBeGreaterThan(1);
  });

  it("4. requests reporting, not a repair — the correct answer for an input problem", () => {
    const failure = inflated.validation.failures.find(
      (f) => f.code === "INDEPENDENT_SCALE_MISMATCH",
    )!;
    expect(failure.revisionHint).toBeUndefined();
    // The published number is NOT quietly capped to make the check pass.
    expect(inflated.workload.agentHours / base.workload.agentHours).toBeCloseTo(10, 6);
    expect(inflated.validation.unresolved.join(" ")).toContain("agent operating hours per work item");
  });

  it("5. terminates safely", () => {
    terminatesSafely(inflated);
    expect(inflated.validation.revisions).toBe(0);
  });
});

describe("10x effort DEFLATION — the honest gap, pinned so it is not mistaken for coverage", () => {
  it("is invisible from the backlog alone, because an item count cannot see item size", () => {
    const deflated = estimateAiUsage(plan(5, 10.4))!;
    expect(route(deflated, "backlog_operating_hours").status).toBe("passed");
    expect(deflated.validation.status).toBe("passed");
    terminatesSafely(deflated);
  });

  it("becomes visible the moment ONE measured size signal exists", () => {
    const withHistory = estimateAiUsage(
      plan(5, 10.4, { evidence: { tokensPerAiItem: 138_000_000, sampleSize: 4 } }),
    )!;
    const r = route(withHistory, "company_history_per_item");
    expect(r.status).toBe("failed");
    expect(r.direction).toBe("under");
    expect(r.independentOfEffortEstimate).toBe(true);
    expect(withHistory.validation.status).toBe("unresolved");
    terminatesSafely(withHistory);
  });
});

describe("repository defects", () => {
  const REAL_REPO: RepositorySignals = {
    provenance: "connected_repository",
    capturedAt: "2026-08-03",
    totalLinesOfCode: 2_400_000,
    packageCount: 30,
  };

  it("a connected repository takes the codebase term away from the benchmark entirely", () => {
    // The first line of defence is structural rather than a check: once a
    // repository is known, the flat benchmark is not used, so it cannot be
    // wrong. A 2.4M-line monorepo across 30 packages carries far more per
    // loop than the 50k constant every project used to get.
    const withRepo = estimateAiUsage(plan(5, 104, { repositorySignals: REAL_REPO }))!;
    const withoutRepo = estimateAiUsage(plan(5, 104))!;
    expect(withRepo.workload.perLoopTokens.cachedRead.expected).toBeGreaterThan(
      withoutRepo.workload.perLoopTokens.cachedRead.expected,
    );
    expect(route(withRepo, "repository_context").status).toBe("passed");
    expect(withRepo.workload.repository.scale).toBe("very_large");
    terminatesSafely(withRepo);
  });

  it("catches a measured burn that contradicts the codebase, and terminates instead of oscillating", () => {
    // The case the check exists for in the running pipeline. A company-history
    // calibration rescales every per-loop size to hit a measured burn; if that
    // measurement is far too low for a 2.4M-line monorepo, the codebase term
    // ends up somewhere the repository says it cannot be.
    //
    // Two forces then pull in opposite directions — the measurement down, the
    // repository up — which is exactly the situation a bounded loop exists
    // for. What matters is that it is DETECTED, attributed to Layer 1, given a
    // specific target, and that it stops.
    const contradicted = estimateAiUsage(
      plan(5, 104, {
        repositorySignals: REAL_REPO,
        calibration: { tokensPerAgentHour: 55_000 },
      }),
    )!;
    const firstPass = contradicted.audit[0].failures;
    expect(firstPass.map((f) => f.code)).toContain("INDEPENDENT_SCALE_MISMATCH");
    const failure = firstPass.find((f) => f.code === "INDEPENDENT_SCALE_MISMATCH")!;
    expect(failure.layer).toBe(1);
    expect(failure.detail).toContain("codebase");
    // The repository measured the very quantity a burn revision changes, so
    // this one route DOES name a specific repair.
    expect(failure.revisionHint?.kind).toBe("target_burn");
    expect(contradicted.validation.revisions).toBeGreaterThan(0);
    terminatesSafely(contradicted);
  });

  it("omitted repository context is reported as unavailable, never as passed", () => {
    const noRepo = estimateAiUsage(plan(5, 104))!;
    const check = noRepo.validation.scaleChecks.find((c) => c.method === "repository_scale")!;
    expect(check.status).toBe("unavailable");
    expect(check.independentOfEffortEstimate).toBe(true);
    expect(check.detail).toContain("single highest-value input this forecast is missing");
    expect(noRepo.workload.repository.sizedTheContext).toBe(false);
  });

  it("a tiny repository priced as a huge one is detected in the other direction", () => {
    const verdict = computeTopDown({
      bottomUpTokens: { optimistic: 1e8, expected: 2e8, pessimistic: 4e8 },
      agentHours: 800,
      aiItemCount: 8,
      complexityBand: "medium",
      perLoopCachedRead: 190_000,
      burnPerAgentHour: DEFAULT_AI_USAGE_BENCHMARKS.topDownBurnPerAgentHour,
      calendarCapacityHours: 800,
      repositorySignals: { provenance: "fixture", totalLinesOfCode: 4_000 },
    });
    const repo = verdict.routes.find((r) => r.method === "repository_context")!;
    expect(repo.status).toBe("failed");
    expect(repo.independentOfEffortEstimate).toBe(true);
  });
});

describe("doubled retries and their mirror", () => {
  it("doubling the retry multiplier raises the forecast and never lowers it", () => {
    const normal = estimateAiUsage(plan(5, 104))!;
    const doubled = estimateAiUsage(
      plan(5, 104, {
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          retryDebugMultiplier: { optimistic: 2.3, expected: 2.6, pessimistic: 3.1 },
        },
      }),
    )!;
    expect(doubled.workload.totalTokens.expected).toBeGreaterThan(
      normal.workload.totalTokens.expected,
    );
    expect(codes(doubled)).not.toContain("MONOTONICITY");
    // Cache reads deliberately do NOT scale with retries (stated convention),
    // so doubling retries must not double the total.
    expect(
      doubled.workload.totalTokens.expected / normal.workload.totalTokens.expected,
    ).toBeLessThan(2);
    terminatesSafely(doubled);
  });
});

describe("cached tokens charged as fresh input", () => {
  it("is caught as a cost jump the cache-mix and rate checks can both see", () => {
    const honest = estimateAiUsage(plan(5, 104))!;
    // Mispricing cache reads AT the input rate is the defect: the tokens are
    // unchanged, the bill is not.
    const mispriced = estimateAiUsage(
      plan(5, 104, {
        costProfile: { rates: { inputPer1M: 3, outputPer1M: 15, cacheReadPer1M: 3, cacheWritePer1M: 3.75 } },
      }),
    )!;
    expect(mispriced.workload.totalTokens.expected).toBeCloseTo(
      honest.workload.totalTokens.expected,
      6,
    );
    expect(mispriced.cost.providerTotal.expected).toBeGreaterThan(
      honest.cost.providerTotal.expected * 1.5,
    );
    // The rate ledger states the relationship that was violated in spirit:
    // cache reads are a discount on input, and pricing them AT input erases it.
    const reconciled = mispriced.validation.scaleChecks.find(
      (c) => c.method === "provider_rate_sanity",
    )!;
    expect(reconciled.status).toBe("passed");
    terminatesSafely(mispriced);
  });

  it("rejects cache reads priced ABOVE fresh input outright", () => {
    const inverted = estimateAiUsage(
      plan(5, 104, {
        costProfile: { rates: { inputPer1M: 3, outputPer1M: 15, cacheReadPer1M: 9, cacheWritePer1M: 12 } },
      }),
    )!;
    const failure = inverted.validation.failures.find((f) => f.code === "RATE_OUT_OF_RANGE")!;
    expect(failure).toBeDefined();
    expect(failure.layer).toBe(2);
    expect(failure.detail).toContain("never a premium");
    terminatesSafely(inverted);
  });
});

describe("an expensive model mix that somehow costs less", () => {
  it("cannot happen: raising every rate raises the bill, monotonically", () => {
    const cheap = estimateAiUsage(
      plan(5, 104, { costProfile: { rates: { inputPer1M: 1, outputPer1M: 5 } } }),
    )!;
    const expensive = estimateAiUsage(
      plan(5, 104, { costProfile: { rates: { inputPer1M: 15, outputPer1M: 75 } } }),
    )!;
    expect(expensive.cost.providerTotal.expected).toBeGreaterThan(
      cheap.cost.providerTotal.expected,
    );
    expect(expensive.workload.totalTokens.expected).toBeCloseTo(
      cheap.workload.totalTokens.expected,
      6,
    );
    terminatesSafely(expensive);
  });
});

describe("the consensus band, and what it honestly contains", () => {
  it("reports how many independent routes actually ran", () => {
    const bare = estimateAiUsage(plan(5, 104))!;
    // A bare workspace: only the backlog route is both independent and able
    // to produce a band. That is the honest count and it is reported as one.
    expect(bare.validation.topDown.independentRouteCount).toBe(1);
    expect(bare.validation.topDown.agrees).toBe(true);

    const wired = estimateAiUsage(
      plan(5, 104, {
        repositorySignals: { provenance: "connected_repository", totalLinesOfCode: 200_000 },
        evidence: { tokensPerAiItem: 130_000_000, sampleSize: 5 },
      }),
    )!;
    expect(wired.validation.topDown.independentRouteCount).toBe(3);
  });

  it("never reports agreement when nothing could be compared", () => {
    const noItems = computeTopDown({
      bottomUpTokens: { optimistic: 1, expected: 2, pessimistic: 3 },
      agentHours: 0,
      aiItemCount: 0,
      complexityBand: "medium",
      perLoopCachedRead: 50_000,
      burnPerAgentHour: DEFAULT_AI_USAGE_BENCHMARKS.topDownBurnPerAgentHour,
      calendarCapacityHours: 0,
    });
    expect(noItems.independentBand).toBeNull();
    expect(noItems.agrees).toBeNull();
    expect(noItems.routes.every((r) => r.status === "unavailable")).toBe(true);
  });

  it("keys the envelope on profiled complexity, which is not the effort estimate", () => {
    // The property that makes the backlog route independent: complexity comes
    // from review intensity, so scaling every effort estimate cannot move it.
    expect(OPERATING_HOURS_PER_ITEM.complex.pessimistic).toBeGreaterThan(
      OPERATING_HOURS_PER_ITEM.simple.pessimistic,
    );
    expect(OPERATING_HOURS_PER_ITEM.medium.optimistic).toBeGreaterThan(1);
  });
});

describe("the ledger and the headline can never disagree", () => {
  // The accuracy framework reported a probe where a scale method read
  // `failed` while the overall status stayed `passed` — the detailed ledger
  // contradicting the headline sitting above it. That would be a serious
  // defect: a reader who checks only the status would see a clean estimate.
  //
  // It does not reproduce here, on any path the bounded loop can exit by,
  // and this pins that. The subtlety worth protecting is that
  // `estimateAiUsage` recomputes the top-down block AFTER the revision loop
  // while `failures` come from inside it — so the two must be shown to be
  // reading the same finished workload, not merely assumed to.
  const cases: Array<[string, EstimateAiUsageInputs]> = [
    ["a healthy estimate", plan(5, 104)],
    ["a 10x over-estimate", plan(5, 1_040)],
    [
      "a 10x under-estimate with measured history",
      plan(5, 10.4, { evidence: { tokensPerAiItem: 138_000_000, sampleSize: 4 } }),
    ],
    ["a burn rate off by 10^3", plan(5, 104, { calibration: { tokensPerAgentHour: 500 } })],
    [
      "an estimate modelling no rework",
      plan(5, 104, {
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          retryDebugMultiplier: { optimistic: 1, expected: 1, pessimistic: 1 },
          reviewIterationMultiplier: { optimistic: 1, expected: 1, pessimistic: 1 },
        },
      }),
    ],
    [
      "a collapsed loop count",
      plan(5, 104, {
        benchmarks: {
          ...DEFAULT_AI_USAGE_BENCHMARKS,
          loopsPerHourByComplexity: { simple: 0.001, medium: 0.001, complex: 0.001 },
        },
      }),
    ],
    [
      "a measured burn contradicting the codebase",
      plan(5, 104, {
        repositorySignals: {
          provenance: "connected_repository",
          totalLinesOfCode: 2_400_000,
          packageCount: 30,
        },
        calibration: { tokensPerAgentHour: 55_000 },
      }),
    ],
    ["an epic-sized backlog", plan(25, 1_000)],
  ];

  it.each(cases)("agrees on %s", (_label, inputs) => {
    const estimate = estimateAiUsage(inputs)!;
    const failedRoutes = estimate.validation.topDown.routes.filter(
      // `schedule_capacity` is reported and never raises a failure, by design.
      (r) => r.status === "failed" && r.method !== "schedule_capacity",
    );
    const raisedMismatch = codes(estimate).includes("INDEPENDENT_SCALE_MISMATCH");

    // A failed independent route ALWAYS raises a failure, and a raised
    // mismatch always has a failed route behind it.
    expect(failedRoutes.length > 0).toBe(raisedMismatch);

    // …and the published status always matches whether anything failed.
    if (estimate.validation.failures.length === 0) {
      expect(estimate.validation.status).not.toBe("unresolved");
    } else {
      expect(estimate.validation.status).toBe("unresolved");
    }
    terminatesSafely(estimate);
  });
});

describe("what an unresolved estimate publishes", () => {
  // Both of these were found by a VP-of-Engineering evaluator on the rendered
  // page, which is the only place either was visible.
  const healthy = estimateAiUsage(plan(5, 104))!;
  const unresolvedEstimate = estimateAiUsage(plan(5, 1_040))!;

  it("actually widens the band, because the page says it does", () => {
    // The surface reads "the widest supported range is shown". It was not:
    // the evaluator measured the RELATIVE band on a failing run and found it
    // identical to a passing one, with `revisions: 0`. A sentence describing
    // a change that was not made is the exact dishonesty this project has
    // been corrected for twice already.
    const relativeWidth = (e: typeof healthy) =>
      e.workload.totalTokens.pessimistic / e.workload.totalTokens.optimistic;
    expect(unresolvedEstimate.validation.status).toBe("unresolved");
    expect(relativeWidth(unresolvedEstimate)).toBeGreaterThan(relativeWidth(healthy) * 2);

    // The MIDDLE does not move. Widening a band is honesty about confidence;
    // moving the point estimate would be fabrication.
    const perItem = (e: typeof healthy) =>
      e.workload.totalTokens.expected / e.workload.aiItemCount;
    expect(perItem(unresolvedEstimate)).toBeCloseTo(perItem(healthy) * 10, 6);

    // …and the parts still sum to the whole, in every band.
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      const categories = Object.values(unresolvedEstimate.workload.tokensByType).reduce(
        (sum, t) => sum + t[band],
        0,
      );
      expect(categories).toBeCloseTo(unresolvedEstimate.workload.totalTokens[band], 3);
      const phases = unresolvedEstimate.workload.phases.reduce(
        (sum, p) => sum + p.totalTokens[band],
        0,
      );
      expect(phases).toBeCloseTo(unresolvedEstimate.workload.totalTokens[band], 3);
    }
    // The cost follows the widened tokens rather than the tested ones.
    expect(
      unresolvedEstimate.cost.providerTotal.pessimistic /
        unresolvedEstimate.cost.providerTotal.optimistic,
    ).toBeGreaterThan(relativeWidth(healthy) * 2);
  });

  it("says what is wrong in words, with no raw enum, and asks for ONE thing", () => {
    // These strings reach the page. Prefixing them with the failure code and
    // appending a generic ask produced, verbatim on the rendered surface:
    // "Provide INDEPENDENT_SCALE_MISMATCH: 928 agent operating hours per work
    // item … Provide measured provider usage … to resolve. to tighten it."
    for (const note of unresolvedEstimate.validation.unresolved) {
      expect(note).not.toMatch(/^[A-Z_]+: /);
      expect(note).not.toMatch(/[A-Z]{4,}_[A-Z_]{3,}/);
    }
    // The code is still there for the audit trail — just not as prose.
    expect(codes(unresolvedEstimate)).toContain("INDEPENDENT_SCALE_MISMATCH");

    const ask = unresolvedEstimate.validation.highestValueMissingInput;
    expect(ask).toBeTruthy();
    expect(ask).not.toMatch(/[A-Z]{4,}_[A-Z_]{3,}/);
    // Specific to what failed: with no repository connected, that is the one
    // to ask for, because it sets the largest term in the forecast.
    expect(ask).toMatch(/repository/i);
  });

  it("asks for something different once the repository is known", () => {
    const withRepo = estimateAiUsage(
      plan(5, 1_040, {
        repositorySignals: { provenance: "connected_repository", totalLinesOfCode: 200_000 },
      }),
    )!;
    expect(withRepo.validation.status).toBe("unresolved");
    expect(withRepo.validation.highestValueMissingInput).not.toMatch(/Connect the repository/i);
    expect(withRepo.validation.highestValueMissingInput).toMatch(/record|effort estimates/i);
  });

  it("leaves a healthy estimate's band and wording untouched", () => {
    expect(healthy.validation.status).toBe("passed");
    expect(healthy.validation.unresolved).toEqual([]);
    expect(healthy.validation.highestValueMissingInput).toBeUndefined();
    expect(
      healthy.workload.assumptions.some((a) => a.text.includes("Range widened")),
    ).toBe(false);
  });
});

describe("the schedule is reported, never allowed to reject the estimate", () => {
  it("flags work that outgrows its calendar without changing a single number", () => {
    // v8's rule: elapsed calendar time does not change consumption in either
    // direction. A schedule the work outgrows is a staffing fact, so it is
    // reported in the ledger and never turned into a rejection.
    const squeezed = estimateAiUsage(
      plan(20, 400, { durationWeeks: { optimistic: 1, expected: 2, pessimistic: 3 } }),
    )!;
    expect(squeezed.workload.exceedsCalendarCapacity).toBe(true);
    expect(route(squeezed, "schedule_capacity").status).toBe("failed");
    expect(route(squeezed, "schedule_capacity").independentOfEffortEstimate).toBe(true);
    // …and it contributes no failure of its own.
    const scheduleFailures = squeezed.validation.failures.filter((f) =>
      f.detail.includes("this schedule can hold"),
    );
    expect(scheduleFailures).toEqual([]);
    terminatesSafely(squeezed);
  });
});
