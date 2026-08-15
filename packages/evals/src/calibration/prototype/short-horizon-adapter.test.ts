/**
 * Adapter tests: short-horizon forecast -> B's ItemDistribution -> B's
 * simulator. Deterministic (fixed seeds; the adapter itself is pure).
 * B's files are consumed, never modified.
 */
import { describe, expect, it } from "vitest";

import { loadCorpusV2 } from "./corpus";
import { SONNET5_CLAUDE_CODE_REGIME, forecast } from "./short-horizon";
import { fromShortHorizonForecast } from "./short-horizon-adapter";
import {
  defaultParams,
  simulate,
  type SimScenario,
  type SimScenarioParams,
  type SimWorkItem,
} from "./long-horizon-sim";
import { simParam, type SimParam } from "./provenance";

const corpus = loadCorpusV2();
const regime = SONNET5_CLAUDE_CODE_REGIME;
const Z90 = 1.2816; // one-sided P90, for comparing against the sim's p90

// --- scenario builders (mirroring B's test conventions) ---------------------

function items(
  n: number,
  over: Partial<Omit<SimWorkItem, "id">> = {},
): SimWorkItem[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `it-${i + 1}`,
    cls: { aiSuitable: true, humanOwned: false, reviewRequired: true, integration: false },
    dependencies: [],
    sizeClass: "in_support" as const,
    taskGroup: "g1",
    repoId: "r1",
    ...over,
  }));
}

function scenario(
  its: SimWorkItem[],
  over: Partial<Omit<SimScenario, "items" | "params">> = {},
  params: SimScenarioParams = defaultParams(),
): SimScenario {
  return {
    items: its,
    agents: 3,
    maxConcurrentAgents: 4,
    reviewers: { capacityHoursPerWeek: 20, pickupLatencyWeeks: 0.01 },
    humanCapacityHoursPerWeek: 40,
    deadlineWeeks: 13,
    params,
    ...over,
  };
}

function withCentral(param: SimParam, central: number, extra: Partial<SimParam> = {}): SimParam {
  return simParam({
    ...param,
    low: Math.min(param.low, central),
    central,
    high: Math.max(param.high, central),
    ...extra,
  });
}

/** B's E1-exists fixture: review-loop quantities measured, so calendar can emit. */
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

/** Regime dial pinned to zero width/shift: isolates the injected idio channel. */
function regimeOffParams(base: SimScenarioParams = defaultParams()): SimScenarioParams {
  return {
    ...base,
    regimeSigma: simParam({
      ...base.regimeSigma,
      low: 0,
      central: 0,
      high: 0,
      source: "test: regime channel pinned off to isolate the injected item distribution",
    }),
  };
}

// --- fixtures ---------------------------------------------------------------

const groupForecast = forecast(
  { taskId: "cba-changesurface-match-feature", humanEquivalentEffortHours: 2 },
  regime,
  corpus,
);
const groupItemShape = { repoId: "cba-ai-layer1", taskGroup: "cba-changesurface-match-feature" };
const groupDist = fromShortHorizonForecast(groupForecast, groupItemShape);

const priorForecast = forecast(
  { taskType: "unmeasured_kind", humanEquivalentEffortHours: 3 },
  regime,
  corpus,
);
const priorDist = fromShortHorizonForecast(priorForecast, { repoId: "r1", taskGroup: "g1" });

// ---------------------------------------------------------------------------

describe("contract invariants (sigmaIdio, sharedFactorKeys, provenance)", () => {
  it("group mode: placement resolved in center — idio-only width, regime-only subscription", () => {
    expect(groupForecast.basis.mode).toBe("group");
    expect(groupDist.sharedFactorKeys).toEqual(["regime"]);
    expect(groupDist.tokensLn.sigmaIdio).toBe(groupForecast.sigmaComponents.tokens.idioLn);
    expect(groupForecast.sigmaComponents.tokens.placementLn).toBe(0);
    // In group mode the whole predictive width IS idiosyncratic-scale.
    expect(groupDist.tokensLn.sigmaIdio).toBeCloseTo(groupForecast.tokens.sigmaLn, 10);
    expect(Math.exp(groupDist.tokensLn.mu)).toBeCloseTo(groupForecast.tokens.p50, 6);
  });

  it("prior mode: placement width goes to shared factors, never into sigmaIdio", () => {
    expect(priorForecast.basis.mode).toBe("prior");
    expect(priorDist.sharedFactorKeys).toContain("regime");
    expect(priorDist.sharedFactorKeys).toContain("repo:r1");
    expect(priorDist.sharedFactorKeys).toContain("group:g1");
    const c = priorForecast.sigmaComponents.tokens;
    expect(c.placementCarrier).toBe("shared-factor");
    expect(priorDist.tokensLn.sigmaIdio).toBe(c.idioLn);
    expect(priorDist.tokensLn.sigmaIdio).toBeLessThan(priorForecast.tokens.sigmaLn);
    // Decomposition is exact: sigmaLn² = idio² + placement².
    expect(Math.hypot(c.idioLn, c.placementLn)).toBeCloseTo(priorForecast.tokens.sigmaLn, 10);
  });

  it("provenance maps conservatively and is never upgraded", () => {
    const link = (d: typeof groupDist, key: string) => d.links.find((l) => l.key === key)!;
    // Group mode: tokens-side measured, hours DERIVED at best.
    expect(link(groupDist, "tokensPerAttempt").provenance).toBe("measured");
    expect(link(groupDist, "activeHoursPerAttempt").provenance).toBe("derived");
    expect(link(groupDist, "pricingSnapshot").provenance).toBe("derived");
    // Prior mode: everything the fallback touches is prior.
    expect(link(priorDist, "nReq").provenance).toBe("prior");
    expect(link(priorDist, "tokensPerAttempt").provenance).toBe("prior");
    expect(link(priorDist, "activeHoursPerAttempt").provenance).toBe("prior");
    // Failure branch: rule-of-three bound is a PRIOR point, not a measurement.
    expect(groupDist.failure.provenance).toBe("prior");
    expect(groupDist.failure.pFail).toBeCloseTo(3 / 12, 10);
    expect(groupDist.failure.source).toContain("NOT a measured rate");
  });
});

describe("(1) round-trip: adapted forecast through B's simulator", () => {
  it("single-item program reproduces the short-horizon p50/p90 with the regime channel off", () => {
    const its = items(1, {
      cls: { aiSuitable: true, humanOwned: false, reviewRequired: false, integration: false },
      ...groupItemShape,
    });
    const sum = simulate(
      scenario(its, { itemDistributions: { "it-1": groupDist } }, regimeOffParams()),
      { seed: 4242, replicates: 800 },
    );
    // p50: MC-tolerance agreement with the analytic short-horizon median.
    expect(Math.abs(Math.log(sum.tokens.p50 / groupForecast.tokens.p50))).toBeLessThan(0.05);
    expect(
      Math.abs(Math.log(sum.activeAgentHours.p50 / groupForecast.activeHours.p50)),
    ).toBeLessThan(0.05);
    // p90: the sim's P90 vs the analytic P90 under the same idio sigma.
    const analyticP90 = groupForecast.tokens.p50 * Math.exp(Z90 * groupDist.tokensLn.sigmaIdio);
    expect(Math.abs(Math.log(sum.tokens.p90 / analyticP90))).toBeLessThan(0.08);
    // Failure branch keeps consumption (tokens unaffected) but costs scope.
    expect(sum.failureRateMean).toBeGreaterThan(0.15);
    expect(sum.failureRateMean).toBeLessThan(0.35);
  });

  it("DOCUMENTED DIVERGENCE: with the regime dial at its policy default the program band is wider than the standalone forecast band", () => {
    const its = items(1, {
      cls: { aiSuitable: true, humanOwned: false, reviewRequired: false, integration: false },
      ...groupItemShape,
    });
    const sum = simulate(
      scenario(its, { itemDistributions: { "it-1": groupDist } }, defaultParams()),
      { seed: 4242, replicates: 800 },
    );
    const simRatio = Math.log(sum.tokens.p90 / sum.tokens.p50);
    const standaloneRatio = Z90 * groupForecast.tokens.sigmaLn;
    // Program-level regime width (G3c policy dial, ln 1.5 central) sits ON TOP
    // of the item's idio width: the aggregate band MUST be wider. This is the
    // intended divergence — the standalone forecast is regime-conditional.
    expect(simRatio).toBeGreaterThan(standaloneRatio * 1.2);
    expect(sum.varianceDecomposition.sharedShareOfVariance).toBeGreaterThan(0.5);
  });
});

describe("(2) effort-prior fallback gates calendar (B's structural pattern)", () => {
  it("control: E1 fixture with a GROUP-mode injected item still emits calendar (derived hours pass)", () => {
    const its = items(20, groupItemShape);
    const control = simulate(scenario(its, {}, measuredReviewParams()), {
      seed: 88,
      replicates: 60,
    });
    expect(control.calendarWeeks.status).toBe("emitted");
    const injectedGroup = simulate(
      scenario(
        its,
        { itemDistributions: Object.fromEntries(its.map((i) => [i.id, groupDist])) },
        measuredReviewParams(),
      ),
      { seed: 88, replicates: 60 },
    );
    expect(injectedGroup.calendarWeeks.status).toBe("emitted");
  });

  it("prior-mode item refuses the same calendar, blockers named structurally", () => {
    const its = items(20);
    const gated = simulate(
      scenario(
        its,
        { itemDistributions: Object.fromEntries(its.map((i) => [i.id, priorDist])) },
        measuredReviewParams(),
      ),
      { seed: 88, replicates: 60 },
    );
    expect(gated.calendarWeeks.status).toBe("refused");
    if (gated.calendarWeeks.status === "refused") {
      for (const key of ["item:activeHoursPerAttempt", "item:nReq"]) {
        const blocker = gated.calendarWeeks.refusal.bindingParameters.find((b) => b.key === key)!;
        expect(blocker.provenance).toBe("prior");
        expect(blocker.binding).toBe("structural");
        expect(blocker.note).toContain("provenance gates directly");
      }
    }
  });
});

describe("(3) determinism", () => {
  it("the adapter is pure and deterministic", () => {
    const again = fromShortHorizonForecast(
      forecast({ taskId: "cba-changesurface-match-feature", humanEquivalentEffortHours: 2 }, regime, corpus),
      groupItemShape,
    );
    expect(again).toEqual(groupDist);
  });

  it("same seed through the simulator is byte-identical with injection; a different seed differs", () => {
    const its = items(6, groupItemShape);
    const over = { itemDistributions: Object.fromEntries(its.map((i) => [i.id, groupDist])) };
    const a = simulate(scenario(its, over), { seed: 321, replicates: 60 });
    const b = simulate(scenario(its, over), { seed: 321, replicates: 60 });
    const c = simulate(scenario(its, over), { seed: 322, replicates: 60 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(c));
  });
});
