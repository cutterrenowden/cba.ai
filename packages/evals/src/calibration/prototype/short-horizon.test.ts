/**
 * Short-horizon prototype tests. Deterministic: analytic math throughout;
 * the only randomness is the seeded mulberry32 Monte-Carlo cross-check.
 * No Date.now, no unseeded Math.random.
 */
import { describe, expect, it } from "vitest";

import { loadCorpusV2 } from "./corpus";
import {
  LIST_PRICING_2026_08,
  SONNET5_CLAUDE_CODE_REGIME,
  fitShortHorizon,
  forecast,
  predictFromFit,
  sampleTokenDraws,
} from "./short-horizon";
import {
  c2dPredictor,
  loroFolds,
  logoFolds,
  median,
  productionPredictor,
  prototypePredictor,
  quantileCalibration,
  scoreFolds,
  summarize,
} from "./backtest";

const corpus = loadCorpusV2();
const eligible = corpus.observations.filter((o) => o.confirmatoryEligible);
const regime = SONNET5_CLAUDE_CODE_REGIME;

describe("corpus preconditions", () => {
  it("uses corpus-v2 with finalized output tokens", () => {
    expect(corpus.corpusVersion).toBe("v2");
    expect(corpus.observations).toHaveLength(14);
    expect(eligible).toHaveLength(12);
    // The v2 fix: outputTokens is the rollup, not the streamed snapshot sum.
    for (const o of corpus.observations) {
      const identity =
        o.uncachedInputTokens + o.cacheCreationTokens + o.cacheReadTokens + o.outputTokens;
      expect(identity).toBe(o.implementationTotalTokens);
      expect(o.outputTokens).toBeGreaterThan(400); // snapshot sums were 23-122
    }
  });
});

describe("forecast API", () => {
  it("is deterministic and eligible-only by default", () => {
    const a = forecast({ taskId: "cba-changesurface-match-feature" }, regime, corpus);
    const b = forecast({ taskId: "cba-changesurface-match-feature" }, regime, corpus);
    expect(a).toEqual(b);
    expect(a.basis.trainRuns).toBe(12);
    expect(a.basis.mode).toBe("group");
    expect(a.pricingId).toBe(LIST_PRICING_2026_08.id);
  });

  it("orders quantiles optimistic < p50 <= expected < pessimistic on every metric", () => {
    const f = forecast(
      { taskType: "unseen", humanEquivalentEffortHours: 3 },
      regime,
      corpus,
    );
    for (const q of [f.tokens, f.costUsd, f.activeHours]) {
      expect(q.optimistic).toBeLessThan(q.p50);
      expect(q.p50).toBeLessThanOrEqual(q.expected);
      expect(q.expected).toBeLessThan(q.pessimistic);
      expect(q.sigmaLn).toBeGreaterThan(0);
    }
  });

  it("emits the per-link ledger with the regime floor and both hour variants", () => {
    const f = forecast({ taskId: "cba-globtoregexp-test-expansion" }, regime, corpus);
    const links = new Map(f.ledger.map((r) => [r.link, r]));
    expect(links.get("context_floor_C0")?.value).toBe(39_600);
    expect(links.has("N_req")).toBe(true);
    expect(links.has("budget_increment_G")).toBe(true);
    expect(links.get("input_rate")?.source).toBe(LIST_PRICING_2026_08.id);
    expect(f.hoursVariants.labeledConstant.p50).toBeGreaterThan(0);
    expect(f.hoursVariants.latencyLaw.p50).toBeGreaterThan(0);
    // Hours variants agree within the corpus's own spread (same order of magnitude).
    const ratio = f.hoursVariants.latencyLaw.p50 / f.hoursVariants.labeledConstant.p50;
    expect(ratio).toBeGreaterThan(0.3);
    expect(ratio).toBeLessThan(3);
  });

  it("flags out-of-domain effort and unmatched work", () => {
    const f = forecast(
      { taskType: "unseen_type", humanEquivalentEffortHours: 100 },
      regime,
      corpus,
    );
    expect(f.basis.mode).toBe("prior");
    expect(f.domainWarnings.join(" ")).toContain("outside measured band");
    expect(f.domainWarnings.join(" ")).toContain("prior");
  });
});

describe("uncertainty prototype (backlog item 4)", () => {
  it("keeps the Exp-4 identical-task spread inside the identical-task predictive distribution", () => {
    // 352,985 vs 533,380: the ~51% frozen-task variation from Experiment 4.
    const f = forecast({ taskId: "express-utils-test-expansion" }, regime, corpus);
    for (const tok of [352_985, 533_380]) {
      expect(tok).toBeGreaterThanOrEqual(f.tokens.optimistic);
      expect(tok).toBeLessThanOrEqual(f.tokens.pessimistic);
    }
  });

  it("keeps the messy r3-valid run inside its interval under strict LORO", () => {
    const train = eligible.filter(
      (o) => o.runId !== "express--express-utils-test-expansion--r3-valid",
    );
    const fit = fitShortHorizon({ observations: train }, regime);
    const f = predictFromFit(fit, { taskId: "express-utils-test-expansion" });
    expect(533_380).toBeGreaterThanOrEqual(f.tokens.optimistic);
    expect(533_380).toBeLessThanOrEqual(f.tokens.pessimistic);
  });

  it("LORO pessimistic covers tokens on 12/12 eligible rows; p50 splits near half", () => {
    const q = quantileCalibration(regime, eligible, "tokens");
    expect(q.atOrBelowPessimistic).toBe(12);
    expect(q.aboveOptimistic).toBe(12);
    // p50 calibration: expect roughly half below; allow the binomial slack of n=12.
    expect(q.atOrBelowP50).toBeGreaterThanOrEqual(3);
    expect(q.atOrBelowP50).toBeLessThanOrEqual(9);
  });

  it("puts a 3x-median-N wasteful run OUTSIDE the interval (regime break, not noise)", () => {
    const fit = fitShortHorizon({ observations: eligible }, regime);
    const f = predictFromFit(fit, { taskId: "cba-globtoregexp-test-expansion" });
    const g = fit.groups.get("cba-globtoregexp-test-expansion")!;
    const synth = 3 * g.nMed * (regime.c0FloorTokens + g.gMed + g.wMed);
    expect(synth).toBeGreaterThan(f.tokens.pessimistic);
    const z = Math.log(synth / f.tokens.p50) / f.tokens.sigmaLn;
    expect(z).toBeGreaterThan(3); // far outside: detection duty is the ledger's, not the band's
  });

  it("treats failure as a separate channel: partial run below the success-conditional interval, rule-of-three bound emitted", () => {
    const fit = fitShortHorizon({ observations: eligible }, regime);
    const f = predictFromFit(fit, { taskId: "cba-changesurface-match-feature" });
    const g = fit.groups.get("cba-changesurface-match-feature")!;
    const partial = 0.4 * g.nMed * (regime.c0FloorTokens + g.gMed + g.wMed);
    expect(partial).toBeLessThan(f.tokens.optimistic);
    expect(f.pSuccess.observedFailures).toBe(0);
    expect(f.pSuccess.failureProbUpperBound95).toBeCloseTo(3 / 12, 10);
    expect(f.pSuccess.successConditionalIntervals).toBe(true);
  });

  it("matches analytic quantiles with the seeded Monte-Carlo cross-check", () => {
    const fit = fitShortHorizon({ observations: eligible }, regime);
    const f = predictFromFit(fit, { taskId: "cba-changesurface-match-feature" });
    const draws = sampleTokenDraws(fit, { taskId: "cba-changesurface-match-feature" }, 42, 40_000);
    const again = sampleTokenDraws(fit, { taskId: "cba-changesurface-match-feature" }, 42, 40_000);
    expect(draws.slice(0, 5)).toEqual(again.slice(0, 5)); // seed determinism
    const sorted = [...draws].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(0.95 * sorted.length)];
    const p50 = sorted[Math.floor(0.5 * sorted.length)];
    expect(Math.abs(Math.log(p95 / f.tokens.pessimistic))).toBeLessThan(0.03);
    expect(Math.abs(Math.log(p50 / f.tokens.p50))).toBeLessThan(0.03);
  });
});

describe("backtest vs comparators (backlog item 3)", () => {
  it("LORO: prototype beats production by >10x on tokens and covers 12/12", () => {
    const proto = summarize(scoreFolds(prototypePredictor(regime), loroFolds(eligible)), "tokens");
    const prod = summarize(scoreFolds(productionPredictor, loroFolds(eligible)), "tokens");
    expect(proto.medAbsLnErr).toBeLessThan(0.15);
    expect(proto.coverage).toBe(12);
    expect(prod.medAbsLnErr).toBeGreaterThan(1.5);
    expect(prod.coverage).toBe(0);
  });

  it("LOGO (new-task mode): prototype ties C2d on tokens and stays under 0.25 med|lnErr|", () => {
    const proto = summarize(scoreFolds(prototypePredictor(regime), logoFolds(eligible)), "tokens");
    const c2d = summarize(scoreFolds(c2dPredictor, logoFolds(eligible)), "tokens");
    expect(proto.medAbsLnErr).toBeLessThan(0.25);
    expect(Math.abs(proto.medAbsLnErr - c2d.medAbsLnErr)).toBeLessThan(0.05); // the round-3 tie, reproduced
  });

  it("type-keyed fallback degrades LOGO transfer (the documented rejection)", () => {
    const prior = summarize(scoreFolds(prototypePredictor(regime), logoFolds(eligible)), "tokens");
    const typed = summarize(
      scoreFolds(prototypePredictor(regime, { useTypeResolution: true }), logoFolds(eligible)),
      "tokens",
    );
    expect(typed.medAbsLnErr).toBeGreaterThan(prior.medAbsLnErr + 0.1);
  });

  it("derived cost lands within 25% of the group-median actual on a measured group", () => {
    const f = forecast({ taskId: "cba-changesurface-match-feature" }, regime, corpus);
    const actual = median(
      eligible
        .filter((o) => o.taskId === "cba-changesurface-match-feature")
        .map((o) => o.implementationCostUsd),
    );
    expect(Math.abs(Math.log(f.costUsd.p50 / actual))).toBeLessThan(Math.log(1.25));
  });

  it("divergence gate fires on absurd effort and only widens (never narrows) the interval", () => {
    const base = forecast({ taskType: "unseen" }, regime, corpus); // no effort -> no gate
    const gated = forecast(
      { taskType: "unseen", humanEquivalentEffortHours: 100 },
      regime,
      corpus,
    );
    expect(base.divergence.fired).toBe(false);
    expect(gated.divergence.fired).toBe(true);
    expect(gated.tokens.p50).toBeCloseTo(base.tokens.p50, 6); // point stays on Path A
    expect(gated.tokens.pessimistic).toBeGreaterThan(base.tokens.pessimistic);
    expect(gated.tokens.optimistic).toBeLessThanOrEqual(base.tokens.optimistic);
  });
});
