/**
 * SHORT-HORIZON PROTOTYPE — floor+budget request-chain forecaster (Model A′).
 *
 * ISOLATED EXPERIMENTAL MODULE. Not wired into production: nothing under
 * packages/core imports this, and this imports nothing from production plan
 * paths. It exists so the calibration loop's recommended short-horizon
 * architecture (consolidated report §9) can be exercised, backtested and
 * attacked as running code instead of prose.
 *
 * Provenance:
 *   - Model structure: round2/agent-A-revision.md (Model A′: input tokens =
 *     (C_floor + B)·N − D, linear in N; quadratic withdrawn).
 *   - Corpus-level parameter form: scratch-c/fit-candidates-v3.ts C6
 *     (G = input/N − C0_FLOOR collapses B and the ramp deficit D into one
 *     per-request increment — the identity input = N·(C0+G)).
 *   - Pricing: E round-1 Ruling 1 (recorded costs reproduce from composition
 *     at list rates to ≤$0.0014; the price table is therefore an INPUT, not
 *     a fitted quantity).
 *   - Dual-path divergence gate: agent D round 2 / C7 (threshold 1.5×).
 *
 * Everything is fit from the corpus passed in as `corpusRef` — no constant in
 * this file besides the harness floor default and the pricing snapshot is a
 * magic number. All quantile math is analytic and deterministic; the seeded
 * Monte-Carlo helper exists only to cross-check the analytic quantiles in
 * tests.
 *
 * HONEST LIMITS (carried from the loop, do not delete):
 *   - Corpus support: N ∈ [7,18], 2 repos, 4 task groups, one regime
 *     (claude-sonnet-5 / claude-code 2.1.226–232), 14/14 successful runs.
 *   - Intervals are SUCCESS-CONDITIONAL. A failed run is priced by
 *     pSuccess, not by the token interval.
 *   - Hours out-of-group skill is contested (E round-3: one-fold-driven,
 *     p≈0.31); both hour variants are emitted and labeled.
 */
import { mulberry32, normal } from "../../rng";

// ---------------------------------------------------------------------------
// Corpus row (corpus-v2 shape; outputTokens is the FINALIZED rollup column)
// ---------------------------------------------------------------------------

export interface CorpusObservation {
  runId: string;
  confirmatoryEligible: boolean;
  repositoryId: string;
  taskId: string;
  taskType: string;
  taskComplexity: string;
  humanEquivalentEffortHours: number;
  modelId: string;
  taskCompleted: boolean;
  completedScopeFraction: number;
  acceptanceAllPassed: boolean;
  exitStatus: string;
  implementerApiRequests: number;
  activeAgentHours: number;
  apiDurationHours: number;
  uncachedInputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  implementationTotalTokens: number;
  implementationCostUsd: number;
  forecast?: {
    totalTokens: { optimistic: number; expected: number; pessimistic: number };
    costUsd: { optimistic: number; expected: number; pessimistic: number };
    agentHours: { optimistic: number; expected: number; pessimistic: number };
  };
}

export interface CorpusRef {
  corpusVersion?: string;
  observations: CorpusObservation[];
}

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

/** Versioned pricing snapshot — an explicit input, never fitted. */
export interface PricingSnapshot {
  id: string;
  currency: "USD";
  ratesUsdPerMTok: {
    uncachedInput: number;
    cacheWrite5m: number;
    cacheRead: number;
    output: number;
  };
}

/**
 * List rates verified against the corpus by E's round-1 Ruling 1: the implied
 * OLS vector is (2.994, 3.766, 0.301, 14.997) and every recorded cost
 * reproduces from this table to ≤ $0.0014.
 */
export const LIST_PRICING_2026_08: PricingSnapshot = {
  id: "anthropic-list-2026-08-sonnet-5",
  currency: "USD",
  ratesUsdPerMTok: { uncachedInput: 3, cacheWrite5m: 3.75, cacheRead: 0.3, output: 15 },
};

export interface Regime {
  regimeId: string;
  /** Corpus rows are filtered to this model id; a regime never borrows another regime's runs. */
  modelId: string;
  /**
   * First-request harness context floor, tokens. Measured 39,243–40,064 in
   * every run of both repos (regime constant; deployment-measurable from one
   * request).
   */
  c0FloorTokens: number;
  pricing: PricingSnapshot;
}

export const SONNET5_CLAUDE_CODE_REGIME: Regime = {
  regimeId: "claude-sonnet-5/claude-code-2.1.x",
  modelId: "claude-sonnet-5",
  c0FloorTokens: 39_600,
  pricing: LIST_PRICING_2026_08,
};

export interface WorkCharacteristics {
  /** Exact measured task group, when re-running a known task. */
  taskId?: string;
  taskType?: string;
  taskComplexity?: string;
  /**
   * ORDINAL prior only. The corpus contradicts effort-hours as a scaling
   * driver (round2/agent-A-revision.md §A3, Exp-4 closed findings); this
   * number never multiplies anything. It is used for the Path-B divergence
   * anchor and the domain gate.
   */
  humanEquivalentEffortHours?: number;
  acceptanceCriteriaCount?: number;
  backlogItemCount?: number;
}

export interface ForecastOptions {
  /** Default true: fit only confirmatory-eligible rows. */
  eligibleOnly?: boolean;
  /** Divergence gate threshold as a ratio (default 1.5, D/C7 convention). */
  gateRatio?: number;
  /**
   * Default FALSE. When true, an unmatched taskId falls back to task-TYPE
   * medians before the global prior. Tested and rejected as the default:
   * with 2 repos the type medians carry the OTHER repo's exploration budget,
   * and LOGO tokens degrade from 0.19 to 0.42 med|lnErr| (see the prototype
   * report). Kept as an option so the finding stays reproducible.
   */
  useTypeResolution?: boolean;
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

/**
 * Quantile convention (uncertainty prototype, backlog item 4):
 *   optimistic  = P5      pessimistic = P95      p50 = median
 *   expected    = lognormal mean = p50·exp(σ²/2)
 * P95 rather than P90 because the Exp-4 identical-task spread (533,380 vs a
 * 372k center) sits at z ≈ +1.5: a P90 band would EXCLUDE a measured,
 * ordinary replicate, violating "a messy successful run stays inside".
 */
export interface QuantileSet {
  optimistic: number;
  p50: number;
  expected: number;
  pessimistic: number;
  /** Predictive log-sd behind the quantiles (already includes 1+1/k widening). */
  sigmaLn: number;
}

export interface LedgerRow {
  link: string;
  value: number;
  unit: string;
  source: string;
  note?: string;
}

export type ResolutionMode = "group" | "type" | "prior";

/**
 * Decomposition of a metric's predictive width for consumers that carry
 * shared factors themselves (the item-distribution contract):
 *
 *  - `idioLn`: TRUE idiosyncratic run-to-run width (within-group sd).
 *    Diversifies across items; the only component that belongs in a
 *    per-item sigmaIdio.
 *  - `estimationLn`: estimation error of the group center (within·√(1/k),
 *    group mode). SHARED by every item forecast from the same group
 *    parameter — correlated across items, must NOT √n-diversify
 *    (E overnight code review, stream A fix).
 *  - `placementLn`: task-placement width. Group mode: 0 (resolved into
 *    the center by the task's own measured median). Prior mode:
 *    between·√(1+1/g) — shared-carried; its own √(1/g) estimation part is
 *    folded in here since both route to the same shared factors.
 *
 * Invariant: sigmaLn² == idioLn² + estimationLn² + placementLn².
 */
export interface SigmaComponents {
  idioLn: number;
  estimationLn: number;
  placementLn: number;
  placementCarrier: "resolved-in-center" | "shared-factor";
}

export interface ShortHorizonForecast {
  regimeId: string;
  pricingId: string;
  basis: {
    mode: ResolutionMode;
    matchedTaskId?: string;
    matchedTaskType?: string;
    trainRuns: number;
    trainGroups: number;
    eligibleOnly: boolean;
    corpusVersion?: string;
  };
  tokens: QuantileSet;
  costUsd: QuantileSet;
  /** Primary hours output = latency-law variant (labeled, contested out-of-group). */
  activeHours: QuantileSet;
  /** Width decomposition per metric (for shared-factor-carrying consumers). */
  sigmaComponents: {
    tokens: SigmaComponents;
    costUsd: SigmaComponents;
    activeHours: SigmaComponents;
  };
  hoursVariants: {
    latencyLaw: QuantileSet;
    /** Train geomean of activeAgentHours — the E-preferred fallback. */
    labeledConstant: QuantileSet;
  };
  pSuccess: {
    observedSuccesses: number;
    observedFailures: number;
    /** Rule-of-three 95% upper bound on per-run hard-failure probability. */
    failureProbUpperBound95: number;
    /** Expected completedScopeFraction (group median where matched). */
    scopeExpectation: number;
    successConditionalIntervals: true;
    note: string;
  };
  divergence: {
    pathATokens: number;
    pathBTokens: number | null;
    lnRatio: number | null;
    gateThresholdLn: number;
    fired: boolean;
    note: string;
  };
  ledger: LedgerRow[];
  domainWarnings: string[];
}

// ---------------------------------------------------------------------------
// Small stats helpers (median/geomean/sd conventions match scratch-c)
// ---------------------------------------------------------------------------

function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function sampleSd(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1));
}

const Z95 = 1.6449; // one-sided P5/P95

// ---------------------------------------------------------------------------
// Fitting
// ---------------------------------------------------------------------------

interface GroupParams {
  taskId: string;
  taskType: string;
  runs: number;
  nMed: number;
  /** Per-request input increment above the floor: input/N − C0. */
  gMed: number;
  /** Output tokens per request. */
  wMed: number;
  scopeMed: number;
  tokensGeomean: number;
}

interface MetricSigmas {
  /** Pooled within-group log-sd (replicate stochasticity). */
  within: number;
  /** Log-sd of group centers (task-placement uncertainty). */
  between: number;
  withinDf: number;
  groups: number;
}

export interface FittedShortHorizon {
  regime: Regime;
  eligibleOnly: boolean;
  corpusVersion?: string;
  train: CorpusObservation[];
  groups: Map<string, GroupParams>;
  fallback: { nMed: number; gMed: number; wMed: number };
  sig: { tokens: MetricSigmas; costUsd: MetricSigmas; activeHours: MetricSigmas; nReq: MetricSigmas };
  cacheWriteShareOfInput: number;
  latencyA: number; // s per request
  latencyB: number; // s per output token
  overheadRatio: number; // activeHours / apiDurationHours
  hoursConstGeomean: number;
  pathB: { activePerEffortHour: number; tokensPerActiveHour: number };
  successes: number;
  failures: number;
}

function inputTokensOf(o: CorpusObservation): number {
  return o.uncachedInputTokens + o.cacheCreationTokens + o.cacheReadTokens;
}

function actualOf(o: CorpusObservation, m: "tokens" | "costUsd" | "activeHours"): number {
  if (m === "tokens") return o.implementationTotalTokens;
  if (m === "costUsd") return o.implementationCostUsd;
  return o.activeAgentHours;
}

function pooledSigmas(
  byGroup: Map<string, CorpusObservation[]>,
  value: (o: CorpusObservation) => number,
): MetricSigmas {
  let ss = 0;
  let df = 0;
  const centers: number[] = [];
  for (const runs of byGroup.values()) {
    const logs = runs.map((o) => Math.log(value(o)));
    centers.push(logs.reduce((a, b) => a + b, 0) / logs.length);
    if (runs.length >= 2) {
      const s = sampleSd(logs);
      ss += s * s * (runs.length - 1);
      df += runs.length - 1;
    }
  }
  const within = df > 0 ? Math.sqrt(ss / df) : 0.3;
  const between = centers.length >= 2 ? sampleSd(centers) : 0.42; // loop's between-group fallback
  return { within, between, withinDf: df, groups: byGroup.size };
}

/**
 * Fit every model parameter from a corpus slice. Exported so the backtest can
 * fit on holdout folds; `forecast()` is fit+predict in one call.
 */
export function fitShortHorizon(
  corpusRef: CorpusRef,
  regime: Regime,
  options: ForecastOptions = {},
): FittedShortHorizon {
  const eligibleOnly = options.eligibleOnly ?? true;
  const train = corpusRef.observations.filter(
    (o) => o.modelId === regime.modelId && (!eligibleOnly || o.confirmatoryEligible),
  );
  if (train.length === 0) {
    throw new Error(
      `short-horizon: no corpus rows for regime model '${regime.modelId}' (eligibleOnly=${eligibleOnly})`,
    );
  }
  const byGroup = new Map<string, CorpusObservation[]>();
  for (const o of train) {
    const arr = byGroup.get(o.taskId) ?? [];
    arr.push(o);
    byGroup.set(o.taskId, arr);
  }
  const groups = new Map<string, GroupParams>();
  for (const [taskId, runs] of byGroup) {
    groups.set(taskId, {
      taskId,
      taskType: runs[0].taskType,
      runs: runs.length,
      nMed: median(runs.map((o) => o.implementerApiRequests)),
      gMed: median(runs.map((o) => inputTokensOf(o) / o.implementerApiRequests - regime.c0FloorTokens)),
      wMed: median(runs.map((o) => o.outputTokens / o.implementerApiRequests)),
      scopeMed: median(runs.map((o) => o.completedScopeFraction)),
      tokensGeomean: Math.exp(
        runs.reduce((a, o) => a + Math.log(o.implementationTotalTokens), 0) / runs.length,
      ),
    });
  }
  const gp = [...groups.values()];
  const fallback = {
    nMed: median(gp.map((p) => p.nMed)),
    gMed: median(gp.map((p) => p.gMed)),
    wMed: median(gp.map((p) => p.wMed)),
  };
  const sig = {
    tokens: pooledSigmas(byGroup, (o) => o.implementationTotalTokens),
    costUsd: pooledSigmas(byGroup, (o) => o.implementationCostUsd),
    activeHours: pooledSigmas(byGroup, (o) => o.activeAgentHours),
    nReq: pooledSigmas(byGroup, (o) => o.implementerApiRequests),
  };
  const cacheWriteShareOfInput = median(train.map((o) => o.cacheCreationTokens / inputTokensOf(o)));
  // Latency law, train-only, through origin in run-total space:
  // apiSeconds = a·N + b·outputTokens  (round-2 [R5]: no shared divisor).
  let sNN = 0, sNO = 0, sOO = 0, sNY = 0, sOY = 0;
  for (const o of train) {
    const N = o.implementerApiRequests;
    const O = o.outputTokens;
    const Y = o.apiDurationHours * 3600;
    sNN += N * N; sNO += N * O; sOO += O * O; sNY += N * Y; sOY += O * Y;
  }
  const det = sNN * sOO - sNO * sNO;
  const latencyA = (sNY * sOO - sOY * sNO) / det;
  const latencyB = (sOY * sNN - sNY * sNO) / det;
  const overheadRatio = median(train.map((o) => o.activeAgentHours / o.apiDurationHours));
  const hoursConstGeomean = Math.exp(
    train.reduce((a, o) => a + Math.log(o.activeAgentHours), 0) / train.length,
  );
  const withEffort = train.filter((o) => o.humanEquivalentEffortHours > 0);
  const pathB = {
    activePerEffortHour: median(withEffort.map((o) => o.activeAgentHours / o.humanEquivalentEffortHours)),
    tokensPerActiveHour: median(train.map((o) => o.implementationTotalTokens / o.activeAgentHours)),
  };
  const successes = train.filter((o) => o.exitStatus === "completed" && o.acceptanceAllPassed).length;
  return {
    regime,
    eligibleOnly,
    corpusVersion: corpusRef.corpusVersion,
    train,
    groups,
    fallback,
    sig,
    cacheWriteShareOfInput,
    latencyA,
    latencyB,
    overheadRatio,
    hoursConstGeomean,
    pathB,
    successes,
    failures: train.length - successes,
  };
}

// ---------------------------------------------------------------------------
// Prediction
// ---------------------------------------------------------------------------

interface Resolved {
  mode: ResolutionMode;
  matchedTaskId?: string;
  matchedTaskType?: string;
  nMed: number;
  gMed: number;
  wMed: number;
  scopeMed: number;
  /** Replicates behind the center estimate (for the 1+1/k predictive widening). */
  k: number;
}

function resolve(
  fit: FittedShortHorizon,
  work: WorkCharacteristics,
  useTypeResolution: boolean,
): Resolved {
  if (work.taskId && fit.groups.has(work.taskId)) {
    const p = fit.groups.get(work.taskId)!;
    return { mode: "group", matchedTaskId: p.taskId, matchedTaskType: p.taskType, nMed: p.nMed, gMed: p.gMed, wMed: p.wMed, scopeMed: p.scopeMed, k: p.runs };
  }
  if (useTypeResolution && work.taskType) {
    const same = [...fit.groups.values()].filter((p) => p.taskType === work.taskType);
    if (same.length > 0) {
      return {
        mode: "type",
        matchedTaskType: work.taskType,
        nMed: median(same.map((p) => p.nMed)),
        gMed: median(same.map((p) => p.gMed)),
        wMed: median(same.map((p) => p.wMed)),
        scopeMed: median(same.map((p) => p.scopeMed)),
        k: same.length,
      };
    }
  }
  // Ordinal-effort prior: the honest global prior. Effort/complexity select
  // NOTHING numeric here — the corpus showed no scaling signal (A3 restated).
  return {
    mode: "prior",
    nMed: fit.fallback.nMed,
    gMed: fit.fallback.gMed,
    wMed: fit.fallback.wMed,
    scopeMed: median([...fit.groups.values()].map((p) => p.scopeMed)),
    k: fit.groups.size,
  };
}

/**
 * Predictive log-sd for one metric under a resolution mode.
 *   group: within·sqrt(1 + 1/k)             (new draw around a k-rep center)
 *   type/prior: sqrt(within² + between²·(1 + 1/g))  (placement + replicate)
 */
function predictiveSigma(s: MetricSigmas, mode: ResolutionMode, k: number): number {
  if (mode === "group") return s.within * Math.sqrt(1 + 1 / Math.max(1, k));
  return Math.sqrt(s.within ** 2 + s.between ** 2 * (1 + 1 / Math.max(1, k)));
}

function quantiles(p50: number, sigmaLn: number): QuantileSet {
  return {
    optimistic: p50 * Math.exp(-Z95 * sigmaLn),
    p50,
    expected: p50 * Math.exp((sigmaLn * sigmaLn) / 2),
    pessimistic: p50 * Math.exp(Z95 * sigmaLn),
    sigmaLn,
  };
}

export function forecast(
  work: WorkCharacteristics,
  regime: Regime,
  corpusRef: CorpusRef,
  options: ForecastOptions = {},
): ShortHorizonForecast {
  const fit = fitShortHorizon(corpusRef, regime, options);
  return predictFromFit(fit, work, options);
}

/** Predict from an existing fit (the backtest path; forecast() = fit + this). */
export function predictFromFit(
  fit: FittedShortHorizon,
  work: WorkCharacteristics,
  options: ForecastOptions = {},
): ShortHorizonForecast {
  const r = resolve(fit, work, options.useTypeResolution ?? false);
  const C0 = fit.regime.c0FloorTokens;
  const rates = fit.regime.pricing.ratesUsdPerMTok;

  // --- Path A points (the request chain) ---------------------------------
  const inputPerReq = C0 + r.gMed;
  const inputTok = r.nMed * inputPerReq;
  const outputTok = r.nMed * r.wMed;
  const tokensP50 = inputTok + outputTok;
  const inputRatePerTok =
    (fit.cacheWriteShareOfInput * rates.cacheWrite5m +
      (1 - fit.cacheWriteShareOfInput) * rates.cacheRead) /
    1e6;
  const costP50 = inputTok * inputRatePerTok + (outputTok * rates.output) / 1e6;
  const apiSeconds = fit.latencyA * r.nMed + fit.latencyB * outputTok;
  const hoursLatencyP50 = (fit.overheadRatio * apiSeconds) / 3600;

  // --- Uncertainty -------------------------------------------------------
  const sigTok = predictiveSigma(fit.sig.tokens, r.mode, r.k);
  const sigCost = predictiveSigma(fit.sig.costUsd, r.mode, r.k);
  const sigHrs = predictiveSigma(fit.sig.activeHours, r.mode, r.k);
  const components = (s: MetricSigmas): SigmaComponents =>
    r.mode === "group"
      ? {
          idioLn: s.within,
          estimationLn: s.within * Math.sqrt(1 / Math.max(1, r.k)),
          placementLn: 0,
          placementCarrier: "resolved-in-center",
        }
      : {
          idioLn: s.within,
          estimationLn: 0, // folded into placementLn (same shared carrier)
          placementLn: s.between * Math.sqrt(1 + 1 / Math.max(1, r.k)),
          placementCarrier: "shared-factor",
        };
  const tokens = quantiles(tokensP50, sigTok);
  const costUsd = quantiles(costP50, sigCost);
  const latencyLaw = quantiles(hoursLatencyP50, sigHrs);
  const labeledConstant = quantiles(fit.hoursConstGeomean, sigHrs);

  // --- Path B (effort × burn) and the divergence gate --------------------
  const gateRatio = options.gateRatio ?? 1.5;
  const gateThresholdLn = Math.log(gateRatio);
  const effort = work.humanEquivalentEffortHours;
  let pathBTokens: number | null = null;
  let lnRatio: number | null = null;
  let fired = false;
  if (typeof effort === "number" && effort > 0) {
    pathBTokens = effort * fit.pathB.activePerEffortHour * fit.pathB.tokensPerActiveHour;
    lnRatio = Math.log(tokensP50 / pathBTokens);
    fired = Math.abs(lnRatio) > gateThresholdLn;
    if (fired) {
      // Widen tokens (and derived cost) to the hull of the two routes'
      // bands; the POINT stays on Path A — the gate is a warning, not an
      // average (D round 2).
      const sigB = Math.sqrt(fit.sig.tokens.within ** 2 + fit.sig.tokens.between ** 2);
      const bLo = pathBTokens * Math.exp(-Z95 * sigB);
      const bHi = pathBTokens * Math.exp(Z95 * sigB);
      tokens.optimistic = Math.min(tokens.optimistic, bLo);
      tokens.pessimistic = Math.max(tokens.pessimistic, bHi);
      const costScaleLo = tokens.optimistic / tokensP50;
      const costScaleHi = tokens.pessimistic / tokensP50;
      costUsd.optimistic = Math.min(costUsd.optimistic, costP50 * costScaleLo);
      costUsd.pessimistic = Math.max(costUsd.pessimistic, costP50 * costScaleHi);
    }
  }

  // --- Domain gate -------------------------------------------------------
  const domainWarnings: string[] = [];
  const effs = fit.train.map((o) => o.humanEquivalentEffortHours);
  if (typeof effort === "number" && (effort < Math.min(...effs) || effort > Math.max(...effs))) {
    domainWarnings.push(
      `effort ${effort}h outside measured band [${Math.min(...effs)}, ${Math.max(...effs)}]h — all quantities are extrapolation`,
    );
  }
  if (r.mode === "prior") {
    domainWarnings.push(
      "no task-group or task-type match in corpus: global prior in use; bands include between-group placement variance",
    );
  }
  const nMax = Math.max(...fit.train.map((o) => o.implementerApiRequests));
  if (r.nMed > nMax) {
    domainWarnings.push(`predicted N=${r.nMed} exceeds measured max ${nMax} — linear extrapolation unmeasured`);
  }

  // --- P(success) --------------------------------------------------------
  const n = fit.train.length;
  const pSuccess = {
    observedSuccesses: fit.successes,
    observedFailures: fit.failures,
    failureProbUpperBound95: fit.failures === 0 ? 3 / n : Math.min(1, (fit.failures + 3) / n),
    scopeExpectation: r.scopeMed,
    successConditionalIntervals: true as const,
    note:
      fit.failures === 0
        ? `no hard failure observed in n=${n}; rule-of-three bound only — no lower bound on reliability is claimed`
        : `observed failure rate ${fit.failures}/${n}`,
  };

  // --- Ledger ------------------------------------------------------------
  const src = r.mode === "group" ? `group:${r.matchedTaskId}` : r.mode === "type" ? `type:${r.matchedTaskType}` : "prior:global";
  const ledger: LedgerRow[] = [
    { link: "N_req", value: r.nMed, unit: "requests", source: src, note: `sigmaLn(N) within=${fit.sig.nReq.within.toFixed(3)}` },
    { link: "context_floor_C0", value: C0, unit: "tokens/request", source: `regime:${fit.regime.regimeId}`, note: "harness floor; repo-invariant in corpus" },
    { link: "budget_increment_G", value: r.gMed, unit: "tokens/request", source: src, note: "input/N − C0; collapses exploration budget minus ramp deficit" },
    { link: "output_omega", value: r.wMed, unit: "tokens/request", source: src },
    { link: "input_tokens", value: inputTok, unit: "tokens", source: "N·(C0+G)" },
    { link: "output_tokens", value: outputTok, unit: "tokens", source: "N·omega" },
    { link: "cache_write_share_of_input", value: fit.cacheWriteShareOfInput, unit: "fraction", source: "train median" },
    { link: "input_rate", value: inputRatePerTok * 1e6, unit: "USD/Mtok", source: fit.regime.pricing.id },
    { link: "output_rate", value: rates.output, unit: "USD/Mtok", source: fit.regime.pricing.id },
    { link: "latency_a", value: fit.latencyA, unit: "s/request", source: "train OLS (totals, no shared divisor)" },
    { link: "latency_b", value: fit.latencyB, unit: "s/output-token", source: "train OLS", note: `${(1 / fit.latencyB).toFixed(0)} tok/s` },
    { link: "overhead_ratio", value: fit.overheadRatio, unit: "active/api", source: "train median" },
    { link: "hours_labeled_constant", value: fit.hoursConstGeomean, unit: "hours", source: "train geomean", note: "E-preferred fallback; out-of-group latency skill contested" },
    { link: "pathB_active_per_effort_hour", value: fit.pathB.activePerEffortHour, unit: "h/h", source: "train median", note: "divergence anchor ONLY — never a driver" },
    { link: "pathB_tokens_per_active_hour", value: fit.pathB.tokensPerActiveHour, unit: "tokens/h", source: "train median" },
  ];

  return {
    regimeId: fit.regime.regimeId,
    pricingId: fit.regime.pricing.id,
    basis: {
      mode: r.mode,
      matchedTaskId: r.matchedTaskId,
      matchedTaskType: r.matchedTaskType,
      trainRuns: fit.train.length,
      trainGroups: fit.groups.size,
      eligibleOnly: fit.eligibleOnly,
      corpusVersion: fit.corpusVersion,
    },
    tokens,
    costUsd,
    activeHours: latencyLaw,
    sigmaComponents: {
      tokens: components(fit.sig.tokens),
      costUsd: components(fit.sig.costUsd),
      activeHours: components(fit.sig.activeHours),
    },
    hoursVariants: { latencyLaw, labeledConstant },
    pSuccess,
    divergence: {
      pathATokens: tokensP50,
      pathBTokens,
      lnRatio,
      gateThresholdLn,
      fired,
      note: fired
        ? "routes disagree beyond gate: interval widened to hull of both bands (point stays on Path A)"
        : "routes agree within gate (or no effort estimate supplied)",
    },
    ledger,
    domainWarnings,
  };
}

// ---------------------------------------------------------------------------
// Seeded Monte-Carlo cross-check (tests only; the API above is analytic)
// ---------------------------------------------------------------------------

/**
 * Draw token totals under the fitted predictive distribution for `work`.
 * LogNormal around the Path-A p50 with the same predictive sigma the analytic
 * quantiles use — a consistency oracle for the closed-form math, not a second
 * model.
 */
export function sampleTokenDraws(
  fit: FittedShortHorizon,
  work: WorkCharacteristics,
  seed: number,
  draws: number,
): number[] {
  const f = predictFromFit(fit, work);
  const rng = mulberry32(seed);
  const out: number[] = [];
  for (let i = 0; i < draws; i += 1) {
    out.push(f.tokens.p50 * Math.exp(f.tokens.sigmaLn * normal(rng)));
  }
  return out;
}
