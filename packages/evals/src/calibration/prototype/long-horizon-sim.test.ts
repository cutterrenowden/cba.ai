/**
 * STRESS SUITE for the long-horizon simulator prototype + G8 gate.
 *
 * Every test uses an explicit fixed seed; the suite is deterministic. The
 * CRITICAL test is the non-collapse property: program-level uncertainty
 * must NOT shrink toward sqrt-n as the item count grows, because the
 * shared factors (regime, repo, task group) do not diversify — the
 * corpus-measured structure (152x shared offset vs x/1.13 within-task)
 * that round 1 pinned and round 3's out-of-group under-coverage confirmed.
 *
 * The ADVERSARIAL tests encode E's round-4b attack: optimistic-prior
 * scenarios that would produce confident, gate-compliant, catastrophically
 * wrong plans — each must be REFUSED by the prior-provenance gate.
 */
import { describe, expect, it } from "vitest";

import {
  defaultParams,
  simulate,
  type SimScenario,
  type SimScenarioParams,
  type SimWorkItem,
  type WorkItemClassFlags,
} from "./long-horizon-sim";
import {
  fromShortHorizonForecast,
  type ItemDistribution,
} from "./item-distribution";
import { simParam, type SimParam } from "./provenance";

// ---------------------------------------------------------------------------
// Scenario builders
// ---------------------------------------------------------------------------

function flags(over: Partial<WorkItemClassFlags> = {}): WorkItemClassFlags {
  return {
    aiSuitable: true,
    humanOwned: false,
    reviewRequired: true,
    integration: false,
    ...over,
  };
}

function uniformItems(
  n: number,
  over: Partial<Omit<SimWorkItem, "id">> = {},
): SimWorkItem[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `it-${i + 1}`,
    cls: flags(),
    dependencies: [],
    sizeClass: "in_support" as const,
    taskGroup: "g1",
    repoId: "r1",
    ...over,
  }));
}

/** Same ids/order as uniformItems so the RNG streams match exactly. */
function chainItems(n: number): SimWorkItem[] {
  return uniformItems(n).map((item, i) => ({
    ...item,
    dependencies: i === 0 ? [] : [`it-${i}`],
  }));
}

function scenario(
  items: SimWorkItem[],
  over: Partial<Omit<SimScenario, "items" | "params">> = {},
  params: SimScenarioParams = defaultParams(),
): SimScenario {
  return {
    items,
    agents: 3,
    maxConcurrentAgents: 4,
    reviewers: { capacityHoursPerWeek: 20, pickupLatencyWeeks: 0.01 },
    humanCapacityHoursPerWeek: 40,
    deadlineWeeks: 13,
    params,
    ...over,
  };
}

function withCentral(
  param: SimParam,
  central: number,
  extra: Partial<SimParam> = {},
): SimParam {
  return simParam({
    ...param,
    low: Math.min(param.low, central),
    central,
    high: Math.max(param.high, central),
    ...extra,
  });
}

/** The E1-exists fixture: review-loop quantities measured, not priors. */
function measuredReviewParams(): SimScenarioParams {
  const p = defaultParams();
  return {
    ...p,
    reviewServiceHoursPerItem: simParam({
      ...p.reviewServiceHoursPerItem,
      low: 0.8,
      central: 1.0,
      high: 1.3,
      provenance: "measured",
      source: "E1 fixture (pretend instrumentation exists)",
    }),
    qReviewPass: simParam({
      ...p.qReviewPass,
      low: 0.85,
      central: 0.9,
      high: 0.95,
      provenance: "measured",
      source: "E1 fixture",
    }),
    reworkFraction: simParam({
      ...p.reworkFraction,
      low: 0.25,
      central: 0.3,
      high: 0.4,
      provenance: "measured",
      source: "E1 fixture",
    }),
    pFail: withCentral(p.pFail, 0),
  };
}

// ---------------------------------------------------------------------------
// Determinism
// ---------------------------------------------------------------------------

describe("determinism", () => {
  it("same seed -> byte-identical summary; different seed -> different draws", () => {
    const s = scenario(uniformItems(12));
    const a = simulate(s, { seed: 101, replicates: 60 });
    const b = simulate(s, { seed: 101, replicates: 60 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const c = simulate(s, { seed: 102, replicates: 60 });
    expect(c.tokens.p50).not.toBe(a.tokens.p50);
  });
});

// ---------------------------------------------------------------------------
// Stress: many independent tasks / dominant critical path / parallelism
// ---------------------------------------------------------------------------

describe("scheduling stress (measured-review fixture so calendar emits)", () => {
  it("many independent in-support tasks: calendar emits and is sane", () => {
    const s = scenario(uniformItems(60), {}, measuredReviewParams());
    const out = simulate(s, { seed: 7, replicates: 80 });
    expect(out.calendarWeeks.status).toBe("emitted");
    if (out.calendarWeeks.status === "emitted") {
      expect(out.calendarWeeks.value.p50).toBeGreaterThan(0);
      // 60 reviews at ~1h on 20 h/wk is >= 3 weeks of reviewer lane alone.
      expect(out.calendarWeeks.value.p50).toBeGreaterThan(2.5);
    }
  });

  it("a dominant critical path is not parallelized away by agents", () => {
    const params = measuredReviewParams();
    const chain1 = simulate(scenario(chainItems(12), { agents: 1 }, params), {
      seed: 21,
      replicates: 60,
    });
    const chain4 = simulate(scenario(chainItems(12), { agents: 4 }, params), {
      seed: 21,
      replicates: 60,
    });
    const independent4 = simulate(
      scenario(uniformItems(12), { agents: 4 }, params),
      { seed: 21, replicates: 60 },
    );
    expect(chain1.calendarWeeks.status).toBe("emitted");
    if (
      chain1.calendarWeeks.status === "emitted" &&
      chain4.calendarWeeks.status === "emitted" &&
      independent4.calendarWeeks.status === "emitted"
    ) {
      // Agents cannot shorten a pure chain.
      expect(chain4.calendarWeeks.value.p50).toBeCloseTo(
        chain1.calendarWeeks.value.p50,
        9,
      );
      // The chained backlog takes at least as long as the independent one.
      expect(chain4.calendarWeeks.value.p50).toBeGreaterThanOrEqual(
        independent4.calendarWeeks.value.p50 - 1e-9,
      );
    }
  });

  it("heavy parallel AI: more agents shorten the calendar and never change tokens; the concurrency cap binds", () => {
    const params = measuredReviewParams();
    // Fast reviewers so execution, not review, dominates this scenario.
    const fastReview = { capacityHoursPerWeek: 400, pickupLatencyWeeks: 0 };
    const one = simulate(
      scenario(uniformItems(24), { agents: 1, reviewers: fastReview }, params),
      { seed: 33, replicates: 60 },
    );
    const five = simulate(
      scenario(
        uniformItems(24),
        { agents: 5, maxConcurrentAgents: 8, reviewers: fastReview },
        params,
      ),
      { seed: 33, replicates: 60 },
    );
    const tenCapped = simulate(
      scenario(
        uniformItems(24),
        { agents: 10, maxConcurrentAgents: 4, reviewers: fastReview },
        params,
      ),
      { seed: 33, replicates: 60 },
    );
    const fourExact = simulate(
      scenario(
        uniformItems(24),
        { agents: 4, maxConcurrentAgents: 4, reviewers: fastReview },
        params,
      ),
      { seed: 33, replicates: 60 },
    );
    // Same seed: consumption identical whatever the staffing.
    expect(five.tokens.p50).toBe(one.tokens.p50);
    expect(tenCapped.tokens.p50).toBe(one.tokens.p50);
    if (
      one.calendarWeeks.status === "emitted" &&
      five.calendarWeeks.status === "emitted" &&
      tenCapped.calendarWeeks.status === "emitted" &&
      fourExact.calendarWeeks.status === "emitted"
    ) {
      expect(five.calendarWeeks.value.p50).toBeLessThan(
        one.calendarWeeks.value.p50,
      );
      // 10 staffed at cap 4 schedules exactly like 4 staffed.
      expect(tenCapped.calendarWeeks.value.p50).toBeCloseTo(
        fourExact.calendarWeeks.value.p50,
        9,
      );
    }
  });

  it("review-constrained: scarce review capacity stretches the calendar; latency adds to it", () => {
    const params = measuredReviewParams();
    const scarce = simulate(
      scenario(
        uniformItems(24),
        { reviewers: { capacityHoursPerWeek: 2, pickupLatencyWeeks: 0 } },
        params,
      ),
      { seed: 41, replicates: 60 },
    );
    const ample = simulate(
      scenario(
        uniformItems(24),
        { reviewers: { capacityHoursPerWeek: 40, pickupLatencyWeeks: 0 } },
        params,
      ),
      { seed: 41, replicates: 60 },
    );
    const latent = simulate(
      scenario(
        uniformItems(24),
        { reviewers: { capacityHoursPerWeek: 40, pickupLatencyWeeks: 0.2 } },
        params,
      ),
      { seed: 41, replicates: 60 },
    );
    if (
      scarce.calendarWeeks.status === "emitted" &&
      ample.calendarWeeks.status === "emitted" &&
      latent.calendarWeeks.status === "emitted"
    ) {
      expect(scarce.calendarWeeks.value.p50).toBeGreaterThan(
        ample.calendarWeeks.value.p50 * 3,
      );
      expect(latent.calendarWeeks.value.p50).toBeGreaterThan(
        ample.calendarWeeks.value.p50,
      );
    }
  });
});

// ---------------------------------------------------------------------------
// Stress: correlated underperformance, rework, failures
// ---------------------------------------------------------------------------

describe("correlation and failure stress", () => {
  it("regime M at the pessimistic tail moves EVERY replicate together (correlated, not averaged away)", () => {
    const base = scenario(uniformItems(40));
    const shifted = scenario(uniformItems(40), {}, {
      ...defaultParams(),
      regimeShift: withCentral(defaultParams().regimeShift, 3, {
        source: "stress: pessimistic regime tail",
      }),
    });
    const a = simulate(base, { seed: 55, replicates: 80 });
    const b = simulate(shifted, { seed: 55, replicates: 80 });
    // Same seed, same draws: the deterministic x3 regime shift scales every
    // replicate's tokens exactly — p50 AND p10 both move by 3.
    expect(b.tokens.p50 / a.tokens.p50).toBeCloseTo(3, 6);
    expect(b.tokens.p10 / a.tokens.p10).toBeCloseTo(3, 6);
  });

  it("rework loops and first-class failures appear, keep their consumption, and cost scope", () => {
    const p = defaultParams();
    const stressed = scenario(uniformItems(30), {}, {
      ...p,
      qReviewPass: withCentral(p.qReviewPass, 0.5),
      reworkFraction: withCentral(p.reworkFraction, 0.5),
      pFail: withCentral(p.pFail, 0.15),
    });
    const clean = scenario(uniformItems(30), {}, {
      ...p,
      qReviewPass: withCentral(p.qReviewPass, 0.95),
      reworkFraction: withCentral(p.reworkFraction, 0.5),
      pFail: withCentral(p.pFail, 0),
    });
    const a = simulate(stressed, { seed: 71, replicates: 100 });
    const b = simulate(clean, { seed: 71, replicates: 100 });
    expect(a.reworkAttemptsMean).toBeGreaterThan(5); // >= 1 rework attempt, many times over
    expect(a.failureRateMean).toBeGreaterThan(0.08);
    expect(a.failureRateMean).toBeLessThan(0.25);
    expect(a.deliveredScope.p50).toBeLessThan(0.95);
    expect(a.deliveredScope.p50).toBeGreaterThan(0.6);
    // Failures keep consumption and rework adds it: stressed tokens exceed clean.
    expect(a.tokens.p50).toBeGreaterThan(b.tokens.p50 * 1.1);
  });
});

// ---------------------------------------------------------------------------
// CRITICAL: uncertainty must NOT collapse as task count grows
// ---------------------------------------------------------------------------

describe("CRITICAL: no sqrt-n collapse of program uncertainty", () => {
  it("program band at 200 items keeps the shared component; only the idiosyncratic part shrinks", () => {
    const p = defaultParams();
    const params: SimScenarioParams = {
      ...p,
      qReviewPass: withCentral(p.qReviewPass, 0.95),
      pFail: withCentral(p.pFail, 0),
    };
    const small = simulate(scenario(uniformItems(10), {}, params), {
      seed: 99,
      replicates: 400,
    });
    const large = simulate(scenario(uniformItems(200), {}, params), {
      seed: 99,
      replicates: 400,
    });

    const sd10 = small.varianceDecomposition.sdLnTokensFull;
    const sd200 = large.varianceDecomposition.sdLnTokensFull;
    // sqrt-n would predict sd200 ~ sd10 * sqrt(10/200) = 0.224 * sd10.
    const sqrtNPrediction = sd10 * Math.sqrt(10 / 200);
    expect(sd200).toBeGreaterThan(2.5 * sqrtNPrediction);
    // The shared component survives outright: the 200-item band is nearly as
    // wide as the 10-item band (shared sd ~0.59 dominates both).
    expect(sd200).toBeGreaterThan(0.45);
    expect(sd200).toBeGreaterThan(0.8 * sd10);
    // Mechanism check: with shared factors disabled, sqrt-n DOES apply.
    const idio10 = small.varianceDecomposition.sdLnTokensIdioOnly;
    const idio200 = large.varianceDecomposition.sdLnTokensIdioOnly;
    expect(idio200).toBeLessThan(0.5 * idio10);
    // And the decomposition attributes the surviving width to shared factors.
    expect(large.varianceDecomposition.sharedShareOfVariance).toBeGreaterThan(0.9);
  });
});

// ---------------------------------------------------------------------------
// Q4-scale backlog
// ---------------------------------------------------------------------------

function q4Backlog(): SimWorkItem[] {
  const items: SimWorkItem[] = [];
  for (let i = 1; i <= 140; i++) {
    const integration = i % 14 === 0;
    items.push({
      id: `ai-${i}`,
      cls: flags({ integration }),
      dependencies:
        integration && i > 3 ? [`ai-${i - 1}`, `ai-${i - 2}`, `ai-${i - 3}`] :
        i % 5 === 0 && i > 1 ? [`ai-${i - 1}`] : [],
      sizeClass: i <= 56 ? "in_support" : "out_of_support",
      taskGroup: `g${1 + (i % 4)}`,
      repoId: i % 3 === 0 ? "repo-b" : "repo-a",
    });
  }
  for (let i = 1; i <= 60; i++) {
    items.push({
      id: `human-${i}`,
      cls: flags({ aiSuitable: false, humanOwned: true, reviewRequired: false }),
      dependencies: [],
      sizeClass: "out_of_support",
      taskGroup: "human",
      repoId: "repo-a",
      humanEffortHours: 16,
    });
  }
  return items;
}

describe("Q4-scale backlog (~200 items)", () => {
  it("runs, reports minority measured coverage, and the gate refuses calendar and total cost", () => {
    const s = scenario(q4Backlog());
    const out = simulate(s, { seed: 2026, replicates: 150 });

    // Sanity on the emitted (compute) outputs.
    expect(out.tokens.p50).toBeGreaterThan(50e6);
    expect(out.tokens.p50).toBeLessThan(50e9);
    expect(out.costUsd.p50).toBeGreaterThan(30);
    expect(out.deliveredScope.p50).toBeLessThan(1);

    // Measured links cover a minority of tokens (priors-quoting-priors
    // numerals; the qualitative claim is the robust one).
    expect(out.measuredCoverageShare).toBeLessThan(0.5);

    // G8: both gated outputs refused — review-loop quantities are priors.
    expect(out.calendarWeeks.status).toBe("refused");
    expect(out.totalDeliveryCostUsd.status).toBe("refused");
    if (out.calendarWeeks.status === "refused") {
      const refusal = out.calendarWeeks.refusal;
      const top = refusal.bindingParameters[0];
      // Review service time is the top-ranked binding parameter.
      expect(
        refusal.bindingParameters
          .filter((b) => b.binding !== "none")
          .map((b) => b.key),
      ).toContain("reviewServiceHoursPerItem");
      expect(top.impactRatio).toBeGreaterThan(1.25);
      expect(refusal.feasibilityScreen.capacityMultiple.central).toBeGreaterThan(1);
      expect(refusal.measurementDemand.join(" ")).toContain("E1");
    }
  });
});

// ---------------------------------------------------------------------------
// ADVERSARIAL: optimistic priors that would produce confident wrong plans
// ---------------------------------------------------------------------------

describe("ADVERSARIAL: the gate refuses confident optimistic-prior plans", () => {
  it("narrowed optimistic review prior: every feasibility number looks green, gate still refuses (narrowing is not measuring)", () => {
    const p = defaultParams();
    const adversarial: SimScenarioParams = {
      ...p,
      // The author pins the review prior at a flat, friendly 0.2 h/item and
      // near-certain review pass — the exact E round-4b attack.
      reviewServiceHoursPerItem: simParam({
        ...p.reviewServiceHoursPerItem,
        low: 0.2,
        central: 0.2,
        high: 0.2,
        provenance: "prior",
        source: "author optimism",
      }),
      qReviewPass: simParam({
        ...p.qReviewPass,
        low: 0.98,
        central: 0.98,
        high: 0.98,
        provenance: "prior",
        source: "author optimism",
      }),
      pFail: withCentral(p.pFail, 0),
    };
    const s = scenario(uniformItems(140), {}, adversarial);
    const out = simulate(s, { seed: 4242, replicates: 80 });

    // The screen itself looks fine — that is the trap being closed.
    expect(out.calendarWeeks.status).toBe("refused");
    if (out.calendarWeeks.status === "refused") {
      const refusal = out.calendarWeeks.refusal;
      expect(refusal.feasibilityScreen.capacityMultiple.central).toBeLessThan(1);
      const review = refusal.bindingParameters.find(
        (b) => b.key === "reviewServiceHoursPerItem",
      )!;
      // Flat range -> no sensitivity signal -> STRUCTURAL binding catches it.
      expect(review.binding).toBe("structural");
      expect(review.note).toContain("narrowing is not measuring");
      expect(refusal.reason).toContain("reviewServiceHoursPerItem");
    }
  });

  it("review time measured but q still a prior: refused — every structural candidate must be measured", () => {
    const p = measuredReviewParams();
    const partial: SimScenarioParams = {
      ...p,
      qReviewPass: simParam({
        ...p.qReviewPass,
        provenance: "prior",
        source: "still a guess",
      }),
    };
    const out = simulate(scenario(uniformItems(40), {}, partial), {
      seed: 909,
      replicates: 60,
    });
    expect(out.calendarWeeks.status).toBe("refused");
    if (out.calendarWeeks.status === "refused") {
      expect(
        out.calendarWeeks.refusal.bindingParameters.some(
          (b) => b.key === "qReviewPass" && b.provenance === "prior" && b.binding !== "none",
        ),
      ).toBe(true);
    }
  });

  it("all-friendly Q4 (no scope motion, no failures, friendly dials): still refused", () => {
    const p = defaultParams();
    const friendly: SimScenarioParams = {
      ...p,
      pFail: withCentral(p.pFail, 0),
      qReviewPass: withCentral(p.qReviewPass, 0.95),
      regimeSigma: withCentral(p.regimeSigma, Math.log(1.05)),
    };
    const out = simulate(scenario(q4Backlog(), {}, friendly), {
      seed: 1313,
      replicates: 60,
    });
    expect(out.calendarWeeks.status).toBe("refused");
    expect(out.totalDeliveryCostUsd.status).toBe("refused");
  });

  it("the E1 fixture unlocks calendar but NOT total delivery cost (spec authoring and rate remain unmeasured)", () => {
    const out = simulate(scenario(uniformItems(40), {}, measuredReviewParams()), {
      seed: 606,
      replicates: 60,
    });
    expect(out.calendarWeeks.status).toBe("emitted");
    expect(out.totalDeliveryCostUsd.status).toBe("refused");
    if (out.totalDeliveryCostUsd.status === "refused") {
      const keys = out.totalDeliveryCostUsd.refusal.bindingParameters
        .filter((b) => b.binding !== "none" && (b.provenance === "prior" || b.provenance === "policy"))
        .map((b) => b.key);
      expect(keys).toContain("specAuthoringHoursPerItem");
    }
  });
});

// ---------------------------------------------------------------------------
// INTEGRATION CONTRACT: injected item distributions (item-distribution.ts)
// ---------------------------------------------------------------------------

function mockDistribution(over: Partial<ItemDistribution> = {}): ItemDistribution {
  return {
    tokensLn: { mu: Math.log(632_146), sigmaIdio: 0.5 },
    activeHoursLn: { mu: Math.log(0.0346), sigmaIdio: 0.5 },
    sharedFactorKeys: ["regime", "repo:r1", "group:g1"],
    failure: { pFail: 0, provenance: "prior", source: "mock" },
    links: [
      {
        key: "tokensPerAttempt",
        provenance: "measured",
        source: "mock short-horizon corpus fit",
        affects: ["totalDeliveryCostUsd"],
      },
      {
        key: "activeHoursPerAttempt",
        provenance: "measured",
        source: "mock short-horizon corpus fit",
        affects: ["calendarWeeks"],
      },
    ],
    ...over,
  };
}

function injectAll(
  items: SimWorkItem[],
  dist: ItemDistribution,
): Record<string, ItemDistribution> {
  return Object.fromEntries(items.map((i) => [i.id, dist]));
}

describe("item-distribution injection contract", () => {
  it("(1) injected idio sigma lands in the idio channel only; the shared channel is untouched", () => {
    const items = uniformItems(1);
    const wide = simulate(
      scenario(items, {
        itemDistributions: injectAll(
          items,
          mockDistribution({ tokensLn: { mu: Math.log(632_146), sigmaIdio: 0.5 } }),
        ),
      }, measuredReviewParams()),
      { seed: 77, replicates: 300 },
    );
    const narrow = simulate(
      scenario(items, {
        itemDistributions: injectAll(
          items,
          mockDistribution({ tokensLn: { mu: Math.log(632_146), sigmaIdio: 0.05 } }),
        ),
      }, measuredReviewParams()),
      { seed: 77, replicates: 300 },
    );
    // Idio channel tracks the injected sigma (rework adds a little noise).
    expect(wide.varianceDecomposition.sdLnTokensIdioOnly).toBeGreaterThan(0.4);
    expect(wide.varianceDecomposition.sdLnTokensIdioOnly).toBeLessThan(0.65);
    expect(narrow.varianceDecomposition.sdLnTokensIdioOnly).toBeLessThan(0.2);
    // Shared channel is the simulator's own and must not move with it.
    const sharedOf = (s: typeof wide) =>
      Math.sqrt(
        Math.max(
          0,
          s.varianceDecomposition.sdLnTokensFull ** 2 -
            s.varianceDecomposition.sdLnTokensIdioOnly ** 2,
        ),
      );
    expect(Math.abs(sharedOf(wide) - sharedOf(narrow))).toBeLessThan(0.15);
  });

  it("(2) a provenance-prior link in the injected distribution still trips the gate", () => {
    const items = uniformItems(20);
    // Control: E1 fixture without injection emits the calendar.
    const control = simulate(scenario(items, {}, measuredReviewParams()), {
      seed: 88,
      replicates: 60,
    });
    expect(control.calendarWeeks.status).toBe("emitted");
    // Same scenario, injected distributions whose HOURS link is a prior.
    const injectedPrior = mockDistribution({
      links: [
        {
          key: "tokensPerAttempt",
          provenance: "measured",
          source: "mock",
          affects: ["totalDeliveryCostUsd"],
        },
        {
          key: "activeHoursPerAttempt",
          provenance: "prior",
          source: "short-horizon N-forecast is a prior for this item class",
          affects: ["calendarWeeks"],
        },
      ],
    });
    const gated = simulate(
      scenario(items, { itemDistributions: injectAll(items, injectedPrior) }, measuredReviewParams()),
      { seed: 88, replicates: 60 },
    );
    expect(gated.calendarWeeks.status).toBe("refused");
    if (gated.calendarWeeks.status === "refused") {
      const blocker = gated.calendarWeeks.refusal.bindingParameters.find(
        (b) => b.key === "item:activeHoursPerAttempt",
      )!;
      expect(blocker.provenance).toBe("prior");
      expect(blocker.binding).toBe("structural");
      expect(blocker.note).toContain("provenance gates directly");
    }
  });

  it("(3) same-seed determinism survives injection; the adapter stub stays a stub", () => {
    const items = uniformItems(8);
    const over = { itemDistributions: injectAll(items, mockDistribution()) };
    const a = simulate(scenario(items, over), { seed: 123, replicates: 60 });
    const b = simulate(scenario(items, over), { seed: 123, replicates: 60 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(() =>
      fromShortHorizonForecast(
        {
          tokensP50: 632_146,
          tokensSigmaIdio: 0.206,
          activeHoursP50: 0.0346,
          activeHoursSigmaIdio: 0.206,
          links: [],
          failure: { pFail: 0, provenance: "prior", source: "stub" },
        },
        { repoId: "r1", taskGroup: "g1" },
      ),
    ).toThrow(/short-horizon/);
  });
});

// ---------------------------------------------------------------------------
// Policy-ACCEPTED path (E overnight code-review fix: rate card was
// structurally binding + policy -> totalDeliveryCostUsd was permanently
// unemittable; decisions get an acceptance path, priors never do)
// ---------------------------------------------------------------------------

describe("policy acceptance (G8): decisions are acceptable, priors are not", () => {
  /** E1+E2 fixture: every COST prior measured; only the rate card (policy) left. */
  function measuredCostParams(): SimScenarioParams {
    const p = measuredReviewParams();
    return {
      ...p,
      specAuthoringHoursPerItem: simParam({
        ...p.specAuthoringHoursPerItem,
        low: 1.0,
        central: 1.2,
        high: 1.5,
        provenance: "measured",
        source: "E2 fixture (pretend mini-program measured spec authoring)",
      }),
    };
  }

  it("total delivery cost: refused without acceptance, emitted with it, and the acceptance is recorded in the output", () => {
    const items = uniformItems(30);
    const without = simulate(scenario(items, {}, measuredCostParams()), {
      seed: 314,
      replicates: 60,
    });
    expect(without.totalDeliveryCostUsd.status).toBe("refused");
    if (without.totalDeliveryCostUsd.status === "refused") {
      const blockerKeys = without.totalDeliveryCostUsd.refusal.bindingParameters
        .filter(
          (b) =>
            b.binding !== "none" &&
            (b.provenance === "prior" || b.provenance === "policy"),
        )
        .map((b) => b.key);
      // The rate card is the ONLY remaining blocker in this fixture.
      expect(blockerKeys).toEqual(["humanHourlyRateUsd"]);
    }

    const acceptance = {
      key: "humanHourlyRateUsd",
      acceptedBy: "owner (fixture)",
      note: "rate card is a workspace decision, acknowledged as such",
    };
    const withAcceptance = simulate(scenario(items, {}, measuredCostParams()), {
      seed: 314,
      replicates: 60,
      policyAcceptances: [acceptance],
    });
    expect(withAcceptance.totalDeliveryCostUsd.status).toBe("emitted");
    if (withAcceptance.totalDeliveryCostUsd.status === "emitted") {
      expect(withAcceptance.totalDeliveryCostUsd.value.p50).toBeGreaterThan(0);
      // Acceptance is RECORDED in the emitted output, distinct from measurement.
      expect(withAcceptance.totalDeliveryCostUsd.acceptedPolicies).toEqual([acceptance]);
    }
  });

  it("acceptance can NEVER unlock a prior: accepting the review prior still refuses the calendar", () => {
    const out = simulate(scenario(uniformItems(30)), {
      seed: 315,
      replicates: 60,
      policyAcceptances: [
        { key: "reviewServiceHoursPerItem", acceptedBy: "hopeful author" },
        { key: "qReviewPass", acceptedBy: "hopeful author" },
      ],
    });
    // Review-loop quantities are PRIORS (unmeasured uncertainty), not
    // decisions — acceptance is ignored; only E1 measurement unlocks them.
    expect(out.calendarWeeks.status).toBe("refused");
    if (out.calendarWeeks.status === "refused") {
      expect(out.calendarWeeks.refusal.reason).toContain("reviewServiceHoursPerItem");
      expect(out.calendarWeeks.refusal.reason).toContain("never by acceptance");
    }
  });

  it("emission without any policy in play records an empty acceptance list", () => {
    const out = simulate(scenario(uniformItems(20), {}, measuredReviewParams()), {
      seed: 316,
      replicates: 60,
    });
    expect(out.calendarWeeks.status).toBe("emitted");
    if (out.calendarWeeks.status === "emitted") {
      expect(out.calendarWeeks.acceptedPolicies).toEqual([]);
    }
  });
});
