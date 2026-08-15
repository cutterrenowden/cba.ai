/**
 * Agent C — ROUND 2 REVISION: candidate architectures refit on corpus-v2.
 *
 * Differences from round-1 fit-candidates.ts (kept committed for the round-1
 * numbers), per Agent E's binding revisions:
 *   1. Reads corpus-v2.json, whose `outputTokens` is finalized from the raw
 *      session rollup (v1 carried a streamed snapshot sum, 23-122 tokens vs
 *      true 4.6k-16.1k). Every composition/cost-dependent quantity is refit.
 *   2. Pricing section now verifies the exact list-price identity
 *      cost = (3*uncached + 3.75*cacheWrite + 0.30*cacheRead + 15*output)/1e6
 *      and reports the max residual, plus per-run implied cache-write rates.
 *   3. Adds C0, the no-feature null (fit-set geometric mean per metric).
 *   4. Adds the per-link error decomposition of C4 under LOREPO (requests
 *      link x tokens-per-request link) so cancellation is visible.
 *
 * Run from packages/evals:  pnpm exec tsx scripts/scratch-c/fit-candidates-v2.ts
 * Deterministic, offline, free.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const CORPUS_PATH = join(HERE, "..", "..", "results", "calibration", "corpus-v2.json");

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Triplet {
  optimistic: number;
  expected: number;
  pessimistic: number;
}

interface Obs {
  runId: string;
  confirmatoryEligible: boolean;
  repositoryId: string;
  repositoryLinesOfCode: number;
  repositoryPackages: number;
  monorepo: boolean;
  taskId: string;
  taskType: string;
  taskComplexity: string;
  humanEquivalentEffortHours: number;
  turns: number;
  implementerApiRequests: number;
  activeAgentHours: number;
  uncachedInputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  outputTokens: number; // v2: finalized from rollup
  outputTokensStreamedSum: number; // v1's corrupted snapshot, kept for audit
  outputFinalizedFromRollup: boolean;
  implementationTotalTokens: number;
  implementationCostUsd: number;
  medianContextPerRequest: number;
  forecast: {
    totalTokens: Triplet;
    costUsd: Triplet;
    agentHours: Triplet;
  };
}

type Metric = "tokens" | "costUsd" | "agentHours";
const METRICS: Metric[] = ["tokens", "costUsd", "agentHours"];

function actual(o: Obs, m: Metric): number {
  if (m === "tokens") return o.implementationTotalTokens;
  if (m === "costUsd") return o.implementationCostUsd;
  return o.activeAgentHours;
}

// ---------------------------------------------------------------------------
// Small statistics helpers
// ---------------------------------------------------------------------------

function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function sd(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const ss = xs.reduce((a, b) => a + (b - mean) ** 2, 0);
  return Math.sqrt(ss / (xs.length - 1));
}

const Z90 = 1.6449;

// ---------------------------------------------------------------------------
// Pricing: exact list-price identity on v2 (Ruling 1 verification)
// ---------------------------------------------------------------------------

const RATE_UNCACHED_IN = 3;
const RATE_OUTPUT = 15;
const RATE_CACHE_READ = 0.3;
const RATE_CACHE_WRITE_5M = 3.75;

function priceFromComposition(o: Obs): number {
  return (
    (o.uncachedInputTokens * RATE_UNCACHED_IN +
      o.cacheCreationTokens * RATE_CACHE_WRITE_5M +
      o.cacheReadTokens * RATE_CACHE_READ +
      o.outputTokens * RATE_OUTPUT) /
    1e6
  );
}

function impliedCacheWriteRate(o: Obs): number {
  const residualUsd =
    o.implementationCostUsd -
    (o.uncachedInputTokens * RATE_UNCACHED_IN +
      o.cacheReadTokens * RATE_CACHE_READ +
      o.outputTokens * RATE_OUTPUT) /
      1e6;
  return (residualUsd / o.cacheCreationTokens) * 1e6;
}

/**
 * Effective $ per token from fit-set median composition fractions at LIST
 * rates — cache-write now fixed at the verified $3.75/M instead of a fitted
 * residual rate. This is the derived-cost path used by C2d, C3, C4, C5.
 */
function effectiveRatePerToken(train: Obs[]): number {
  const fU = median(train.map((o) => o.uncachedInputTokens / o.implementationTotalTokens));
  const fC = median(train.map((o) => o.cacheCreationTokens / o.implementationTotalTokens));
  const fR = median(train.map((o) => o.cacheReadTokens / o.implementationTotalTokens));
  const fO = median(train.map((o) => o.outputTokens / o.implementationTotalTokens));
  const sum = fU + fC + fR + fO;
  return (
    ((fU / sum) * RATE_UNCACHED_IN +
      (fC / sum) * RATE_CACHE_WRITE_5M +
      (fR / sum) * RATE_CACHE_READ +
      (fO / sum) * RATE_OUTPUT) /
    1e6
  );
}

// ---------------------------------------------------------------------------
// Repository context mapping — mirror of packages/core/src/plan/repo-signals.ts
// ---------------------------------------------------------------------------

const REFERENCE_LOC = 60_000;
const BASE_CONTEXT_TOKENS = 50_000;
const CONTEXT_SLOPE_PER_DECADE = 20_000;
const CONTEXT_FLOOR_TOKENS = 15_000;
const CONTEXT_CEIL_TOKENS = 200_000;
const MONOREPO_MULTIPLIER_MAX = 1.25;
const MONOREPO_SATURATION_PACKAGES = 20;

function mappedContextPerLoop(o: Obs): number {
  const decades = Math.log10(o.repositoryLinesOfCode / REFERENCE_LOC);
  let structural = 1;
  const packages = o.repositoryPackages;
  if (typeof packages === "number" && packages > 1) {
    const saturation = Math.min(1, Math.log10(packages) / Math.log10(MONOREPO_SATURATION_PACKAGES));
    structural = 1 + (MONOREPO_MULTIPLIER_MAX - 1) * saturation;
  } else if (o.monorepo) {
    structural = 1 + (MONOREPO_MULTIPLIER_MAX - 1) * 0.5;
  }
  const mapped = (BASE_CONTEXT_TOKENS + CONTEXT_SLOPE_PER_DECADE * decades) * structural;
  return Math.min(Math.max(mapped, CONTEXT_FLOOR_TOKENS), CONTEXT_CEIL_TOKENS);
}

// ---------------------------------------------------------------------------
// Candidate architectures
// ---------------------------------------------------------------------------

interface Prediction {
  point: number;
  lo: number;
  hi: number;
}

interface FittedCandidate {
  predict(o: Obs): Record<Metric, Prediction>;
}

type CandidateFitter = (train: Obs[]) => FittedCandidate;

function chainSigma(train: Obs[], point: (o: Obs, m: Metric) => number): Record<Metric, number> {
  const out = {} as Record<Metric, number>;
  for (const m of METRICS) {
    const res = train.map((o) => Math.log(actual(o, m)) - Math.log(point(o, m)));
    const s = sd(res);
    out[m] = Number.isFinite(s) ? s : 0.5;
  }
  return out;
}

function band(point: number, sigma: number): Prediction {
  return { point, lo: point * Math.exp(-Z90 * sigma), hi: point * Math.exp(Z90 * sigma) };
}

// -- Candidate 0: no-feature null — fit-set geometric mean per metric.
//    The floor every candidate must beat to claim any skill at all.
const fitNull: CandidateFitter = (train) => {
  const gm = {} as Record<Metric, number>;
  for (const m of METRICS) {
    gm[m] = Math.exp(train.reduce((a, o) => a + Math.log(actual(o, m)), 0) / train.length);
  }
  const point = (_o: Obs, m: Metric): number => gm[m];
  const sigma = chainSigma(train, point);
  return {
    predict(_o) {
      const out = {} as Record<Metric, Prediction>;
      for (const m of METRICS) out[m] = band(gm[m], sigma[m]);
      return out;
    },
  };
};

// -- Candidate 1: existing production model (frozen forecasts ARE predictions)
const fitProduction: CandidateFitter = (_train) => ({
  predict(o) {
    return {
      tokens: { point: o.forecast.totalTokens.expected, lo: o.forecast.totalTokens.optimistic, hi: o.forecast.totalTokens.pessimistic },
      costUsd: { point: o.forecast.costUsd.expected, lo: o.forecast.costUsd.optimistic, hi: o.forecast.costUsd.pessimistic },
      agentHours: { point: o.forecast.agentHours.expected, lo: o.forecast.agentHours.optimistic, hi: o.forecast.agentHours.pessimistic },
    };
  },
});

// -- Candidate 2 / 2d: global multiplicative correction
function makeGlobalFitter(costDerived: boolean): CandidateFitter {
  return (train) => {
    const k = {} as Record<Metric, number>;
    const fkeys: Record<Metric, (o: Obs) => number> = {
      tokens: (o) => o.forecast.totalTokens.expected,
      costUsd: (o) => o.forecast.costUsd.expected,
      agentHours: (o) => o.forecast.agentHours.expected,
    };
    for (const m of METRICS) {
      k[m] = median(train.map((o) => Math.log(actual(o, m)) - Math.log(fkeys[m](o))));
    }
    const rate = effectiveRatePerToken(train);
    const point = (o: Obs, m: Metric): number => {
      if (m === "costUsd" && costDerived) {
        return fkeys.tokens(o) * Math.exp(k.tokens) * rate;
      }
      return fkeys[m](o) * Math.exp(k[m]);
    };
    const sigma = chainSigma(train, point);
    return {
      predict(o) {
        const out = {} as Record<Metric, Prediction>;
        for (const m of METRICS) out[m] = band(point(o, m), sigma[m]);
        return out;
      },
    };
  };
}

// -- Candidate 3: hour-based recalibrated
const fitHourBased: CandidateFitter = (train) => {
  const rH = median(train.map((o) => Math.log(o.activeAgentHours / o.humanEquivalentEffortHours)));
  const tph = median(train.map((o) => Math.log(o.implementationTotalTokens / o.activeAgentHours)));
  const rate = effectiveRatePerToken(train);
  const point = (o: Obs, m: Metric): number => {
    const hours = o.humanEquivalentEffortHours * Math.exp(rH);
    if (m === "agentHours") return hours;
    const tokens = hours * Math.exp(tph);
    if (m === "tokens") return tokens;
    return tokens * rate;
  };
  const sigma = chainSigma(train, point);
  return {
    predict(o) {
      const out = {} as Record<Metric, Prediction>;
      for (const m of METRICS) out[m] = band(point(o, m), sigma[m]);
      return out;
    },
  };
};

// -- Candidate 4: request/loop-based (unchanged structure; cost path refit)
interface RequestModelInternals {
  reqFor(o: Obs): number;
  tokensPerRequest(o: Obs): number; // mappedContext x e^kCtx
}
const requestInternals = new WeakMap<FittedCandidate, RequestModelInternals>();

const fitRequestBased: CandidateFitter = (train) => {
  const byType = new Map<string, number[]>();
  for (const o of train) {
    const arr = byType.get(o.taskType) ?? [];
    arr.push(Math.log(o.implementerApiRequests));
    byType.set(o.taskType, arr);
  }
  const globalReq = median(train.map((o) => Math.log(o.implementerApiRequests)));
  const reqFor = (o: Obs): number => {
    const arr = byType.get(o.taskType);
    return Math.exp(arr && arr.length > 0 ? median(arr) : globalReq);
  };
  const kCtx = median(
    train.map((o) =>
      Math.log(o.implementationTotalTokens / (o.implementerApiRequests * mappedContextPerLoop(o))),
    ),
  );
  const hoursPerReq = median(train.map((o) => Math.log(o.activeAgentHours / o.implementerApiRequests)));
  const rate = effectiveRatePerToken(train);
  const point = (o: Obs, m: Metric): number => {
    const req = reqFor(o);
    if (m === "agentHours") return req * Math.exp(hoursPerReq);
    const tokens = req * mappedContextPerLoop(o) * Math.exp(kCtx);
    if (m === "tokens") return tokens;
    return tokens * rate;
  };
  const sigma = chainSigma(train, point);
  const model: FittedCandidate = {
    predict(o) {
      const out = {} as Record<Metric, Prediction>;
      for (const m of METRICS) out[m] = band(point(o, m), sigma[m]);
      return out;
    },
  };
  requestInternals.set(model, {
    reqFor,
    tokensPerRequest: (o) => mappedContextPerLoop(o) * Math.exp(kCtx),
  });
  return model;
};

// -- Candidate 5: hybrid
const fitHybrid: CandidateFitter = (train) => {
  const a = fitRequestBased(train);
  const b = fitHourBased(train);
  const point = (o: Obs, m: Metric): number =>
    Math.sqrt(a.predict(o)[m].point * b.predict(o)[m].point);
  const sigma = chainSigma(train, point);
  return {
    predict(o) {
      const pa = a.predict(o);
      const pb = b.predict(o);
      const out = {} as Record<Metric, Prediction>;
      for (const m of METRICS) {
        const p = Math.sqrt(pa[m].point * pb[m].point);
        const disagree = Math.abs(Math.log(pa[m].point / pb[m].point)) / 2;
        const half = Z90 * sigma[m] + disagree;
        out[m] = { point: p, lo: p * Math.exp(-half), hi: p * Math.exp(half) };
      }
      return out;
    },
  };
};

const CANDIDATES: Array<{ id: string; name: string; fit: CandidateFitter }> = [
  { id: "C0", name: "no-feature null (fit-set geomean)", fit: fitNull },
  { id: "C1", name: "production (frozen forecast)", fit: fitProduction },
  { id: "C2", name: "global x-factor (cost factored directly)", fit: makeGlobalFitter(false) },
  { id: "C2d", name: "global x-factor (cost derived from tokens)", fit: makeGlobalFitter(true) },
  { id: "C3", name: "hour-based recalibrated", fit: fitHourBased },
  { id: "C4", name: "request/loop-based", fit: fitRequestBased },
  { id: "C5", name: "hybrid A+B, disagreement-widened", fit: fitHybrid },
];

// ---------------------------------------------------------------------------
// Holdout schemes
// ---------------------------------------------------------------------------

interface Scored {
  runId: string;
  metric: Metric;
  logErr: number;
  pctErr: number;
  covered: boolean;
}

function scoreHoldout(
  fitter: CandidateFitter,
  folds: Array<{ train: Obs[]; test: Obs[] }>,
): Scored[] {
  const rows: Scored[] = [];
  for (const fold of folds) {
    const model = fitter(fold.train);
    for (const o of fold.test) {
      const pred = model.predict(o);
      for (const m of METRICS) {
        const act = actual(o, m);
        const p = pred[m];
        rows.push({
          runId: o.runId,
          metric: m,
          logErr: Math.log(p.point / act),
          pctErr: ((p.point - act) / act) * 100,
          covered: act >= p.lo && act <= p.hi,
        });
      }
    }
  }
  return rows;
}

function summarize(rows: Scored[], m: Metric) {
  const r = rows.filter((x) => x.metric === m);
  const absLog = r.map((x) => Math.abs(x.logErr));
  return {
    n: r.length,
    medAbsLog: median(absLog),
    maxAbsLog: Math.max(...absLog),
    medSignedPct: median(r.map((x) => x.pctErr)),
    medAbsPct: median(r.map((x) => Math.abs(x.pctErr))),
    coverage: r.filter((x) => x.covered).length,
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const corpus = JSON.parse(readFileSync(CORPUS_PATH, "utf8")) as { observations: Obs[] };
const all = corpus.observations;
const eligible = all.filter((o) => o.confirmatoryEligible);

const notFinalized = all.filter((o) => !o.outputFinalizedFromRollup);
if (notFinalized.length > 0) {
  throw new Error(`corpus-v2 runs without finalized output: ${notFinalized.map((o) => o.runId).join(", ")}`);
}
const identityViolations = all.filter(
  (o) =>
    Math.abs(
      o.implementationTotalTokens -
        (o.uncachedInputTokens + o.cacheCreationTokens + o.cacheReadTokens + o.outputTokens),
    ) > 0.5,
);
console.log(
  `corpus: ${all.length} observations, ${eligible.length} confirmatory-eligible; ` +
    `component identity holds in ${all.length - identityViolations.length}/${all.length} runs`,
);
console.log("");

// --- Pricing: retraction verification -----------------------------------------
console.log("== PRICING ON V2 (finalized outputs) — Ruling 1 verification ==");
console.log("runId | trueOutput | v1 streamed | implied cacheWrite $/M | listPrice residual $");
for (const o of all) {
  const resid = o.implementationCostUsd - priceFromComposition(o);
  console.log(
    `${o.runId} | ${o.outputTokens} | ${o.outputTokensStreamedSum} | ${impliedCacheWriteRate(o).toFixed(4)} | ${resid.toFixed(5)}`,
  );
}
const residuals = all.map((o) => Math.abs(o.implementationCostUsd - priceFromComposition(o)));
const writeRates = all.map(impliedCacheWriteRate);
console.log(
  `implied cache-write rate range: ${Math.min(...writeRates).toFixed(4)}-${Math.max(...writeRates).toFixed(4)} $/M ` +
    `(5-min TTL list rate 3.75); max |cost residual| at list rates: $${Math.max(...residuals).toFixed(5)}`,
);
const rateAllEligible = effectiveRatePerToken(eligible);
console.log(
  `composition-derived effective rate (eligible medians, true fractions): ${(rateAllEligible * 1e6).toFixed(4)} $/M; ` +
    `per-run actual cost/token median: ${(median(eligible.map((o) => o.implementationCostUsd / o.implementationTotalTokens)) * 1e6).toFixed(4)} $/M`,
);
console.log("");

// --- Noise floor (unchanged inputs, restated for completeness) ----------------
console.log("== NOISE FLOOR (identical repeated runs, sd of ln actual) ==");
const groups: Array<{ name: string; runs: Obs[] }> = [
  { name: "globtoregexp x5", runs: eligible.filter((o) => o.taskId === "cba-globtoregexp-test-expansion") },
  { name: "express x3", runs: eligible.filter((o) => o.taskId === "express-utils-test-expansion") },
  { name: "changesurface x3", runs: eligible.filter((o) => o.taskId === "cba-changesurface-match-feature") },
];
const pooledParts: Record<Metric, Array<{ s: number; df: number }>> = {
  tokens: [], costUsd: [], agentHours: [],
};
for (const g of groups) {
  const line: string[] = [`${g.name} (n=${g.runs.length}):`];
  for (const m of METRICS) {
    const s = sd(g.runs.map((o) => Math.log(actual(o, m))));
    line.push(`${m}=${s.toFixed(3)}`);
    pooledParts[m].push({ s, df: g.runs.length - 1 });
  }
  console.log(line.join("  "));
}
const poolOf = (parts: Array<{ s: number; df: number }>) =>
  Math.sqrt(parts.reduce((a, p) => a + p.df * p.s * p.s, 0) / parts.reduce((a, p) => a + p.df, 0));
const pooledNamedTwo = {} as Record<Metric, number>;
for (const m of METRICS) pooledNamedTwo[m] = poolOf(pooledParts[m].slice(0, 2));
console.log(
  `pooled sigma (globtoregexp+express): ` +
    METRICS.map((m) => `${m}=${pooledNamedTwo[m].toFixed(3)}`).join(" ") +
    `; implied median-|lnErr| floor ~0.6745*sigma: ` +
    METRICS.map((m) => `${m}=${(0.6745 * pooledNamedTwo[m]).toFixed(3)}`).join(" "),
);
console.log("");

// --- Holdout folds -----------------------------------------------------------
function loroFolds(runs: Obs[]): Array<{ train: Obs[]; test: Obs[] }> {
  return runs.map((o) => ({ train: runs.filter((x) => x !== o), test: [o] }));
}
function logoFolds(runs: Obs[]): Array<{ train: Obs[]; test: Obs[] }> {
  const ids = [...new Set(runs.map((o) => o.taskId))];
  return ids.map((id) => ({
    train: runs.filter((x) => x.taskId !== id),
    test: runs.filter((x) => x.taskId === id),
  }));
}
function lorepoFolds(runs: Obs[]): Array<{ train: Obs[]; test: Obs[] }> {
  const repos = [...new Set(runs.map((o) => o.repositoryId))];
  return repos.map((r) => ({
    train: runs.filter((x) => x.repositoryId !== r),
    test: runs.filter((x) => x.repositoryId === r),
  }));
}

const SCHEMES: Array<{ id: string; folds: (runs: Obs[]) => Array<{ train: Obs[]; test: Obs[] }> }> = [
  { id: "LORO", folds: loroFolds },
  { id: "LOGO", folds: logoFolds },
  { id: "LOREPO", folds: lorepoFolds },
];

function runTable(runs: Obs[], label: string) {
  console.log(`== HOLDOUT RESULTS ON V2: ${label} (n=${runs.length}) ==`);
  console.log(
    "candidate | scheme | metric | n | med|lnErr| | max|lnErr| | med signed %err | med |%err| | coverage",
  );
  for (const cand of CANDIDATES) {
    for (const scheme of SCHEMES) {
      const rows = scoreHoldout(cand.fit, scheme.folds(runs));
      for (const m of METRICS) {
        const s = summarize(rows, m);
        console.log(
          `${cand.id} | ${scheme.id} | ${m} | ${s.n} | ${s.medAbsLog.toFixed(3)} | ${s.maxAbsLog.toFixed(3)} | ${s.medSignedPct.toFixed(1)}% | ${s.medAbsPct.toFixed(1)}% | ${s.coverage}/${s.n}`,
        );
      }
    }
  }
  console.log(`-- LOREPO direction detail (${label}) --`);
  for (const cand of CANDIDATES) {
    for (const dir of lorepoFolds(runs)) {
      const rows = scoreHoldout(cand.fit, [dir]);
      for (const m of METRICS) {
        const s = summarize(rows, m);
        console.log(
          `${cand.id} | fit!=${dir.test[0].repositoryId} -> score ${dir.test[0].repositoryId} | ${m} | n=${s.n} | med|lnErr|=${s.medAbsLog.toFixed(3)} | max=${s.maxAbsLog.toFixed(3)} | cov=${s.coverage}/${s.n}`,
        );
      }
    }
  }
  console.log("");
}

runTable(eligible, "confirmatory-eligible only (HEADLINE)");
runTable(all, "all 14 including ineligible (secondary, flagged)");

// --- C4 per-link decomposition under LOREPO (Agent E objection C2) -----------
console.log("== C4 PER-LINK DECOMPOSITION, LOREPO (requests link x tokens/request link) ==");
console.log("direction | runId | predReq | actReq | reqRatio | predTok/req | actTok/req | perReqRatio | totalRatio");
for (const dir of lorepoFolds(eligible)) {
  const model = fitRequestBased(dir.train);
  const internals = requestInternals.get(model)!;
  for (const o of dir.test) {
    const predReq = internals.reqFor(o);
    const predTpr = internals.tokensPerRequest(o);
    const actReq = o.implementerApiRequests;
    const actTpr = o.implementationTotalTokens / o.implementerApiRequests;
    const reqRatio = predReq / actReq;
    const perReqRatio = predTpr / actTpr;
    console.log(
      `fit!=${o.repositoryId} -> ${o.repositoryId} | ${o.runId.replace(/^.*--/, "")} | ${predReq.toFixed(2)} | ${actReq} | ${reqRatio.toFixed(3)} | ${predTpr.toFixed(0)} | ${actTpr.toFixed(0)} | ${perReqRatio.toFixed(3)} | ${(reqRatio * perReqRatio).toFixed(3)}`,
    );
  }
}
// Summary ranges per direction
for (const dir of lorepoFolds(eligible)) {
  const model = fitRequestBased(dir.train);
  const internals = requestInternals.get(model)!;
  const reqRatios = dir.test.map((o) => internals.reqFor(o) / o.implementerApiRequests);
  const perReqRatios = dir.test.map(
    (o) => internals.tokensPerRequest(o) / (o.implementationTotalTokens / o.implementerApiRequests),
  );
  const totals = dir.test.map((_, i) => reqRatios[i] * perReqRatios[i]);
  const rng = (xs: number[]) => `${Math.min(...xs).toFixed(2)}-${Math.max(...xs).toFixed(2)}`;
  console.log(
    `SUMMARY fit!=${dir.test[0].repositoryId} -> ${dir.test[0].repositoryId}: requests link ${rng(reqRatios)}x | per-request link ${rng(perReqRatios)}x | total ${rng(totals)}x ` +
      `| median |ln| links: req=${median(reqRatios.map((r) => Math.abs(Math.log(r)))).toFixed(3)} perReq=${median(perReqRatios.map((r) => Math.abs(Math.log(r)))).toFixed(3)} total=${median(totals.map((r) => Math.abs(Math.log(r)))).toFixed(3)}`,
  );
}
console.log("");

// --- Same decomposition for LOGO, for completeness ---------------------------
console.log("== C4 PER-LINK DECOMPOSITION, LOGO (summary per held-out group) ==");
for (const fold of logoFolds(eligible)) {
  const model = fitRequestBased(fold.train);
  const internals = requestInternals.get(model)!;
  const reqRatios = fold.test.map((o) => internals.reqFor(o) / o.implementerApiRequests);
  const perReqRatios = fold.test.map(
    (o) => internals.tokensPerRequest(o) / (o.implementationTotalTokens / o.implementerApiRequests),
  );
  const totals = fold.test.map((_, i) => reqRatios[i] * perReqRatios[i]);
  const rng = (xs: number[]) => `${Math.min(...xs).toFixed(2)}-${Math.max(...xs).toFixed(2)}`;
  console.log(
    `held-out ${fold.test[0].taskId} (n=${fold.test.length}): requests ${rng(reqRatios)}x | per-request ${rng(perReqRatios)}x | total ${rng(totals)}x`,
  );
}
console.log("");

// --- Fitted parameters on the full eligible set ------------------------------
console.log("== FULL-SET FITTED PARAMETERS ON V2 (eligible 12) — descriptive ==");
const kTok = median(eligible.map((o) => Math.log(o.implementationTotalTokens / o.forecast.totalTokens.expected)));
const kCost = median(eligible.map((o) => Math.log(o.implementationCostUsd / o.forecast.costUsd.expected)));
const kHrs = median(eligible.map((o) => Math.log(o.activeAgentHours / o.forecast.agentHours.expected)));
console.log(
  `C2 factors: tokens x${Math.exp(kTok).toFixed(4)} (/${(1 / Math.exp(kTok)).toFixed(2)}), ` +
    `cost x${Math.exp(kCost).toFixed(4)} (/${(1 / Math.exp(kCost)).toFixed(2)}), ` +
    `hours x${Math.exp(kHrs).toFixed(5)} (/${(1 / Math.exp(kHrs)).toFixed(1)})`,
);
console.log(`derived cost rate on v2 (eligible): ${(rateAllEligible * 1e6).toFixed(4)} $/M tokens`);
const gmAll = (m: Metric) =>
  Math.exp(eligible.reduce((a, o) => a + Math.log(actual(o, m)), 0) / eligible.length);
console.log(
  `C0 null constants (eligible geomeans): tokens=${gmAll("tokens").toFixed(0)} cost=$${gmAll("costUsd").toFixed(3)} hours=${gmAll("agentHours").toFixed(4)}`,
);
console.log("");
console.log(
  "FAILURE BEHAVIOR: all 14 runs completed with acceptance passing; P(failure) cannot be fit " +
    "from this corpus (rule-of-three upper 95% bound ~3/14 ~= 21%); no candidate models it.",
);
