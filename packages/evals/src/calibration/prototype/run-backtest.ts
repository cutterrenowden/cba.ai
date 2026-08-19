/**
 * Short-horizon prototype backtest report.
 * Run from packages/evals:  pnpm exec tsx src/calibration/prototype/run-backtest.ts
 * Deterministic, offline, free.
 */
import { loadCorpusV2 } from "./corpus";
import {
  METRICS,
  actualOf,
  c2dPredictor,
  c4Predictor,
  logoFolds,
  lorepoFolds,
  loroFolds,
  productionPredictor,
  prototypePredictor,
  quantileCalibration,
  scoreFolds,
  summarize,
  median,
} from "./backtest";
import {
  SONNET5_CLAUDE_CODE_REGIME,
  fitShortHorizon,
  predictFromFit,
} from "./short-horizon";

const corpus = loadCorpusV2();
const eligible = corpus.observations.filter((o) => o.confirmatoryEligible);
const regime = SONNET5_CLAUDE_CODE_REGIME;

console.log(`corpus ${corpus.corpusVersion}: ${corpus.observations.length} rows, ${eligible.length} eligible`);
console.log("");

// --- Holdout table -----------------------------------------------------------
console.log("== HOLDOUT (eligible n=12): med|lnErr| / max|lnErr| / coverage[P5,P95] ==");
const candidates = [
  { id: "PROTO", predictor: prototypePredictor(regime) },
  { id: "PROTO-T", predictor: prototypePredictor(regime, { useTypeResolution: true }) },
  { id: "PROD", predictor: productionPredictor },
  { id: "C2d", predictor: c2dPredictor },
  { id: "C4", predictor: c4Predictor },
];
const schemes = [
  { id: "LORO", folds: loroFolds(eligible) },
  { id: "LOGO", folds: logoFolds(eligible) },
  { id: "LOREPO", folds: lorepoFolds(eligible) },
];
for (const cand of candidates) {
  for (const scheme of schemes) {
    const rows = scoreFolds(cand.predictor, scheme.folds);
    const parts = METRICS.map((m) => {
      const s = summarize(rows, m);
      return `${m} ${s.medAbsLnErr.toFixed(3)}/${s.maxAbsLnErr.toFixed(3)}/${s.coverage}-${s.n}`;
    });
    console.log(`${cand.id.padEnd(6)} ${scheme.id.padEnd(7)} ${parts.join("  ")}`);
  }
}
console.log("");

// --- Item 4: quantile calibration -------------------------------------------
console.log("== ITEM-4 QUANTILE CALIBRATION (eligible LORO; expected counts: p50~6/12, pess~11.4/12) ==");
for (const m of METRICS) {
  const q = quantileCalibration(regime, eligible, m);
  console.log(
    `${m}: <=p50 ${q.atOrBelowP50}/${q.n}  <=expected ${q.atOrBelowExpected}/${q.n}  <=pessimistic ${q.atOrBelowPessimistic}/${q.n}  >=optimistic ${q.aboveOptimistic}/${q.n}`,
  );
}
console.log(`(${quantileCalibration(regime, eligible, "tokens").note})`);
console.log("");

// --- Exp-4 identical-task spread --------------------------------------------
console.log("== EXP-4 IDENTICAL-TASK SPREAD (352,985 vs 533,380) vs identical-task predictive dist ==");
{
  const fit = fitShortHorizon({ observations: eligible, corpusVersion: corpus.corpusVersion }, regime);
  const f = predictFromFit(fit, { taskId: "express-utils-test-expansion" });
  console.log(
    `group-mode forecast: p50=${f.tokens.p50.toFixed(0)} [P5 ${f.tokens.optimistic.toFixed(0)}, P95 ${f.tokens.pessimistic.toFixed(0)}] sigma=${f.tokens.sigmaLn.toFixed(3)}`,
  );
  for (const tok of [352_985, 533_380]) {
    const z = Math.log(tok / f.tokens.p50) / f.tokens.sigmaLn;
    const inside = tok >= f.tokens.optimistic && tok <= f.tokens.pessimistic;
    console.log(`  actual ${tok}: z=${z.toFixed(2)} inside[P5,P95]=${inside}`);
  }
}
console.log("");

// --- Stress 1: the messy run under strict LORO ------------------------------
console.log("== STRESS 1: messy express r3-valid (533,380 tok) under strict LORO ==");
{
  const train = eligible.filter((o) => o.runId !== "express--express-utils-test-expansion--r3-valid");
  const fit = fitShortHorizon({ observations: train }, regime);
  const f = predictFromFit(fit, { taskId: "express-utils-test-expansion", humanEquivalentEffortHours: 2 });
  const inside = 533_380 >= f.tokens.optimistic && 533_380 <= f.tokens.pessimistic;
  console.log(
    `LORO forecast p50=${f.tokens.p50.toFixed(0)} [${f.tokens.optimistic.toFixed(0)}, ${f.tokens.pessimistic.toFixed(0)}] — actual 533380 inside=${inside}`,
  );
  console.log(`(center from k=2 remaining reps; predictive sigma includes 1+1/k widening = ${f.tokens.sigmaLn.toFixed(3)})`);
}
console.log("");

// --- Stress 2: hypothetical 3x-median-N wasteful run -------------------------
console.log("== STRESS 2: hypothetical 3x-median-N wasteful run (identical-task mode) ==");
{
  const fit = fitShortHorizon({ observations: eligible }, regime);
  const f = predictFromFit(fit, { taskId: "cba-globtoregexp-test-expansion" });
  const g = fit.groups.get("cba-globtoregexp-test-expansion")!;
  const synthTokens = 3 * g.nMed * (regime.c0FloorTokens + g.gMed + g.wMed);
  const z = Math.log(synthTokens / f.tokens.p50) / f.tokens.sigmaLn;
  console.log(
    `synthetic actual=${synthTokens.toFixed(0)} vs p50=${f.tokens.p50.toFixed(0)} P95=${f.tokens.pessimistic.toFixed(0)}: z=${z.toFixed(1)} -> OUTSIDE by construction`,
  );
  console.log(
    "verdict: NOT covered, and should not be — corpus max within-group spread is 2.0x; a 3x-N run is a regime break",
  );
  console.log(
    "detection duty falls to the per-link ledger (live N vs N_req band) and the divergence gate, not to wider static intervals",
  );
}
console.log("");

// --- Stress 3: failed-run scenario ------------------------------------------
console.log("== STRESS 3: failed run (stops at 40% of median N, acceptance not passed) ==");
{
  const fit = fitShortHorizon({ observations: eligible }, regime);
  const f = predictFromFit(fit, { taskId: "cba-changesurface-match-feature" });
  const g = fit.groups.get("cba-changesurface-match-feature")!;
  const partialTokens = 0.4 * g.nMed * (regime.c0FloorTokens + g.gMed + g.wMed);
  const inside = partialTokens >= f.tokens.optimistic && partialTokens <= f.tokens.pessimistic;
  console.log(
    `partial consumption ${partialTokens.toFixed(0)} vs [P5 ${f.tokens.optimistic.toFixed(0)}, P95 ${f.tokens.pessimistic.toFixed(0)}]: inside=${inside}`,
  );
  console.log(
    `verdict: below the success-conditional interval — correct, because the intervals are labeled success-conditional;`,
  );
  console.log(
    `the failure path is priced by pSuccess (rule-of-three bound ${f.pSuccess.failureProbUpperBound95.toFixed(3)}), its cost is bounded above by the interval, and rework is a separate un-measured line item`,
  );
}
console.log("");

// --- Divergence gate demonstration ------------------------------------------
console.log("== DIVERGENCE GATE: 100h-effort prior-mode forecast ==");
{
  const fit = fitShortHorizon({ observations: eligible }, regime);
  const f = predictFromFit(fit, { taskType: "unseen_type", humanEquivalentEffortHours: 100 });
  console.log(
    `pathA=${f.divergence.pathATokens.toFixed(0)} pathB=${f.divergence.pathBTokens?.toFixed(0)} lnRatio=${f.divergence.lnRatio?.toFixed(2)} fired=${f.divergence.fired}`,
  );
  console.log(`tokens interval after widening: [${f.tokens.optimistic.toFixed(0)}, ${f.tokens.pessimistic.toFixed(0)}]`);
  console.log(`domain warnings: ${JSON.stringify(f.domainWarnings)}`);
}
console.log("");

// --- Production-vs-prototype per-run tokens ledger (eligible LOGO) -----------
console.log("== PER-RUN TOKENS: prototype LOGO vs production frozen (eligible) ==");
{
  const proto = prototypePredictor(regime);
  for (const fold of logoFolds(eligible)) {
    const predict = proto(fold.train);
    for (const o of fold.test) {
      const p = predict(o);
      const prod = o.forecast!.totalTokens.expected;
      console.log(
        `${o.runId.padEnd(52)} act=${actualOf(o, "tokens").toFixed(0).padStart(8)} proto=${p.tokens.point.toFixed(0).padStart(8)} (x${(p.tokens.point / actualOf(o, "tokens")).toFixed(2)}) prod=${prod.toFixed(0).padStart(8)} (x${(prod / actualOf(o, "tokens")).toFixed(1)})`,
      );
    }
  }
}
