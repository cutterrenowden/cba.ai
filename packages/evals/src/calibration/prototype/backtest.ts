/**
 * Backtest + stress harness for the short-horizon prototype.
 *
 * Protocols follow scratch-c/fit-candidates-v3.ts (Agent C's round-3
 * conventions): LORO (leave-one-run-out), LOGO (leave-one-group-out; the
 * honest new-task case), LOREPO (leave-one-repo-out; the honest new-repo
 * case). Comparators C2d and C4 are ported from that script (credited), and
 * "production" reads the frozen forecast recorded in each corpus row.
 *
 * Everything here is deterministic and free: no network, no paid runs,
 * read-only on results/.
 */
import type { CorpusObservation, ForecastOptions } from "./short-horizon";
import {
  fitShortHorizon,
  predictFromFit,
  type Regime,
  type ShortHorizonForecast,
} from "./short-horizon";
import type { RawCorpusObservation } from "./corpus";

export type Metric = "tokens" | "costUsd" | "activeHours";
export const METRICS: Metric[] = ["tokens", "costUsd", "activeHours"];

export function actualOf(o: CorpusObservation, m: Metric): number {
  if (m === "tokens") return o.implementationTotalTokens;
  if (m === "costUsd") return o.implementationCostUsd;
  return o.activeAgentHours;
}

export function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// ---------------------------------------------------------------------------
// Folds (v3 conventions)
// ---------------------------------------------------------------------------

export interface Fold<T> {
  id: string;
  train: T[];
  test: T[];
}

export function loroFolds<T extends CorpusObservation>(runs: T[]): Array<Fold<T>> {
  return runs.map((o) => ({ id: `loro:${o.runId}`, train: runs.filter((x) => x !== o), test: [o] }));
}

export function logoFolds<T extends CorpusObservation>(runs: T[]): Array<Fold<T>> {
  const ids = [...new Set(runs.map((o) => o.taskId))];
  return ids.map((id) => ({
    id: `logo:${id}`,
    train: runs.filter((x) => x.taskId !== id),
    test: runs.filter((x) => x.taskId === id),
  }));
}

export function lorepoFolds<T extends CorpusObservation>(runs: T[]): Array<Fold<T>> {
  const repos = [...new Set(runs.map((o) => o.repositoryId))];
  return repos.map((r) => ({
    id: `lorepo:${r}`,
    train: runs.filter((x) => x.repositoryId !== r),
    test: runs.filter((x) => x.repositoryId === r),
  }));
}

// ---------------------------------------------------------------------------
// Candidates under test
// ---------------------------------------------------------------------------

export interface IntervalPrediction {
  point: number;
  lo: number;
  hi: number;
}

export type Predictor = (train: RawCorpusObservation[]) => (o: RawCorpusObservation) => Record<Metric, IntervalPrediction>;

/** The prototype itself. workChars taken from the held-out row's descriptors. */
export function prototypePredictor(regime: Regime, options: ForecastOptions = {}): Predictor {
  return (train) => {
    const fit = fitShortHorizon({ observations: train }, regime, options);
    return (o) => {
      const f: ShortHorizonForecast = predictFromFit(
        fit,
        {
          taskId: o.taskId,
          taskType: o.taskType,
          taskComplexity: o.taskComplexity,
          humanEquivalentEffortHours: o.humanEquivalentEffortHours,
        },
        options,
      );
      return {
        tokens: { point: f.tokens.p50, lo: f.tokens.optimistic, hi: f.tokens.pessimistic },
        costUsd: { point: f.costUsd.p50, lo: f.costUsd.optimistic, hi: f.costUsd.pessimistic },
        activeHours: {
          point: f.activeHours.p50,
          lo: f.activeHours.optimistic,
          hi: f.activeHours.pessimistic,
        },
      };
    };
  };
}

/** Production: the frozen forecast stored in the corpus row. Needs no fitting. */
export const productionPredictor: Predictor = (_train) => (o) => ({
  tokens: {
    point: o.forecast!.totalTokens.expected,
    lo: o.forecast!.totalTokens.optimistic,
    hi: o.forecast!.totalTokens.pessimistic,
  },
  costUsd: {
    point: o.forecast!.costUsd.expected,
    lo: o.forecast!.costUsd.optimistic,
    hi: o.forecast!.costUsd.pessimistic,
  },
  activeHours: {
    point: o.forecast!.agentHours.expected,
    lo: o.forecast!.agentHours.optimistic,
    hi: o.forecast!.agentHours.pessimistic,
  },
});

// --- C2d and C4, ported from scratch-c/fit-candidates-v3.ts (Agent C) -------

const Z90_TWOSIDED = 1.6449;
const RATE_UNCACHED_IN = 3;
const RATE_OUTPUT = 15;
const RATE_CACHE_READ = 0.3;
const RATE_CACHE_WRITE_5M = 3.75;

function sampleSd(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1));
}

function chainSigma(
  train: RawCorpusObservation[],
  point: (o: RawCorpusObservation, m: Metric) => number,
): Record<Metric, number> {
  const out = {} as Record<Metric, number>;
  for (const m of METRICS) {
    const s = sampleSd(train.map((o) => Math.log(actualOf(o, m)) - Math.log(point(o, m))));
    out[m] = Number.isFinite(s) ? s : 0.5;
  }
  return out;
}

function band(point: number, sigma: number): IntervalPrediction {
  return { point, lo: point * Math.exp(-Z90_TWOSIDED * sigma), hi: point * Math.exp(Z90_TWOSIDED * sigma) };
}

function effectiveRatePerToken(train: RawCorpusObservation[]): number {
  const med = (f: (o: RawCorpusObservation) => number) => median(train.map(f));
  const fU = med((o) => o.uncachedInputTokens / o.implementationTotalTokens);
  const fC = med((o) => o.cacheCreationTokens / o.implementationTotalTokens);
  const fR = med((o) => o.cacheReadTokens / o.implementationTotalTokens);
  const fO = med((o) => o.outputTokens / o.implementationTotalTokens);
  const sum = fU + fC + fR + fO;
  return (
    ((fU / sum) * RATE_UNCACHED_IN +
      (fC / sum) * RATE_CACHE_WRITE_5M +
      (fR / sum) * RATE_CACHE_READ +
      (fO / sum) * RATE_OUTPUT) /
    1e6
  );
}

/** C2d: global multiplicative factor on the frozen forecast; cost derived. */
export const c2dPredictor: Predictor = (train) => {
  const fkeys: Record<Metric, (o: RawCorpusObservation) => number> = {
    tokens: (o) => o.forecast!.totalTokens.expected,
    costUsd: (o) => o.forecast!.costUsd.expected,
    activeHours: (o) => o.forecast!.agentHours.expected,
  };
  const k = {} as Record<Metric, number>;
  for (const m of METRICS) {
    k[m] = median(train.map((o) => Math.log(actualOf(o, m)) - Math.log(fkeys[m](o))));
  }
  const rate = effectiveRatePerToken(train);
  const point = (o: RawCorpusObservation, m: Metric): number => {
    if (m === "costUsd") return fkeys.tokens(o) * Math.exp(k.tokens) * rate;
    return fkeys[m](o) * Math.exp(k[m]);
  };
  const sigma = chainSigma(train, point);
  return (o) => {
    const out = {} as Record<Metric, IntervalPrediction>;
    for (const m of METRICS) out[m] = band(point(o, m), sigma[m]);
    return out;
  };
};

// C4's repo-context mapping (the REJECTED candidate; kept as comparator).
const REFERENCE_LOC = 60_000;
const BASE_CONTEXT_TOKENS = 50_000;
const CONTEXT_SLOPE_PER_DECADE = 20_000;
const CONTEXT_FLOOR_TOKENS = 15_000;
const CONTEXT_CEIL_TOKENS = 200_000;
const MONOREPO_MULTIPLIER_MAX = 1.25;
const MONOREPO_SATURATION_PACKAGES = 20;

function mappedContextPerLoop(o: RawCorpusObservation): number {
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

/** C4: request/loop chain with the repo-size context mapping. */
export const c4Predictor: Predictor = (train) => {
  const byType = new Map<string, number[]>();
  for (const o of train) {
    const arr = byType.get(o.taskType) ?? [];
    arr.push(Math.log(o.implementerApiRequests));
    byType.set(o.taskType, arr);
  }
  const globalReq = median(train.map((o) => Math.log(o.implementerApiRequests)));
  const reqFor = (o: RawCorpusObservation): number => {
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
  const point = (o: RawCorpusObservation, m: Metric): number => {
    const req = reqFor(o);
    if (m === "activeHours") return req * Math.exp(hoursPerReq);
    const tokens = req * mappedContextPerLoop(o) * Math.exp(kCtx);
    if (m === "tokens") return tokens;
    return tokens * rate;
  };
  const sigma = chainSigma(train, point);
  return (o) => {
    const out = {} as Record<Metric, IntervalPrediction>;
    for (const m of METRICS) out[m] = band(point(o, m), sigma[m]);
    return out;
  };
};

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

export interface ScoreRow {
  runId: string;
  foldId: string;
  metric: Metric;
  point: number;
  lo: number;
  hi: number;
  actual: number;
  lnErr: number;
  covered: boolean;
}

export function scoreFolds(
  predictor: Predictor,
  folds: Array<Fold<RawCorpusObservation>>,
): ScoreRow[] {
  const rows: ScoreRow[] = [];
  for (const fold of folds) {
    const predict = predictor(fold.train);
    for (const o of fold.test) {
      const pred = predict(o);
      for (const m of METRICS) {
        const act = actualOf(o, m);
        const p = pred[m];
        rows.push({
          runId: o.runId,
          foldId: fold.id,
          metric: m,
          point: p.point,
          lo: p.lo,
          hi: p.hi,
          actual: act,
          lnErr: Math.log(p.point / act),
          covered: act >= p.lo && act <= p.hi,
        });
      }
    }
  }
  return rows;
}

export interface Summary {
  n: number;
  medAbsLnErr: number;
  maxAbsLnErr: number;
  coverage: number;
}

export function summarize(rows: ScoreRow[], m: Metric): Summary {
  const r = rows.filter((x) => x.metric === m);
  const abs = r.map((x) => Math.abs(x.lnErr));
  return {
    n: r.length,
    medAbsLnErr: median(abs),
    maxAbsLnErr: Math.max(...abs),
    coverage: r.filter((x) => x.covered).length,
  };
}

// ---------------------------------------------------------------------------
// Item-4: quantile calibration of the prototype's p50/expected/pessimistic
// ---------------------------------------------------------------------------

export interface QuantileCalibration {
  n: number;
  atOrBelowP50: number;
  atOrBelowExpected: number;
  atOrBelowPessimistic: number;
  aboveOptimistic: number;
  note: string;
}

/** LORO quantile calibration per metric on the given rows. */
export function quantileCalibration(
  regime: Regime,
  runs: RawCorpusObservation[],
  metric: Metric,
): QuantileCalibration {
  let p50 = 0;
  let exp_ = 0;
  let pess = 0;
  let opt = 0;
  const folds = loroFolds(runs);
  for (const fold of folds) {
    const fit = fitShortHorizon({ observations: fold.train }, regime);
    const o = fold.test[0];
    const f = predictFromFit(fit, {
      taskId: o.taskId,
      taskType: o.taskType,
      humanEquivalentEffortHours: o.humanEquivalentEffortHours,
    });
    const q = metric === "tokens" ? f.tokens : metric === "costUsd" ? f.costUsd : f.activeHours;
    const act = actualOf(o, metric);
    if (act <= q.p50) p50 += 1;
    if (act <= q.expected) exp_ += 1;
    if (act <= q.pessimistic) pess += 1;
    if (act >= q.optimistic) opt += 1;
  }
  return {
    n: runs.length,
    atOrBelowP50: p50,
    atOrBelowExpected: exp_,
    atOrBelowPessimistic: pess,
    aboveOptimistic: opt,
    note: `n=${runs.length}: binomial sd at p=0.5 is ~${Math.sqrt(runs.length * 0.25).toFixed(1)} runs — calibration is indicative, not conclusive`,
  };
}
