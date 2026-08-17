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
  levels: Array<{
    targetN: number;
    reps: number;
    /** Per-level task-effect structure override (tiered designs mix them). */
    structure?: "shared" | "variant";
    /** Per-level task-effect size override (corpus baseline cells use 0.39). */
    sigmaTask?: number;
  }>;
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
// taskEffect: a level is ONE authored task (or, in the "variant" design, one
// frozen behaviour subset per rep). "shared": one lognormal task offset per
// LEVEL, common to its reps — reps cannot average it away. "variant": an
// independent offset per RUN (distinct frozen subsets per rep) — reps help.
// "none": the original idealization (kept for reference).
type TaskEffect = { structure: "none" | "shared" | "variant"; sigmaTask: number };

function simulateOnce(
  design: Design,
  truth: Shape,
  sigmaResid: number,
  rng: Rng,
  taskEffect: TaskEffect = { structure: "none", sigmaTask: 0 },
) {
  const x: number[] = [];
  const y: number[] = [];
  const realizedN: number[] = [];
  for (const level of design.levels) {
    const structure = level.structure ?? taskEffect.structure;
    const sigmaTask = level.sigmaTask ?? taskEffect.sigmaTask;
    const levelOffset = structure === "shared" ? sigmaTask * normal(rng) : 0;
    for (let r = 0; r < level.reps; r += 1) {
      const runOffset = structure === "variant" ? sigmaTask * normal(rng) : levelOffset;
      const n = Math.max(3, Math.round(Math.exp(Math.log(level.targetN) + SIGMA_N * normal(rng))));
      const tokens = truth.tokens(n) * Math.exp(sigmaResid * normal(rng) + runOffset);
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

// --- task random effect (E's code review, fix 2a) --------------------------
// Each level is a single authored task; task idiosyncrasy (its own B budget,
// its scope→N quirk) is a random effect the original tables ignored. Under
// the SHARED structure (one frozen task per level, reps re-run it) the
// effect never averages out; under the VARIANT structure (each rep is a
// distinct frozen behaviour subset of the level's size) it enters per-run
// and repetitions do help. sigma_task grounding: within-group B logSD
// 0.10–0.12 → ~0.05 on totals is the FLOOR; corpus between-group sd(ln
// tokens) 0.391 is the ceiling; 0.10/0.20 bracket the plausible range for
// same-type same-repo subsets of one catalogue.
console.log("=== TASK RANDOM EFFECT (4-level design, sigma_resid = 0.08 central) ===");
console.log(
  "structure | sigma_task | reps/level -> P(band ok|lin) / P(band ok|sat) / P(band ok|quad)",
);
const REPS_SWEEP = [2, 3, 4, 5, 6, 8];
for (const structure of ["shared", "variant"] as const) {
  for (const sigmaTask of [0.1, 0.2]) {
    const lines: string[] = [];
    let repsFor80: number | null = null;
    for (const reps of REPS_SWEEP) {
      const design: Design = {
        id: `4-lvl x${reps}`,
        levels: [25, 50, 100, 150].map((targetN) => ({ targetN, reps })),
      };
      const power: Record<string, number> = {};
      for (const truthId of ["lin", "sat", "quad"]) {
        const truth = SHAPES[truthId];
        const rng = mulberry32(
          BASE_SEED + 7_000_000 + 100_000 * (structure === "shared" ? 1 : 2) +
            10_000 * Math.round(100 * sigmaTask) + 100 * reps + ["lin", "sat", "quad"].indexOf(truthId),
        );
        let hits = 0;
        for (let t = 0; t < TRIALS; t += 1) {
          const result = simulateOnce(design, truth, 0.08, rng, { structure, sigmaTask });
          if (result.band === TRUE_BAND[truthId]) hits += 1;
        }
        power[truthId] = hits / TRIALS;
      }
      if (repsFor80 === null && power.sat >= 0.8) repsFor80 = reps;
      lines.push(
        `x${reps}: ${(100 * power.lin).toFixed(0)}/${(100 * power.sat).toFixed(0)}/${(100 * power.quad).toFixed(0)}%`,
      );
    }
    console.log(
      `${structure.padEnd(9)} | ${sigmaTask.toFixed(2)}       | ${lines.join("  ")}  => sat>=80% at reps ${repsFor80 ?? `UNREACHABLE<=${REPS_SWEEP[REPS_SWEEP.length - 1]}`}`,
    );
  }
}
console.log(
  "\nReading: under SHARED task-per-level, sat-vs-lin power is capped by the number of\nLEVELS, not runs — no repetition count restores it. The design therefore uses the\nVARIANT structure (distinct frozen subsets per rep) wherever the catalogue allows\n(fully at L1/L2, partially at L3, not at L4), estimates sigma_task from the variant\nspread at L1/L2, and pre-registers sat-vs-lin as decidable only if the estimate\nsupports >=80% within the granted reps. Quad detection survives every scenario.\n",
);

// --- normal CDF (used by tier threshold tests and the ceiling-risk table) --
function erf(z: number): number {
  // Abramowitz-Stegun 7.1.26, |error| < 1.5e-7 — ample for a risk table.
  const t = 1 / (1 + 0.3275911 * Math.abs(z));
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const value = 1 - poly * Math.exp(-z * z);
  return z >= 0 ? value : -value;
}
function phi(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

// --- SEQUENTIAL TIERS (owner directive: do not run the $72-123 design) -----
// Corpus baseline cells are FREE: the four measured task-group medians stand
// in as four variant cells at N = 8/11/11/13 with the measured between-group
// spread 0.39 (conservative: 4 group cells, not 12 runs, because runs within
// a group share the task effect). Tier levels added on top:
//   T-MIN  baseline + one frozen task at N~50 x2   (both reps SAME task -> shared)
//   T-MOD  T-MIN + one frozen task at N~100 x1     (single task -> shared)
//   T-FULL baseline + 25/50/100/150 x3, distinct variant subsets per rep
const BASELINE_CELLS: Design["levels"] = [8, 11, 11, 13].map((targetN) => ({
  targetN,
  reps: 1,
  structure: "variant" as const,
  sigmaTask: 0.39,
}));
const TIER_DESIGNS: Design[] = [
  {
    id: "T-MIN base+{50x2}",
    levels: [...BASELINE_CELLS, { targetN: 50, reps: 2, structure: "shared" }],
  },
  {
    id: "T-MOD +{100x1}",
    levels: [
      ...BASELINE_CELLS,
      { targetN: 50, reps: 2, structure: "shared" },
      { targetN: 100, reps: 1, structure: "shared" },
    ],
  },
  {
    id: "T-FULL 4lvl x3 var",
    levels: [
      ...BASELINE_CELLS,
      ...[25, 50, 100, 150].map((targetN) => ({ targetN, reps: 3, structure: "variant" as const })),
    ],
  },
];
console.log("=== TIER POWER (sigma_resid = 0.08; baseline cells sigma 0.39 variant; new-level sigma_task as shown) ===");
console.log("tier                | sigma_task | P(band|lin) P(band|sat) P(band|quad) P(band|mild)");
for (const design of TIER_DESIGNS) {
  for (const sigmaTask of [0.1, 0.2]) {
    const power: Record<string, number> = {};
    for (const truthId of Object.keys(SHAPES)) {
      const truth = SHAPES[truthId];
      const rng = mulberry32(
        BASE_SEED + 9_000_000 + 100_000 * TIER_DESIGNS.indexOf(design) +
          10_000 * Math.round(100 * sigmaTask) + Object.keys(SHAPES).indexOf(truthId),
      );
      let hits = 0;
      for (let t = 0; t < TRIALS; t += 1) {
        const result = simulateOnce(design, truth, 0.08, rng, { structure: "variant", sigmaTask });
        if (result.band === TRUE_BAND[truthId]) hits += 1;
      }
      power[truthId] = hits / TRIALS;
    }
    const pct = (v: number) => `${(100 * v).toFixed(1).padStart(5)}%`;
    console.log(
      `${design.id.padEnd(19)} | ${sigmaTask.toFixed(2)}       | ${pct(power.lin)}      ${pct(power.sat)}      ${pct(power.quad)}       ${pct(power.mild)}`,
    );
  }
}

// Tier threshold tests (analytic, the tiers' PRIMARY readouts — the global
// beta-hat band is secondary at MIN/MOD). Per-run sd of ln tokens around a
// level's prediction: sqrt((1*0.20)^2 + 0.08^2 + sigma_task^2).
console.log("\n=== TIER THRESHOLD TESTS (analytic; per-run) ===");
for (const sigmaTask of [0.1, 0.2]) {
  const sd = Math.sqrt(SIGMA_N * SIGMA_N + 0.08 * 0.08 + sigmaTask * sigmaTask);
  // Flatness at N~50: flat truth = N stays at corpus scale (median ~15, logSD 0.20).
  const pFlatFalseReject = 1 - phi(Math.log(25 / 15) / SIGMA_N); // P(N>=25 | flat)
  const pScaleDetect = 1 - phi(Math.log(25 / 50) / SIGMA_N); // P(N>=25 | scaling)
  // Off-ramp at N=50: midpoint 6.36M vs lin 2.87M / quad 14.1M.
  const zLin = Math.log(6.36 / 2.87) / sd;
  const zQuad = Math.log(14.1 / 6.36) / sd;
  console.log(
    `sigma_task ${sigmaTask.toFixed(2)}: run sd ${sd.toFixed(3)} | flatness: P(reject|flat) ${(100 * pFlatFalseReject).toFixed(2)}%, P(reject|scaling) ${(100 * pScaleDetect).toFixed(2)}% | ` +
      `N50 off-ramp per run: P(correct|lin) ${(100 * phi(zLin)).toFixed(1)}%, P(correct|quad) ${(100 * phi(zQuad)).toFixed(1)}%`,
  );
}

// Tier spend (linear-world central; per-truth per-run costs printed above).
console.log("\n=== TIER SPEND (impl x (1 + evaluator ratio); linear-world central unless stated) ===");
const runTotal = (implUsd: number) => implUsd * (1 + EVALUATOR_RATIO.central);
console.log(`T-MIN : 2 x N50  -> central total $${(2 * runTotal(2.13)).toFixed(2)} (quad-world: ceiling-capped, see doc)`);
console.log(`T-MOD : + 1 x N100 -> central total $${(2 * runTotal(2.13) + runTotal(4.26)).toFixed(2)} (quad-world: off-ramp fires at N50, N100 never runs)`);
console.log(`T-FULL: 12 runs   -> central total $92.30 / adv $123.09 (from the design table above)`);

// --- SUBSCRIPTION-MODE NESTED DESIGN (owner-approved; information-optimal) --
// ~Zero marginal invoice: optimize information per run, not per dollar.
// NESTED cells: each scale level carries `subsets` distinct frozen behaviour
// subsets ("shared" entries — one task offset per subset), each run
// `repsPerSubset` times identically (identical reps estimate sigma_N and
// sigma_resid; subsets estimate sigma_task; levels estimate the elasticity).
const nestedLevels = (subsets: number, repsPerSubset: number): Design["levels"] =>
  [25, 50, 100, 150].flatMap((targetN) =>
    Array.from({ length: subsets }, () => ({
      targetN,
      reps: repsPerSubset,
      structure: "shared" as const,
    })),
  );
const SUB_DESIGNS: Design[] = [
  { id: "S3x3 (36 scale runs)", levels: [...BASELINE_CELLS, ...nestedLevels(3, 3)] },
  { id: "S4x3 (48 scale runs)", levels: [...BASELINE_CELLS, ...nestedLevels(4, 3)] },
  { id: "S3x2 (24 scale runs)", levels: [...BASELINE_CELLS, ...nestedLevels(3, 2)] },
];
console.log("=== SUBSCRIPTION NESTED-DESIGN POWER (sigma_resid = 0.08; baseline cells 0.39) ===");
console.log("design               | sigma_task | P(band|lin) P(band|sat) P(band|quad) P(band|mild)");
for (const design of SUB_DESIGNS) {
  for (const sigmaTask of [0.1, 0.2]) {
    const power: Record<string, number> = {};
    for (const truthId of Object.keys(SHAPES)) {
      const truth = SHAPES[truthId];
      const rng = mulberry32(
        BASE_SEED + 11_000_000 + 100_000 * SUB_DESIGNS.indexOf(design) +
          10_000 * Math.round(100 * sigmaTask) + Object.keys(SHAPES).indexOf(truthId),
      );
      let hits = 0;
      for (let t = 0; t < TRIALS; t += 1) {
        const result = simulateOnce(design, truth, 0.08, rng, { structure: "variant", sigmaTask });
        if (result.band === TRUE_BAND[truthId]) hits += 1;
      }
      power[truthId] = hits / TRIALS;
    }
    const pct = (v: number) => `${(100 * v).toFixed(1).padStart(5)}%`;
    console.log(
      `${design.id.padEnd(20)} | ${sigmaTask.toFixed(2)}       | ${pct(power.lin)}      ${pct(power.sat)}      ${pct(power.quad)}       ${pct(power.mild)}`,
    );
  }
}

// sigma_N precision: pooled sd over identical-rep cells. For a lognormal sd
// estimated on df pooled degrees of freedom, relative SE ~ 1/sqrt(2*df).
console.log("\n=== SIGMA_N PRECISION (identical-rep pooling; rel SE of sd ~ 1/sqrt(2 df)) ===");
console.log("df (sum over cells of reps-1) | rel SE | 90% CI on sigma_N = 0.20");
for (const df of [6, 15, 24, 39, 51, 63]) {
  const relSe = 1 / Math.sqrt(2 * df);
  const lo = 0.2 * Math.exp(-1.645 * relSe);
  const hi = 0.2 * Math.exp(1.645 * relSe);
  const note = df === 6 ? "  <- CURRENT corpus (5+3 reps, two cells)" : "";
  console.log(
    `df=${String(df).padStart(2)}                        | ${(100 * relSe).toFixed(1).padStart(5)}% | [${lo.toFixed(3)}, ${hi.toFixed(3)}]${note}`,
  );
}
console.log(
  "\nSubscription program pooled df: in-support block 3 cells x 6 reps (df 15) +\nnested scale block 4 levels x 3 subsets x (3-1) reps (df 24) = df 39 -> rel SE\n11.3%; distinguishes sigma_N 0.20 from 0.30 at >3 sigma, and per-level within-\ntask sd (df 6/level, rel SE 28.9%) powers the trend test for sigma_N growth\nwith N (variance model beyond support).",
);

// --- comparability admission band: x1.25 vs D's x1.39 (E review, fix 4) ----
// Paired anchor test: |mean ln(sub) - mean ln(api)| vs ln(band), per-run sd
// sqrt(sigma_N^2 + sigma_resid^2). D's 1.39 = exp(1.645 * 0.20), the 90%
// band of the measured within-group logSD — matched to the noise scale.
console.log("\n=== COMPARABILITY ADMISSION BAND (x1.25 vs x1.39) ===");
const sdRunLn = Math.sqrt(SIGMA_N * SIGMA_N + 0.08 * 0.08);
for (const [nApi, nSub] of [
  [3, 3],
  [4, 6],
] as const) {
  const sdDiff = sdRunLn * Math.sqrt(1 / nApi + 1 / nSub);
  for (const band of [1.25, 1.39]) {
    const falseReject = 2 * (1 - phi(Math.log(band) / sdDiff));
    const detect15 = 1 - phi((Math.log(band) - Math.log(1.5)) / sdDiff);
    console.log(
      `anchors ${nApi}v${nSub}, band x${band}: false-reject comparable modes ${(100 * falseReject).toFixed(1)}%, detect true x1.5 shift ${(100 * detect15).toFixed(1)}%`,
    );
  }
}
console.log(
  "Ruling: x1.39 GOVERNS admission (false-reject 6% at 3v3 vs 20% for x1.25);\nx1.25 is demoted to a WATCH threshold that extends anchors to 4v6.",
);

// --- spend under each truth (E's code review, fix 2b) ----------------------
// The original spend table priced the LINEAR world. If quadratic is TRUE,
// upper levels cost an order of magnitude more, and per-run ceilings censor
// exactly the superlinearity signal. Blended $/Mtok 0.741 central; low/adv
// scale by the tokens/request range (49.0/56.4, 66.8/56.4).
console.log("=== PER-RUN IMPL COST UNDER EACH TRUTH (central $/Mtok; E[N]=target) ===");
const PRICE_PER_MTOK = { low: 0.741 * (49.0 / 56.4), central: 0.741, adversarial: 0.741 * (66.8 / 56.4) };
console.log("level(target N) | lin $ | sat $ | mild $ | quad $ (central pricing)");
for (const targetN of [25, 50, 100, 150]) {
  const cost = (shape: Shape) => (shape.tokens(targetN) / 1e6) * PRICE_PER_MTOK.central;
  console.log(
    `L(N=${String(targetN).padEnd(3)})        | $${cost(SHAPES.lin).toFixed(2).padStart(5)} | $${cost(SHAPES.sat).toFixed(2).padStart(5)} | $${cost(SHAPES.mild).toFixed(2).padStart(6)} | $${cost(SHAPES.quad).toFixed(2).padStart(6)}`,
  );
}
console.log(
  "\n=== QUADRATIC OFF-RAMP (pre-registered level-ascent rule inputs) ===\nAscend to the next level ONLY if the current level's median tokens < geometric\nmidpoint of the linear and quadratic predictions at that level; otherwise declare\nSUPERLINEAR on the evidence in hand and cancel higher levels (their information\nis no longer needed and their quadratic-truth cost is unpayable).",
);
console.log("level(target N) | T_lin | T_quad | geo midpoint (tokens M) | ceiling needed for quad run (impl $, adv pricing, P95 N)");
for (const targetN of [25, 50, 100, 150]) {
  const tLin = SHAPES.lin.tokens(targetN) / 1e6;
  const tQuad = SHAPES.quad.tokens(targetN) / 1e6;
  const mid = Math.sqrt(tLin * tQuad);
  const p95N = targetN * Math.exp(1.645 * SIGMA_N);
  const quadCeiling = (SHAPES.quad.tokens(p95N) / 1e6) * PRICE_PER_MTOK.adversarial;
  console.log(
    `L(N=${String(targetN).padEnd(3)})        | ${tLin.toFixed(2).padStart(5)}M | ${tQuad.toFixed(1).padStart(6)}M | ${mid.toFixed(2).padStart(6)}M | $${quadCeiling.toFixed(0)}`,
  );
}

// --- spend table (linear-world; original) ----------------------------------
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
