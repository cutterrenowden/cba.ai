/**
 * Agent C — statistical calibration: candidate architectures vs corpus-v1.
 *
 * Fits and evaluates five candidate calibration architectures for three
 * metrics (implementation tokens, implementation cost USD, active agent-hours)
 * under three holdout schemes (leave-one-run-out, leave-one-task-group-out,
 * leave-one-repository-out both directions), against the immutable
 * packages/evals/results/calibration/corpus-v1.json.
 *
 * Run from packages/evals:  pnpm exec tsx scripts/scratch-c/fit-candidates.ts
 *
 * Everything here is FREE offline arithmetic over the committed corpus.
 * Nothing calls a network or an agent.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const CORPUS_PATH = join(HERE, "..", "..", "results", "calibration", "corpus-v1.json");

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
  outputTokens: number;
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

/** Sample standard deviation (n-1). NaN for n<2. */
function sd(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const ss = xs.reduce((a, b) => a + (b - mean) ** 2, 0);
  return Math.sqrt(ss / (xs.length - 1));
}

const Z90 = 1.6449; // two-sided 90% interval in log space: exp(mu +/- Z90*sigma)

// ---------------------------------------------------------------------------
// Pricing: verify composition -> cost, derive effective cache-write rate
// ---------------------------------------------------------------------------

// Anthropic list pricing for the recorded model class, $/Mtok.
const RATE_UNCACHED_IN = 3;
const RATE_OUTPUT = 15;
const RATE_CACHE_READ = 0.3;
// Cache write is the unknown: 5-minute TTL lists at 1.25x base ($3.75/M),
// 1-hour TTL at 2x base ($6/M). We solve each record for the implied rate.

function impliedCacheWriteRate(o: Obs): number {
  const residualUsd =
    o.implementationCostUsd -
    (o.uncachedInputTokens * RATE_UNCACHED_IN +
      o.cacheReadTokens * RATE_CACHE_READ +
      o.outputTokens * RATE_OUTPUT) /
      1e6;
  return (residualUsd / o.cacheCreationTokens) * 1e6; // $/Mtok
}

/**
 * Effective $ per token implied by a fit set: median composition fractions
 * priced at list rates, with the cache-write rate taken from the fit set's
 * median implied rate. This is how every candidate DERIVES cost from tokens —
 * cost is never fitted as an independent free scalar in candidates 3-5.
 */
function effectiveRatePerToken(train: Obs[]): number {
  const fU = median(train.map((o) => o.uncachedInputTokens / o.implementationTotalTokens));
  const fC = median(train.map((o) => o.cacheCreationTokens / o.implementationTotalTokens));
  const fR = median(train.map((o) => o.cacheReadTokens / o.implementationTotalTokens));
  const fO = median(train.map((o) => o.outputTokens / o.implementationTotalTokens));
  const w = median(train.map(impliedCacheWriteRate));
  // Normalize fractions so they sum to 1 (medians of ratios need not).
  const sum = fU + fC + fR + fO;
  return ((fU / sum) * RATE_UNCACHED_IN + (fC / sum) * w + (fR / sum) * RATE_CACHE_READ + (fO / sum) * RATE_OUTPUT) / 1e6;
}

// ---------------------------------------------------------------------------
// Repository context mapping — mirror of packages/core/src/plan/repo-signals.ts
// (constants copied; that module is the validated production mapping)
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
  lo: number; // proposed optimistic bound
  hi: number; // proposed pessimistic bound
}

interface FittedCandidate {
  predict(o: Obs): Record<Metric, Prediction>;
}

type CandidateFitter = (train: Obs[]) => FittedCandidate;

/** sigma of chain residuals ln(actual) - ln(pointPrediction) on the train set. */
function chainSigma(train: Obs[], point: (o: Obs, m: Metric) => number): Record<Metric, number> {
  const out = {} as Record<Metric, number>;
  for (const m of METRICS) {
    const res = train.map((o) => Math.log(actual(o, m)) - Math.log(point(o, m)));
    const s = sd(res);
    out[m] = Number.isFinite(s) ? s : 0.5; // n<2 fallback: wide-ish declared default, flagged in report
  }
  return out;
}

function band(point: number, sigma: number): Prediction {
  return { point, lo: point * Math.exp(-Z90 * sigma), hi: point * Math.exp(Z90 * sigma) };
}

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

// -- Candidate 2: global multiplicative correction, one factor per metric
//    (as specified). Cost is reported BOTH as a direct per-metric factor
//    (candidate definition) and as derived tokens x composition x pricing
//    (the constraint the task imposes); the derived form is candidate 2d.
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

// -- Candidate 3: recalibrated hour-based model
//    human effort -> corrected agent-hours -> corrected tokens/hour -> tokens
//    -> cost derived from tokens x composition x pricing.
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

// -- Candidate 4: request/loop-based model
//    work chars -> requests (median per taskType, global fallback)
//    -> context/request from the validated repo mapping
//    -> tokens = requests x mappedContext x k_ctx (k_ctx fit vs ACTUAL requests
//       so it measures the mapping's own bias, not request-count error)
//    -> hours = requests x median time-per-request
//    -> cost derived from tokens.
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
  return {
    predict(o) {
      const out = {} as Record<Metric, Prediction>;
      for (const m of METRICS) out[m] = band(point(o, m), sigma[m]);
      return out;
    },
  };
};

// -- Candidate 5: hybrid — independent paths A (requests) and B (hours),
//    combined as the geometric mean; interval widened by path disagreement:
//    half-width(log) = Z90 * sigma_hybrid + |ln(A/B)| / 2, per run.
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
  logErr: number; // ln(pred/actual): positive = over-forecast
  pctErr: number; // (pred-actual)/actual * 100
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

console.log(`corpus: ${all.length} observations, ${eligible.length} confirmatory-eligible`);
console.log("");

// --- Pricing consistency -----------------------------------------------------
console.log("== PRICING CHECK (assumed $3/M uncached-in, $15/M out, $0.30/M cache-read) ==");
console.log("runId | impliedCacheWrite $/M | cost/token $/M | cacheRead share of tokens");
for (const o of all) {
  const w = impliedCacheWriteRate(o);
  const cpt = (o.implementationCostUsd / o.implementationTotalTokens) * 1e6;
  const fr = o.cacheReadTokens / o.implementationTotalTokens;
  console.log(
    `${o.runId} | ${w.toFixed(3)} | ${cpt.toFixed(4)} | ${(fr * 100).toFixed(1)}%`,
  );
}
console.log(
  `median implied cache-write rate (eligible): ${median(eligible.map(impliedCacheWriteRate)).toFixed(3)} $/M ` +
    `(5-min TTL lists at 3.75, 1-hour TTL at 6.00)`,
);
const rateAllEligible = effectiveRatePerToken(eligible);
console.log(
  `effective composition-derived rate (eligible medians): ${(rateAllEligible * 1e6).toFixed(4)} $/M tokens; ` +
    `per-run actual cost/token median: ${(median(eligible.map((o) => o.implementationCostUsd / o.implementationTotalTokens)) * 1e6).toFixed(4)} $/M`,
);
console.log("");

// --- Repo mapping vs measured context ---------------------------------------
console.log("== REPO CONTEXT MAPPING vs MEASURED medianContextPerRequest ==");
for (const repo of ["cba-ai-layer1", "express"]) {
  const runs = eligible.filter((o) => o.repositoryId === repo);
  const mapped = mappedContextPerLoop(runs[0]);
  const meas = runs.map((o) => o.medianContextPerRequest);
  console.log(
    `${repo}: mapped=${mapped.toFixed(0)} tok/loop, measured median=${median(meas).toFixed(0)} ` +
      `(range ${Math.min(...meas).toFixed(0)}-${Math.max(...meas).toFixed(0)}), ratio measured/mapped=${(median(meas) / mapped).toFixed(3)}`,
  );
}
console.log("");

// --- Noise floor -------------------------------------------------------------
console.log("== NOISE FLOOR: within-group sd of ln(actual), identical repeated runs ==");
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
const pooled = {} as Record<Metric, number>;
const pooledNamedTwo = {} as Record<Metric, number>;
for (const m of METRICS) {
  const poolOf = (parts: Array<{ s: number; df: number }>) =>
    Math.sqrt(parts.reduce((a, p) => a + p.df * p.s * p.s, 0) / parts.reduce((a, p) => a + p.df, 0));
  pooled[m] = poolOf(pooledParts[m]);
  pooledNamedTwo[m] = poolOf(pooledParts[m].slice(0, 2));
}
console.log(
  `pooled sigma (all 3 rep groups): tokens=${pooled.tokens.toFixed(3)} costUsd=${pooled.costUsd.toFixed(3)} agentHours=${pooled.agentHours.toFixed(3)}`,
);
console.log(
  `pooled sigma (globtoregexp+express only): tokens=${pooledNamedTwo.tokens.toFixed(3)} costUsd=${pooledNamedTwo.costUsd.toFixed(3)} agentHours=${pooledNamedTwo.agentHours.toFixed(3)}`,
);
console.log(
  `implied floor on median |log error| for a perfect predictor ~= 0.6745*sigma: ` +
    METRICS.map((m) => `${m}=${(0.6745 * pooled[m]).toFixed(3)}`).join(" "),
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
  console.log(`== HOLDOUT RESULTS: ${label} (n=${runs.length}) ==`);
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
  // Per-repository breakdown of the LOREPO scheme for the report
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

// --- Per-group actuals vs production forecast, for grounding -----------------
console.log("== PER-GROUP GEOMETRIC MEANS (eligible) vs PRODUCTION EXPECTED ==");
for (const taskId of [...new Set(eligible.map((o) => o.taskId))]) {
  const runs = eligible.filter((o) => o.taskId === taskId);
  const gm = (f: (o: Obs) => number) =>
    Math.exp(runs.reduce((a, o) => a + Math.log(f(o)), 0) / runs.length);
  const f = runs[0].forecast;
  console.log(
    `${taskId} (n=${runs.length}): actual gm tokens=${gm((o) => o.implementationTotalTokens).toFixed(0)} ` +
      `cost=$${gm((o) => o.implementationCostUsd).toFixed(3)} hours=${gm((o) => o.activeAgentHours).toFixed(4)} | ` +
      `forecast expected tokens=${f.totalTokens.expected.toFixed(0)} cost=$${f.costUsd.expected.toFixed(2)} hours=${f.agentHours.expected}`,
  );
}
console.log("");

// --- Fitted parameters on the full eligible set, for the report --------------
console.log("== FULL-SET FITTED PARAMETERS (eligible 12) — descriptive, not evidence ==");
const kTok = median(eligible.map((o) => Math.log(o.implementationTotalTokens / o.forecast.totalTokens.expected)));
const kCost = median(eligible.map((o) => Math.log(o.implementationCostUsd / o.forecast.costUsd.expected)));
const kHrs = median(eligible.map((o) => Math.log(o.activeAgentHours / o.forecast.agentHours.expected)));
console.log(
  `C2 factors: tokens x${Math.exp(kTok).toFixed(4)} (/${(1 / Math.exp(kTok)).toFixed(2)}), ` +
    `cost x${Math.exp(kCost).toFixed(4)} (/${(1 / Math.exp(kCost)).toFixed(2)}), ` +
    `hours x${Math.exp(kHrs).toFixed(5)} (/${(1 / Math.exp(kHrs)).toFixed(1)})`,
);
const rH = median(eligible.map((o) => Math.log(o.activeAgentHours / o.humanEquivalentEffortHours)));
const tph = median(eligible.map((o) => Math.log(o.implementationTotalTokens / o.activeAgentHours)));
console.log(
  `C3: agentHours = humanHours x ${Math.exp(rH).toFixed(5)}; tokens/hour = ${Math.exp(tph).toExponential(4)}`,
);
const reqByType = new Map<string, number[]>();
for (const o of eligible) {
  const arr = reqByType.get(o.taskType) ?? [];
  arr.push(Math.log(o.implementerApiRequests));
  reqByType.set(o.taskType, arr);
}
for (const [t, arr] of reqByType) console.log(`C4 requests[${t}] = ${Math.exp(median(arr)).toFixed(2)}`);
const kCtxFull = median(
  eligible.map((o) => Math.log(o.implementationTotalTokens / (o.implementerApiRequests * mappedContextPerLoop(o)))),
);
const hpr = median(eligible.map((o) => Math.log(o.activeAgentHours / o.implementerApiRequests)));
console.log(
  `C4: k_ctx = ${Math.exp(kCtxFull).toFixed(4)} (tokens per request / mapped context); ` +
    `hours/request = ${Math.exp(hpr).toExponential(4)} (${(Math.exp(hpr) * 3600).toFixed(1)} s/request)`,
);
console.log(`derived cost rate (eligible): ${(rateAllEligible * 1e6).toFixed(4)} $/M tokens`);
console.log("");
console.log(
  "FAILURE BEHAVIOR: all 14 runs reached exitStatus=completed with acceptance passing; " +
    "P(failure) cannot be fit from this corpus and no candidate models it.",
);
