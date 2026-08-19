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
  MEASURED_ANCHORS,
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
  it("group mode: pure within width in sigmaIdio; 1/k estimation error routes to the group factor", () => {
    expect(groupForecast.basis.mode).toBe("group");
    // E code-review fix: the estimation error of the group median is shared
    // across items using that median — it rides the group: key, not sigmaIdio.
    expect(groupDist.sharedFactorKeys).toEqual([
      "regime",
      "group:cba-changesurface-match-feature",
    ]);
    const c = groupForecast.sigmaComponents.tokens;
    expect(groupDist.tokensLn.sigmaIdio).toBe(c.idioLn);
    expect(c.placementLn).toBe(0);
    expect(c.estimationLn).toBeCloseTo(c.idioLn * Math.sqrt(1 / 3), 10); // k=3 reps
    // Invariant: predictive sigma decomposes exactly.
    expect(Math.hypot(c.idioLn, c.estimationLn, c.placementLn)).toBeCloseTo(
      groupForecast.tokens.sigmaLn,
      10,
    );
    // sigmaIdio is strictly the diversifying part — smaller than the band width.
    expect(groupDist.tokensLn.sigmaIdio).toBeLessThan(groupForecast.tokens.sigmaLn);
    expect(Math.exp(groupDist.tokensLn.mu)).toBeCloseTo(groupForecast.tokens.p50, 6);
    // The true estimation width is documented on an informational link.
    const info = groupDist.links.find((l) => l.key === "groupEstimationWidth")!;
    expect(info.affects).toEqual([]);
    expect(info.source).toContain("conservative stand-in");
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
  it("single-item program reproduces the short-horizon p50 and composes idio + group-estimation channels (regime off)", () => {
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
    // Channel composition: idio-only run reproduces sigmaIdio; the full run
    // adds the group factor (the estimation channel's conservative carrier,
    // at the simulator's canonical width).
    expect(
      Math.abs(sum.varianceDecomposition.sdLnTokensIdioOnly - groupDist.tokensLn.sigmaIdio),
    ).toBeLessThan(0.05);
    const expectedFull = Math.hypot(groupDist.tokensLn.sigmaIdio, MEASURED_ANCHORS.groupSigma);
    expect(Math.abs(sum.varianceDecomposition.sdLnTokensFull - expectedFull)).toBeLessThan(0.07);
    // Failure branch keeps consumption (tokens unaffected) but costs scope.
    expect(sum.failureRateMean).toBeGreaterThan(0.15);
    expect(sum.failureRateMean).toBeLessThan(0.35);
  });

  it("E-FIX: the estimation component does NOT shrink across a multi-item single-group program", () => {
    // 16 items all forecast from ONE group's parameters, regime off: the
    // idiosyncratic channel must sqrt-n-diversify; the group-estimation
    // channel (shared factor) must NOT.
    const mk = (n: number) =>
      simulate(
        scenario(
          items(n, {
            cls: { aiSuitable: true, humanOwned: false, reviewRequired: false, integration: false },
            ...groupItemShape,
          }),
          {
            itemDistributions: Object.fromEntries(
              Array.from({ length: n }, (_, i) => [`it-${i + 1}`, groupDist]),
            ),
          },
          regimeOffParams(),
        ),
        { seed: 20260815, replicates: 400 },
      );
    const one = mk(1);
    const sixteen = mk(16);
    const sharedOf = (s: ReturnType<typeof mk>) =>
      Math.sqrt(
        Math.max(
          0,
          s.varianceDecomposition.sdLnTokensFull ** 2 -
            s.varianceDecomposition.sdLnTokensIdioOnly ** 2,
        ),
      );
    // Idio channel diversifies (~1/4 at n=16).
    expect(sixteen.varianceDecomposition.sdLnTokensIdioOnly).toBeLessThan(
      0.5 * one.varianceDecomposition.sdLnTokensIdioOnly,
    );
    // Shared (estimation-carrier) channel does not shrink with n.
    expect(sharedOf(sixteen)).toBeGreaterThan(0.8 * sharedOf(one));
    expect(sharedOf(sixteen)).toBeGreaterThan(0.8 * MEASURED_ANCHORS.groupSigma);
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
