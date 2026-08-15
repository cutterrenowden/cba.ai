/**
 * Agent C — ROUND 3 EMPIRICAL CHALLENGE: revised candidate family (C6, C7)
 * evaluated in the round-1/2 harness, independently of the proposers' own
 * evaluations.
 *
 * New candidates on top of fit-candidates-v2.ts (C0-C5 unchanged, corpus-v2):
 *
 *   C6  "A-prime floor+budget" (Agent A round-2 Model A', corpus-level form):
 *         input  = N_pred x (C0_FLOOR + G_group)
 *         output = N_pred x omega_group
 *         tokens = input + output
 *       where C0_FLOOR = 39.6k (measured 39.2-40.1k in every run of both
 *       repos; regime constant, deployment-measurable from one request),
 *       G_group = task-group median of (inputTokens/N - C0_FLOOR)  [= B - delta
 *       in A's trajectory terms — derived from corpus identities, not raw
 *       trajectories], omega_group = task-group median of outputTokens/N,
 *       N_pred = task-group median of implementerApiRequests.
 *       For a group ABSENT from the fit set (the deployment / new-group case)
 *       all three fall back to the median of the fit set's group-level
 *       medians. Cost derived at E-verified list prices from predicted
 *       input/output split (cache-write share of input = train median).
 *       Hours variants:
 *         C6c: labeled constant = train geomean of activeAgentHours
 *         C6l: A's latency law, REFIT TRAIN-ONLY per fold (OLS
 *              apiSec = a*N + b*outputTokens on train totals) x train median
 *              overhead ratio (active/apiDuration).
 *
 *   C7  Agent D's round-2 revised chain. At corpus granularity its Path A is
 *       the SAME links and parameters as C6 (N_req task-group median, C0
 *       floor + B increment, output/turn, cost from categories x price
 *       identity, hours derived from N x latency) — this script implements it
 *       as C6l points + D's Path-B divergence gate on tokens intervals:
 *       Tokens_B = effort x median(active/effort) x median(tokens/active)
 *       (train-only); if |ln(A/B)| > ln(1.5) the tokens interval widens to
 *       the convex hull of the A and B bands. (Band threshold is D-unspec'd;
 *       1.5x is this script's stated benchmark choice; sensitivity printed.)
 *
 * Also prints:
 *   - Exact reproduction of A's [R4] LOGO transform check (params from other
 *     groups only, N = the run's ACTUAL N) — plus the forecast-mode variant
 *     (N predicted), which is the deployment case.
 *   - C6 interval coverage with NOISE-FLOOR bands (sigma = pooled
 *     within-group sd of train replicate groups) alongside chain-sigma bands.
 *
 * Run from packages/evals:  pnpm exec tsx scripts/scratch-c/fit-candidates-v3.ts
 * Deterministic, offline, free.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const CORPUS_PATH = join(HERE, "..", "..", "results", "calibration", "corpus-v2.json");

// ---------------------------------------------------------------------------
// Types and helpers (identical to v2)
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
  apiDurationHours: number;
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

const RATE_UNCACHED_IN = 3;
const RATE_OUTPUT = 15;
const RATE_CACHE_READ = 0.3;
const RATE_CACHE_WRITE_5M = 3.75;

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

// ---------------------------------------------------------------------------
// C0-C5 (verbatim from v2)
// ---------------------------------------------------------------------------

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

const fitProduction: CandidateFitter = (_train) => ({
  predict(o) {
    return {
      tokens: { point: o.forecast.totalTokens.expected, lo: o.forecast.totalTokens.optimistic, hi: o.forecast.totalTokens.pessimistic },
      costUsd: { point: o.forecast.costUsd.expected, lo: o.forecast.costUsd.optimistic, hi: o.forecast.costUsd.pessimistic },
      agentHours: { point: o.forecast.agentHours.expected, lo: o.forecast.agentHours.optimistic, hi: o.forecast.agentHours.pessimistic },
    };
  },
});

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

// ---------------------------------------------------------------------------
// C6 — A-prime floor+budget (and its internals, shared with C7)
// ---------------------------------------------------------------------------

/** Measured 39,243-40,064 in every run of both repos (A [R2], D [4]). */
const C0_FLOOR = 39_600;

function inputTokensOf(o: Obs): number {
  return o.uncachedInputTokens + o.cacheCreationTokens + o.cacheReadTokens;
}

interface GroupParams {
  nMed: number;
  gMed: number; // increment: input/N - C0_FLOOR  (= B - delta in A's terms)
  wMed: number; // omega: output/N
}

interface APrimeFit {
  paramsFor(o: Obs): { p: GroupParams; newGroup: boolean };
  rateInPerTok: number; // $ per input token from cache-write share at list prices
  hoursConst: number;
  latA: number; // s per request
  latB: number; // s per output token
  overhead: number; // active / apiDuration
  effortHoursMed: number; // active hours per human-effort hour (Path B)
  burnMed: number; // tokens per active hour (Path B)
}

function fitAPrimeParams(train: Obs[]): APrimeFit {
  const byGroup = new Map<string, Obs[]>();
  for (const o of train) {
    const arr = byGroup.get(o.taskId) ?? [];
    arr.push(o);
    byGroup.set(o.taskId, arr);
  }
  const groupParams = new Map<string, GroupParams>();
  for (const [id, runs] of byGroup) {
    groupParams.set(id, {
      nMed: median(runs.map((o) => o.implementerApiRequests)),
      gMed: median(runs.map((o) => inputTokensOf(o) / o.implementerApiRequests - C0_FLOOR)),
      wMed: median(runs.map((o) => o.outputTokens / o.implementerApiRequests)),
    });
  }
  // New-group (deployment) fallback: median of group-level medians, equal
  // group weight — the honest prior when the task group has never been seen.
  const fallback: GroupParams = {
    nMed: median([...groupParams.values()].map((p) => p.nMed)),
    gMed: median([...groupParams.values()].map((p) => p.gMed)),
    wMed: median([...groupParams.values()].map((p) => p.wMed)),
  };
  // Cost: cache-write share of the input side (uncached is <0.01% and priced
  // inside the rate as read-equivalent; documented simplification).
  const fCC = median(train.map((o) => o.cacheCreationTokens / inputTokensOf(o)));
  const rateInPerTok = (fCC * RATE_CACHE_WRITE_5M + (1 - fCC) * RATE_CACHE_READ) / 1e6;
  // Hours.
  const hoursConst = Math.exp(
    train.reduce((a, o) => a + Math.log(o.activeAgentHours), 0) / train.length,
  );
  // Latency law refit train-only: OLS through origin on two regressors,
  // apiSec = a*N + b*outputTokens  (normal equations, 2x2).
  let sNN = 0, sNO = 0, sOO = 0, sNY = 0, sOY = 0;
  for (const o of train) {
    const N = o.implementerApiRequests;
    const O = o.outputTokens;
    const Y = o.apiDurationHours * 3600;
    sNN += N * N; sNO += N * O; sOO += O * O; sNY += N * Y; sOY += O * Y;
  }
  const det = sNN * sOO - sNO * sNO;
  const latA = (sNY * sOO - sOY * sNO) / det;
  const latB = (sOY * sNN - sNY * sNO) / det;
  const overhead = median(train.map((o) => o.activeAgentHours / o.apiDurationHours));
  // Path B (D round 2): effort route, shares nothing with N_req.
  const effortHoursMed = median(train.map((o) => o.activeAgentHours / o.humanEquivalentEffortHours));
  const burnMed = median(train.map((o) => o.implementationTotalTokens / o.activeAgentHours));
  return {
    paramsFor(o: Obs) {
      const p = groupParams.get(o.taskId);
      return p ? { p, newGroup: false } : { p: fallback, newGroup: true };
    },
    rateInPerTok, hoursConst, latA, latB, overhead, effortHoursMed, burnMed,
  };
}

function aPrimePoint(fit: APrimeFit, o: Obs, m: Metric, hoursVariant: "const" | "latency"): number {
  const { p } = fit.paramsFor(o);
  const inputPred = p.nMed * (C0_FLOOR + p.gMed);
  const outputPred = p.nMed * p.wMed;
  if (m === "tokens") return inputPred + outputPred;
  if (m === "costUsd") return inputPred * fit.rateInPerTok + (outputPred * RATE_OUTPUT) / 1e6;
  if (hoursVariant === "const") return fit.hoursConst;
  return (fit.overhead * (fit.latA * p.nMed + fit.latB * outputPred)) / 3600;
}

function makeAPrimeFitter(hoursVariant: "const" | "latency"): CandidateFitter {
  return (train) => {
    const fit = fitAPrimeParams(train);
    const point = (o: Obs, m: Metric) => aPrimePoint(fit, o, m, hoursVariant);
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

// ---------------------------------------------------------------------------
// C7 — D's revised chain: C6l points + Path-B divergence gate on tokens
// ---------------------------------------------------------------------------

const GATE_THRESHOLD_LN = Math.log(1.5); // D leaves the band unspecified; stated benchmark choice.

const fitDChain: CandidateFitter = (train) => {
  const fit = fitAPrimeParams(train);
  const point = (o: Obs, m: Metric) => aPrimePoint(fit, o, m, "latency");
  const sigma = chainSigma(train, point);
  const sigmaB = (() => {
    const res = train.map((o) =>
      Math.log(o.implementationTotalTokens) -
      Math.log(o.humanEquivalentEffortHours * fit.effortHoursMed * fit.burnMed),
    );
    const s = sd(res);
    return Number.isFinite(s) ? s : 0.5;
  })();
  return {
    predict(o) {
      const out = {} as Record<Metric, Prediction>;
      for (const m of METRICS) out[m] = band(point(o, m), sigma[m]);
      // Divergence gate on tokens.
      const tokA = point(o, "tokens");
      const tokB = o.humanEquivalentEffortHours * fit.effortHoursMed * fit.burnMed;
      if (Math.abs(Math.log(tokA / tokB)) > GATE_THRESHOLD_LN) {
        const bandB = band(tokB, sigmaB);
        out.tokens = {
          point: tokA,
          lo: Math.min(out.tokens.lo, bandB.lo),
          hi: Math.max(out.tokens.hi, bandB.hi),
        };
      }
      return out;
    },
  };
};

const CANDIDATES: Array<{ id: string; name: string; fit: CandidateFitter }> = [
  { id: "C0", name: "no-feature null", fit: fitNull },
  { id: "C1", name: "production frozen forecast", fit: fitProduction },
  { id: "C2", name: "global factor, cost direct", fit: makeGlobalFitter(false) },
  { id: "C2d", name: "global factor, cost derived", fit: makeGlobalFitter(true) },
  { id: "C3", name: "hour-based", fit: fitHourBased },
  { id: "C4", name: "request/loop-based", fit: fitRequestBased },
  { id: "C5", name: "hybrid", fit: fitHybrid },
  { id: "C6c", name: "A-prime floor+budget, hours=const", fit: makeAPrimeFitter("const") },
  { id: "C6l", name: "A-prime floor+budget, hours=latency", fit: makeAPrimeFitter("latency") },
  { id: "C7", name: "D revised chain (C6l + PathB gate)", fit: fitDChain },
];

// ---------------------------------------------------------------------------
// Holdout machinery (identical to v2)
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
    coverage: r.filter((x) => x.covered).length,
  };
}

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

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const corpus = JSON.parse(readFileSync(CORPUS_PATH, "utf8")) as { observations: Obs[] };
const all = corpus.observations;
const eligible = all.filter((o) => o.confirmatoryEligible);
console.log(`corpus-v2: ${all.length} observations, ${eligible.length} confirmatory-eligible`);
console.log("");

// --- Full holdout table -------------------------------------------------------
function runTable(runs: Obs[], label: string) {
  console.log(`== ROUND-3 HOLDOUT TABLE: ${label} (n=${runs.length}) ==`);
  console.log("candidate | scheme | metric | med|lnErr| | max|lnErr| | med signed % | coverage");
  for (const cand of CANDIDATES) {
    for (const scheme of SCHEMES) {
      const rows = scoreHoldout(cand.fit, scheme.folds(runs));
      for (const m of METRICS) {
        const s = summarize(rows, m);
        console.log(
          `${cand.id} | ${scheme.id} | ${m} | ${s.medAbsLog.toFixed(3)} | ${s.maxAbsLog.toFixed(3)} | ${s.medSignedPct.toFixed(1)}% | ${s.coverage}/${s.n}`,
        );
      }
    }
  }
  console.log("");
}
runTable(eligible, "confirmatory-eligible (HEADLINE)");

// LOREPO direction detail for the new candidates + C2d reference
console.log("== LOREPO DIRECTION DETAIL (eligible; C2d / C4 / C6c / C6l / C7) ==");
for (const cand of CANDIDATES.filter((c) => ["C2d", "C4", "C6c", "C6l", "C7"].includes(c.id))) {
  for (const dir of lorepoFolds(eligible)) {
    const rows = scoreHoldout(cand.fit, [dir]);
    for (const m of METRICS) {
      const s = summarize(rows, m);
      console.log(
        `${cand.id} | fit!=${dir.test[0].repositoryId} -> ${dir.test[0].repositoryId} | ${m} | med=${s.medAbsLog.toFixed(3)} | max=${s.maxAbsLog.toFixed(3)} | cov=${s.coverage}/${s.n}`,
      );
    }
  }
}
console.log("");

// --- C6 vs C7 point-identity check -------------------------------------------
console.log("== C6l vs C7 POINT IDENTITY CHECK (LOGO folds, eligible) ==");
{
  let maxDelta = 0;
  for (const fold of logoFolds(eligible)) {
    const m6 = makeAPrimeFitter("latency")(fold.train);
    const m7 = fitDChain(fold.train);
    for (const o of fold.test) {
      for (const m of METRICS) {
        const d = Math.abs(Math.log(m6.predict(o)[m].point / m7.predict(o)[m].point));
        maxDelta = Math.max(maxDelta, d);
      }
    }
  }
  console.log(`max |ln(C6l/C7)| over all LOGO predictions and metrics: ${maxDelta.toExponential(2)} (0 => identical points; C7 differs only in tokens-interval gating)`);
}

// Gate activity: how often does D's divergence gate fire?
console.log("-- C7 gate activity (eligible LOGO/LOREPO folds) --");
for (const [schemeId, folds] of [["LOGO", logoFolds(eligible)], ["LOREPO", lorepoFolds(eligible)]] as const) {
  let fired = 0, total = 0;
  for (const fold of folds) {
    const fit = fitAPrimeParams(fold.train);
    for (const o of fold.test) {
      const tokA = aPrimePoint(fit, o, "tokens", "latency");
      const tokB = o.humanEquivalentEffortHours * fit.effortHoursMed * fit.burnMed;
      total += 1;
      if (Math.abs(Math.log(tokA / tokB)) > GATE_THRESHOLD_LN) fired += 1;
    }
  }
  console.log(`${schemeId}: gate fired on ${fired}/${total} runs (threshold 1.5x)`);
}
console.log("");

// --- A's [R4] reproduction: conditional-on-N vs forecast-mode ----------------
console.log("== AGENT A [R4] LOGO TRANSFORM CHECK — reproduction and deployment variant ==");
function aR4(runs: Obs[], label: string) {
  const ratiosCond: number[] = [];
  const ratiosFore: number[] = [];
  const perGroup: string[] = [];
  for (const fold of logoFolds(runs)) {
    const fit = fitAPrimeParams(fold.train);
    const { p } = fit.paramsFor(fold.test[0]); // held-out group => fallback params
    const condG: number[] = [];
    const foreG: number[] = [];
    for (const o of fold.test) {
      const predCond = o.implementerApiRequests * (C0_FLOOR + p.gMed + p.wMed);
      const predFore = p.nMed * (C0_FLOOR + p.gMed + p.wMed);
      condG.push(predCond / o.implementationTotalTokens);
      foreG.push(predFore / o.implementationTotalTokens);
    }
    ratiosCond.push(...condG);
    ratiosFore.push(...foreG);
    perGroup.push(
      `${fold.test[0].taskId}: cond ${Math.min(...condG).toFixed(2)}-${Math.max(...condG).toFixed(2)} | forecast ${Math.min(...foreG).toFixed(2)}-${Math.max(...foreG).toFixed(2)} (N_pred=${p.nMed})`,
    );
  }
  const medAbs = (rs: number[]) => median(rs.map((r) => Math.abs(Math.log(r))));
  console.log(`${label}:`);
  for (const line of perGroup) console.log(`  ${line}`);
  console.log(
    `  CONDITIONAL on actual N (A's protocol): ratio range ${Math.min(...ratiosCond).toFixed(2)}-${Math.max(...ratiosCond).toFixed(2)}, median |lnErr| ${medAbs(ratiosCond).toFixed(3)}`,
  );
  console.log(
    `  FORECAST MODE (N = out-of-group median; deployment case): ratio range ${Math.min(...ratiosFore).toFixed(2)}-${Math.max(...ratiosFore).toFixed(2)}, median |lnErr| ${medAbs(ratiosFore).toFixed(3)}`,
  );
}
aR4(all, "all 14 (A's basis)");
aR4(eligible, "eligible 12 (headline basis)");
console.log("");

// --- C6 coverage with noise-floor bands --------------------------------------
console.log("== C6 INTERVAL COVERAGE WITH NOISE-FLOOR BANDS (eligible) ==");
function noiseFloorSigma(train: Obs[]): Record<Metric, number> {
  const byGroup = new Map<string, Obs[]>();
  for (const o of train) {
    const arr = byGroup.get(o.taskId) ?? [];
    arr.push(o);
    byGroup.set(o.taskId, arr);
  }
  const out = {} as Record<Metric, number>;
  for (const m of METRICS) {
    const parts: Array<{ s: number; df: number }> = [];
    for (const runs of byGroup.values()) {
      if (runs.length >= 2) {
        parts.push({ s: sd(runs.map((o) => Math.log(actual(o, m)))), df: runs.length - 1 });
      }
    }
    out[m] =
      parts.length > 0
        ? Math.sqrt(parts.reduce((a, p) => a + p.df * p.s * p.s, 0) / parts.reduce((a, p) => a + p.df, 0))
        : 0.3;
  }
  return out;
}
for (const [schemeId, folds] of [
  ["LORO", loroFolds(eligible)],
  ["LOGO", logoFolds(eligible)],
  ["LOREPO", lorepoFolds(eligible)],
] as const) {
  for (const variant of ["const", "latency"] as const) {
    const cov = { tokens: 0, costUsd: 0, agentHours: 0 } as Record<Metric, number>;
    let n = 0;
    for (const fold of folds) {
      const fit = fitAPrimeParams(fold.train);
      const nf = noiseFloorSigma(fold.train);
      for (const o of fold.test) {
        n += 1;
        for (const m of METRICS) {
          const p = aPrimePoint(fit, o, m, variant);
          const lo = p * Math.exp(-Z90 * nf[m]);
          const hi = p * Math.exp(Z90 * nf[m]);
          const act = actual(o, m);
          if (act >= lo && act <= hi) cov[m] += 1;
        }
      }
    }
    console.log(
      `C6${variant === "const" ? "c" : "l"} | ${schemeId} | noise-floor bands: tokens ${cov.tokens}/${n}, cost ${cov.costUsd}/${n}, hours ${cov.agentHours}/${n}`,
    );
  }
}
console.log(
  "(Noise-floor bands assume the model reproduces each group's true mean; under LOGO the point misses by the new-group error, so under-coverage there measures exactly that gap.)",
);
console.log("");

// --- Full-set fitted parameters ----------------------------------------------
console.log("== C6/C7 FULL-SET PARAMETERS (eligible 12; descriptive) ==");
{
  const fit = fitAPrimeParams(eligible);
  const byGroup = new Map<string, Obs[]>();
  for (const o of eligible) {
    const arr = byGroup.get(o.taskId) ?? [];
    arr.push(o);
    byGroup.set(o.taskId, arr);
  }
  for (const [id, runs] of byGroup) {
    const nMed = median(runs.map((o) => o.implementerApiRequests));
    const gMed = median(runs.map((o) => inputTokensOf(o) / o.implementerApiRequests - C0_FLOOR));
    const wMed = median(runs.map((o) => o.outputTokens / o.implementerApiRequests));
    console.log(
      `${id}: N_med=${nMed} G(increment)=${gMed.toFixed(0)} omega(out/req)=${wMed.toFixed(0)}`,
    );
  }
  console.log(
    `C0_FLOOR=${C0_FLOOR} (constant); input rate=$${(fit.rateInPerTok * 1e6).toFixed(4)}/M; ` +
      `hoursConst=${fit.hoursConst.toFixed(4)} h; latency fit a=${fit.latA.toFixed(2)} s/req b=${(1 / fit.latB).toFixed(0)} tok/s; overhead=${fit.overhead.toFixed(3)}; ` +
      `PathB: h/effH=${fit.effortHoursMed.toFixed(4)}, burn=${(fit.burnMed / 1e6).toFixed(1)}M/h => ${(fit.effortHoursMed * fit.burnMed / 1000).toFixed(0)}k tok/effort-h`,
  );
}
