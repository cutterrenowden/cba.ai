/**
 * E4 N-SCALING — seeded power simulation + spend table. FREE: no network,
 * no model calls, deterministic (mulberry32, fixed seed). Run from
 * packages/evals:
 *
 *   pnpm exec tsx scripts/scratch-x/e4-power-sim.ts
 *
 * Reproduces every number quoted in
 * docs/review/2026-08-15-calibration-phase/overnight/E4-n-scaling.md.
 *
 * ===========================================================================
 * QUESTION
 * ===========================================================================
 *
 * The corpus supports tokens LINEAR in request count N only inside N∈[7,18]
 * (within-group elasticity 0.998; consolidated report §3). E4 engineers
 * task-size levels targeting N≈25/50/100/150 and asks which shape the
 * growth follows beyond support:
 *
 *   H-lin  (Model A′ plateau):      T = a·N            elasticity β = 1
 *   H-sat  (compaction economy):    T = a·N^0.85       β = 0.85
 *   H-quad (context accretion,      T = a·N(N−1)/2     β ≈ 2 over the range
 *           the withdrawn round-1 model)
 *   H-mild (budget-repay slope,     generated at β=1.3 to check the design
 *           steps ~linear but steeper)  flags mild superlinearity
 *
 * All shapes are anchored to the corpus median attempt (T = 632k tokens at
 * N = 11, eligible-12 median) so they AGREE inside measured support and
 * diverge only beyond it — the actual epistemic situation.
 *
 * ===========================================================================
 * GENERATIVE MODEL (all parameters from corpus-v2 findings)
 * ===========================================================================
 *
 *   realized ln N = ln N_target + 0.20·z   (within-group logSD on N; §3)
 *   ln T = ln shape(N_realized) + σ_resid·z′
 *   σ_resid ∈ {0.05, 0.08, 0.12}: token noise AT GIVEN N. The corpus says
 *   nearly all token variance flows through N (logSD(tok)/logSD(N) ≈ 1.025,
 *   elasticity 0.998), leaving a small residual driven by the session
 *   budget B (within-group logSD 0.10–0.12 on ~35–45% of per-request
 *   volume → ≈0.04–0.05 on totals). 0.08 is the central scenario; 0.12 is
 *   adversarial headroom for out-of-support behaviour.
 *
 * ===========================================================================
 * ANALYSES SIMULATED
 * ===========================================================================
 *
 * PRIMARY (confirmatory H-map): OLS elasticity β̂ of ln T on realized ln N,
 * read against pre-registered bands that partition (0, ∞):
 *      (0, 0.90) SUBLINEAR | [0.90, 1.15] LINEAR | (1.15, ∞) SUPERLINEAR
 * (boundaries belong to the middle band). Power = P(β̂ lands in the true
 * model's band).
 *
 * SECONDARY: shape selection by least-squares in log space (each candidate
 * fits one intercept; equal parameter counts, so RSS comparison is fair).
 */
import { mulberry32, normal, type Rng } from "../../src/rng";

// --- corpus anchors --------------------------------------------------------
const ANCHOR_N = 11; // eligible-12 median requests per attempt
const ANCHOR_TOKENS = 632_000; // eligible-12 median attempt tokens
const SIGMA_N = 0.2; // within-group logSD of N
const SIGMA_RESID_SCENARIOS = [0.05, 0.08, 0.12];

// Spend anchors (corpus-v2, eligible-12): tokens/request 49.0k–66.8k
// (median 56.4k) at blended 0.741 $/Mtok → $ per implementer request.
const IMPL_COST_PER_REQUEST = { low: 0.0363, central: 0.0418, adversarial: 0.0495 };
// Evaluator/implementation cost ratio: eligible-12 median 1.22 (A5/R6);
// band 1.0–1.5 (evaluator scales with acceptance-criteria count, which
// scales with the behaviour count that drives N).
const EVALUATOR_RATIO = { low: 1.0, central: 1.22, adversarial: 1.5 };
const IMPL_CEILING_USD = 10; // existing per-run implementation ceiling

// --- hypotheses ------------------------------------------------------------
type Shape = { id: string; tokens: (n: number) => number };
const anchored = (raw: (n: number) => number): ((n: number) => number) => {
  const scale = ANCHOR_TOKENS / raw(ANCHOR_N);
  return (n) => scale * raw(n);
};
const SHAPES: Record<string, Shape> = {
  lin: { id: "lin", tokens: anchored((n) => n) },
  sat: { id: "sat", tokens: anchored((n) => Math.pow(n, 0.85)) },
  quad: { id: "quad", tokens: anchored((n) => (n * (n - 1)) / 2) },
  mild: { id: "mild", tokens: anchored((n) => Math.pow(n, 1.3)) },
};
const CANDIDATES = [SHAPES.lin, SHAPES.sat, SHAPES.quad]; // selection set
const TRUE_BAND: Record<string, "sub" | "lin" | "super"> = {
  lin: "lin",
  sat: "sub",
  quad: "super",
  mild: "super",
};

// --- designs ---------------------------------------------------------------
interface Design {
  id: string;
  levels: Array<{ targetN: number; reps: number }>;
}
const DESIGNS: Design[] = [
  { id: "D1 3-lvl x3 (9 runs)", levels: [{ targetN: 25, reps: 3 }, { targetN: 50, reps: 3 }, { targetN: 100, reps: 3 }] },
  { id: "D2 4-lvl x3 (12 runs)", levels: [{ targetN: 25, reps: 3 }, { targetN: 50, reps: 3 }, { targetN: 100, reps: 3 }, { targetN: 150, reps: 3 }] },
  { id: "D3 4-lvl 3/3/3/2 (11)", levels: [{ targetN: 25, reps: 3 }, { targetN: 50, reps: 3 }, { targetN: 100, reps: 3 }, { targetN: 150, reps: 2 }] },
  { id: "D4 stage-1 (8 runs)", levels: [{ targetN: 25, reps: 3 }, { targetN: 50, reps: 3 }, { targetN: 100, reps: 2 }] },
  { id: "D5 4-lvl x2 (8 runs)", levels: [{ targetN: 25, reps: 2 }, { targetN: 50, reps: 2 }, { targetN: 100, reps: 2 }, { targetN: 150, reps: 2 }] },
];

const TRIALS = 4000;
const BASE_SEED = 20260815;

// --- one simulated experiment ---------------------------------------------
function simulateOnce(design: Design, truth: Shape, sigmaResid: number, rng: Rng) {
  const x: number[] = [];
  const y: number[] = [];
  const realizedN: number[] = [];
  for (const level of design.levels) {
    for (let r = 0; r < level.reps; r += 1) {
      const n = Math.max(3, Math.round(Math.exp(Math.log(level.targetN) + SIGMA_N * normal(rng))));
      const tokens = truth.tokens(n) * Math.exp(sigmaResid * normal(rng));
      realizedN.push(n);
      x.push(Math.log(n));
      y.push(Math.log(tokens));
    }
  }
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const mx = mean(x);
  const my = mean(y);
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < x.length; i += 1) {
    sxx += (x[i] - mx) ** 2;
    sxy += (x[i] - mx) * (y[i] - my);
  }
  const beta = sxy / sxx;

  let best = "";
  let bestRss = Infinity;
  for (const candidate of CANDIDATES) {
    const resid = y.map((yi, i) => yi - Math.log(candidate.tokens(realizedN[i])));
    const alpha = mean(resid);
    const rss = resid.reduce((acc, value) => acc + (value - alpha) ** 2, 0);
    if (rss < bestRss) {
      bestRss = rss;
      best = candidate.id;
    }
  }
  const band: "sub" | "lin" | "super" = beta < 0.9 ? "sub" : beta <= 1.15 ? "lin" : "super";
  return { beta, band, selected: best };
}

// --- power tables ----------------------------------------------------------
console.log("E4 N-SCALING POWER SIMULATION (seeded, deterministic)");
console.log(`anchor: T(${ANCHOR_N}) = ${ANCHOR_TOKENS.toLocaleString()} tokens; sigma_N = ${SIGMA_N}; trials/cell = ${TRIALS}`);
console.log(`bands on OLS elasticity beta-hat: (0,0.90) SUB | [0.90,1.15] LIN | (1.15,inf) SUPER\n`);

let cellIndex = 0;
for (const sigmaResid of SIGMA_RESID_SCENARIOS) {
  console.log(`=== sigma_resid = ${sigmaResid} ${sigmaResid === 0.08 ? "(central)" : sigmaResid === 0.05 ? "(optimistic)" : "(adversarial)"} ===`);
  console.log(
    "design                 | P(band ok|lin) P(band ok|sat) P(band ok|quad) P(band ok|mild) | P(sel|lin) P(sel|sat) P(sel|quad) | mean beta-hat (lin/sat/quad/mild)",
  );
  for (const design of DESIGNS) {
    const bandOk: Record<string, number> = {};
    const selOk: Record<string, number> = {};
    const betaMean: Record<string, number> = {};
    for (const truthId of Object.keys(SHAPES)) {
      const truth = SHAPES[truthId];
      const rng = mulberry32(BASE_SEED + 1000 * cellIndex + Object.keys(SHAPES).indexOf(truthId));
      let bandHits = 0;
      let selHits = 0;
      let betaSum = 0;
      for (let t = 0; t < TRIALS; t += 1) {
        const result = simulateOnce(design, truth, sigmaResid, rng);
        if (result.band === TRUE_BAND[truthId]) bandHits += 1;
        if (result.selected === truthId) selHits += 1;
        betaSum += result.beta;
      }
      bandOk[truthId] = bandHits / TRIALS;
      selOk[truthId] = selHits / TRIALS;
      betaMean[truthId] = betaSum / TRIALS;
    }
    cellIndex += 1;
    const pct = (v: number) => `${(100 * v).toFixed(1).padStart(5)}%`;
    console.log(
      `${design.id.padEnd(22)} | ${pct(bandOk.lin)}        ${pct(bandOk.sat)}        ${pct(bandOk.quad)}         ${pct(bandOk.mild)}        | ${pct(selOk.lin)}     ${pct(selOk.sat)}     ${pct(selOk.quad)}      | ${betaMean.lin.toFixed(3)}/${betaMean.sat.toFixed(3)}/${betaMean.quad.toFixed(3)}/${betaMean.mild.toFixed(3)}`,
    );
  }
  console.log("");
}

// --- spend table -----------------------------------------------------------
// E[N_realized]/N_target = exp(0.5·sigma_N²) = 1.0202 (lognormal mean).
const lognormalMean = Math.exp(0.5 * SIGMA_N * SIGMA_N);
console.log("=== SPEND (from the corpus cost model; observed full runs $0.40–1.12 at N∈[7,18]) ===");
console.log(
  `impl $/request low/central/adv = ${IMPL_COST_PER_REQUEST.low}/${IMPL_COST_PER_REQUEST.central}/${IMPL_COST_PER_REQUEST.adversarial}; evaluator ratio ${EVALUATOR_RATIO.low}/${EVALUATOR_RATIO.central}/${EVALUATOR_RATIO.adversarial}; E[N]/target = ${lognormalMean.toFixed(4)}\n`,
);
console.log("design                 | E[req] | impl $ (low/central/adv) | total $ (low/central/adv)");
for (const design of DESIGNS) {
  const expectedRequests =
    design.levels.reduce((acc, level) => acc + level.reps * level.targetN, 0) * lognormalMean;
  const impl = {
    low: expectedRequests * IMPL_COST_PER_REQUEST.low,
    central: expectedRequests * IMPL_COST_PER_REQUEST.central,
    adversarial: expectedRequests * IMPL_COST_PER_REQUEST.adversarial,
  };
  const total = {
    low: impl.low * (1 + EVALUATOR_RATIO.low),
    central: impl.central * (1 + EVALUATOR_RATIO.central),
    adversarial: impl.adversarial * (1 + EVALUATOR_RATIO.adversarial),
  };
  console.log(
    `${design.id.padEnd(22)} | ${expectedRequests.toFixed(0).padStart(6)} | $${impl.low.toFixed(2)} / $${impl.central.toFixed(2)} / $${impl.adversarial.toFixed(2)} | $${total.low.toFixed(2)} / $${total.central.toFixed(2)} / $${total.adversarial.toFixed(2)}`,
  );
}

// Per-run ceiling risk at the top level: P(single-run impl cost > $10).
console.log("\n=== PER-RUN IMPLEMENTATION-CEILING RISK (existing $10 impl ceiling) ===");
const phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
function erf(z: number): number {
  // Abramowitz-Stegun 7.1.26, |error| < 1.5e-7 — ample for a risk table.
  const t = 1 / (1 + 0.3275911 * Math.abs(z));
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const value = 1 - poly * Math.exp(-z * z);
  return z >= 0 ? value : -value;
}
for (const targetN of [100, 150]) {
  for (const [label, dollarsPerRequest] of Object.entries(IMPL_COST_PER_REQUEST)) {
    const ceilingN = IMPL_CEILING_USD / dollarsPerRequest;
    const z = (Math.log(ceilingN / targetN)) / SIGMA_N;
    const pExceed = 1 - phi(z);
    console.log(
      `target N=${targetN}, ${label.padEnd(11)} $/req: P(impl run cost > $${IMPL_CEILING_USD}) = ${(100 * pExceed).toFixed(2)}% (ceiling at realized N ≈ ${ceilingN.toFixed(0)})`,
    );
  }
}
console.log(
  "\nA ceiling-hit CENSORS the upper tail of exactly the level that tests superlinearity,\nbiasing beta-hat DOWNWARD (toward linear/sublinear). The preregistration must either\nraise the per-run impl ceiling for the N=150 level or treat ceiling-hits as recorded\ncensoring events excluded from the shape fit (and say which, before any spend).",
);
