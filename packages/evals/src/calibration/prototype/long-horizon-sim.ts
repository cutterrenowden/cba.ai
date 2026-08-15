/**
 * LONG-HORIZON SIMULATOR — attempt-based seeded Monte Carlo aggregation
 * with shared-factor correlation, review queues, and the G8
 * prior-provenance gate.
 *
 * ISOLATED PROTOTYPE (overnight backlog items 5 + 6). Not exposed to
 * production or customers; nothing in packages/core, api or client imports
 * this. The DAG/review-lane scheduling is REIMPLEMENTED minimally here
 * rather than imported from `@cba/core`'s timeline.ts: the production
 * scheduler consumes full `ExecutionPlanInput` shapes (resources,
 * profiles, review chains) and importing them would couple the prototype
 * to production contracts for no measurement benefit. The logic kept is
 * the same shape production pins: topological order by dependency depth,
 * capacity-limited lanes, review as a serial post-execution step on a
 * reviewer pool, waits from both dependencies and busy resources.
 *
 * THE MODEL (round-1/2 architecture, amended round 4b):
 *
 *   per replicate r:   M      regime factor    — sampled ONCE   (POLICY width: G3c)
 *                      R[repo]                 — once per repo  (measured thin: G3b 0.18)
 *                      T[group]                — once per group (measured: 0.391, df=3)
 *   per attempt:       eps                     — idiosyncratic  (measured: 0.206)
 *
 *   per AI item: base consumption = anchor x size x integration x M x R x T
 *     attempt 1 = base x eps; failure branch (pFail, first-class: consumption
 *     kept, scope lost); else review rounds: pass with q, else rework
 *     attempt (f x base x eps) + re-review, bounded by MAX_REVIEW_ROUNDS.
 *
 *   calendar (per replicate): deterministic list scheduler — agent lanes
 *   (concurrency-capped), human pool, reviewer pool with pickup latency +
 *   weekly capacity. Calendar and total-delivery-cost are GATED (G8):
 *   refused while any binding-constraint parameter is prior/policy.
 *
 * MEASURED ANCHORS are pinned from corpus-v2 (eligible 12) and carry
 * provenance "measured"; every other knob is a SimParam with its own
 * provenance. Determinism: explicit seed, replicate streams derived from
 * it, no Date.now anywhere.
 */
import { mulberry32, normal, type Rng } from "../../rng";
import type { GatedOutputKey, ItemDistribution } from "./item-distribution";
import {
  BINDING_IMPACT_RATIO,
  gateOutput,
  simParam,
  type BindingParameterReport,
  type FeasibilityScreen,
  type Gated,
  type PolicyAcceptance,
  type SimParam,
} from "./provenance";

// ---------------------------------------------------------------------------
// Measured anchors (corpus-v2, eligible 12; see scripts/scratch-b/verify-b.ts)
// ---------------------------------------------------------------------------

export const MEASURED_ANCHORS = {
  /** Median implementation tokens of one in-support attempt. */
  tokensPerAttemptInSupport: 632_146,
  /** Median active agent-hours of one in-support attempt. */
  activeHoursPerAttemptInSupport: 0.0346,
  /** Median per-run cost rate, $ per million tokens. */
  costPerMTokUsd: 0.741,
  /** Pooled within-group sd of ln(tokens) — the idiosyncratic width. */
  idioSigma: 0.206,
  /** Between-task-group sd of ln — shared, measured on df=3. */
  groupSigma: 0.391,
  /** Cross-repo transfer residual (G3b) — shared, measured thin (2 repos). */
  repoSigma: 0.18,
  provenance: "measured" as const,
  source: "corpus-v2 eligible-12 (verify-b.ts [B2][B3])",
};

/** Agent operating assumptions for lane conversion (benchmark, not billed). */
const ACTIVE_HOURS_PER_WEEK = 8 * 5;
/** Review rounds are bounded so a hostile q cannot spin forever. */
const MAX_REVIEW_ROUNDS = 4;

// ---------------------------------------------------------------------------
// Scenario types
// ---------------------------------------------------------------------------

export interface WorkItemClassFlags {
  aiSuitable: boolean;
  humanOwned: boolean;
  reviewRequired: boolean;
  integration: boolean;
}

export interface SimWorkItem {
  id: string;
  cls: WorkItemClassFlags;
  dependencies: string[];
  /** Inside the measured support (≤4h-equivalent, pre-scoped) or not. */
  sizeClass: "in_support" | "out_of_support";
  taskGroup: string;
  repoId: string;
  /** Effort hours for humanOwned items. */
  humanEffortHours?: number;
}

export interface SimScenarioParams {
  /** P(review round passes). PRIOR until E1. Structurally binding: calendar. */
  qReviewPass: SimParam;
  /** Rework attempt consumption as a fraction of a first attempt. PRIOR. */
  reworkFraction: SimParam;
  /** P(attempt fails outright; consumption kept, scope lost). PRIOR (B7-bounded). */
  pFail: SimParam;
  /** Consumption multiplier of an out-of-support item vs the anchor. PRIOR. */
  outOfSupportMult: SimParam;
  /** Extra consumption on integration-flagged items. PRIOR. */
  integrationMult: SimParam;
  /** Human review service hours per reviewed item. PRIOR until E1. */
  reviewServiceHoursPerItem: SimParam;
  /** Spec/acceptance authoring hours per AI item (human). PRIOR until E2. */
  specAuthoringHoursPerItem: SimParam;
  /** Human $/h for the delivery-cost line. POLICY. */
  humanHourlyRateUsd: SimParam;
  /** G3c regime width, as sigma of ln. POLICY dial until a second regime. */
  regimeSigma: SimParam;
  /** Deterministic regime shift (tail stress lever). POLICY. */
  regimeShift: SimParam;
}

export interface SimScenario {
  items: SimWorkItem[];
  /** Agents staffed; concurrency-capped below. */
  agents: number;
  maxConcurrentAgents: number;
  reviewers: { capacityHoursPerWeek: number; pickupLatencyWeeks: number };
  humanCapacityHoursPerWeek: number;
  deadlineWeeks: number;
  params: SimScenarioParams;
  /**
   * Injected per-item distributions from the short-horizon model (the
   * item-distribution.ts contract), keyed by item id. An injected
   * distribution is AUTHORITATIVE for its item: internal size/integration
   * priors and the pFail scenario param do not apply; its link provenance
   * flows into the G8 gate.
   */
  itemDistributions?: Record<string, ItemDistribution>;
}

/** Defaults: every unmeasured knob labeled with what it is. */
export function defaultParams(): SimScenarioParams {
  return {
    qReviewPass: simParam({
      key: "qReviewPass",
      label: "P(review round passes)",
      low: 0.5,
      central: 0.75,
      high: 0.95,
      provenance: "prior",
      source: "no human review occurred in any corpus run; E1 measures this",
    }),
    reworkFraction: simParam({
      key: "reworkFraction",
      label: "rework attempt cost as fraction of first attempt",
      low: 0.2,
      central: 0.5,
      high: 0.8,
      provenance: "prior",
      source: "all-success corpus; E1/E2 measure this",
    }),
    pFail: simParam({
      key: "pFail",
      label: "P(item fails outright)",
      low: 0.0,
      central: 0.05,
      high: 0.22,
      provenance: "prior",
      source: "0/12 eligible failures -> one-sided 95% bound 0.221 (B7); pipeline-surviving only",
    }),
    outOfSupportMult: simParam({
      key: "outOfSupportMult",
      label: "out-of-support item consumption vs anchor",
      low: 3,
      central: 6,
      high: 24,
      provenance: "prior",
      source: "N and H_sess unmeasured beyond N=18; round-4b widened",
    }),
    integrationMult: simParam({
      key: "integrationMult",
      label: "integration-item consumption multiplier",
      low: 1.0,
      central: 1.2,
      high: 1.5,
      provenance: "prior",
      source: "single-writer corpus; unmeasured",
    }),
    reviewServiceHoursPerItem: simParam({
      key: "reviewServiceHoursPerItem",
      label: "human review service hours per item",
      low: 0.2,
      central: 3.0,
      high: 12.0,
      provenance: "prior",
      source:
        "production benchmarks span 0.2 (reviewFraction) to 3 (avgReviewHoursPerAiPacket, the CENTRAL prior); adversarial = ordinary bad quarter (round 4b)",
    }),
    specAuthoringHoursPerItem: simParam({
      key: "specAuthoringHoursPerItem",
      label: "spec/acceptance authoring hours per AI item",
      low: 0.5,
      central: 1.5,
      high: 3.0,
      provenance: "prior",
      source: "corpus tasks arrived pre-specified; E2 measures this",
    }),
    humanHourlyRateUsd: simParam({
      key: "humanHourlyRateUsd",
      label: "human hourly rate",
      low: 60,
      central: 80,
      high: 120,
      provenance: "policy",
      source: "workspace rate card decision",
    }),
    regimeSigma: simParam({
      key: "regimeSigma",
      label: "regime factor width (sigma of ln) — G3c",
      low: Math.log(1.25),
      central: Math.log(1.5),
      high: Math.log(2.0),
      provenance: "policy",
      source: "one measured regime; dial until a second regime is measured (E5)",
    }),
    regimeShift: simParam({
      key: "regimeShift",
      label: "deterministic regime shift",
      low: 1,
      central: 1,
      high: 1,
      provenance: "policy",
      source: "stress lever; 1 = no shift",
    }),
  };
}

// ---------------------------------------------------------------------------
// Structural binding-candidate lists (see provenance.ts header for why)
// ---------------------------------------------------------------------------

const STRUCTURAL_BINDING: Record<"calendarWeeks" | "totalDeliveryCostUsd", string[]> = {
  calendarWeeks: ["reviewServiceHoursPerItem", "qReviewPass"],
  totalDeliveryCostUsd: [
    "reviewServiceHoursPerItem",
    "specAuthoringHoursPerItem",
    "humanHourlyRateUsd",
  ],
};

const MEASUREMENT_DEMAND = [
  "E1 review-loop instrumentation (~30 PRs, >=3 projects): review service time, latency, rounds (q), rework fraction (f) -> flips reviewServiceHoursPerItem/qReviewPass/reworkFraction to measured and unlocks calendar",
  "E2 instrumented mini-program (5-10 real backlog items end-to-end): N/H_sess for out-of-support items, spec authoring, integration, interference",
];

// ---------------------------------------------------------------------------
// Simulation internals
// ---------------------------------------------------------------------------

interface ItemOutcome {
  execHoursByAttempt: number[]; // first attempt + rework attempts
  reviewRounds: number; // review rounds actually run
  tokens: number;
  failed: boolean;
}

interface ReplicateResult {
  tokens: number;
  inSupportTokens: number;
  costUsd: number;
  activeAgentHours: number;
  deliveredScope: number;
  reworkAttempts: number;
  failures: number;
  calendarWeeks: number;
  reviewHours: number;
  humanHours: number;
}

function logNormal(rng: Rng, sigma: number): number {
  return Math.exp(sigma * normal(rng));
}

interface RunOptions {
  /** Draws still consumed, multipliers forced to 1 (variance decomposition). */
  disableSharedFactors?: boolean;
  /** Central-value overrides for the one-at-a-time sensitivity sweep. */
  paramOverrides?: Partial<Record<keyof SimScenarioParams, number>>;
}

function centralOf(
  params: SimScenarioParams,
  key: keyof SimScenarioParams,
  overrides?: RunOptions["paramOverrides"],
): number {
  const override = overrides?.[key];
  return override !== undefined ? override : params[key].central;
}

function runReplicate(
  scenario: SimScenario,
  seed: number,
  options: RunOptions,
): ReplicateResult {
  const rng = mulberry32(seed);
  const p = scenario.params;
  const ov = options.paramOverrides;
  const q = centralOf(p, "qReviewPass", ov);
  const f = centralOf(p, "reworkFraction", ov);
  const pFail = centralOf(p, "pFail", ov);
  const outMult = centralOf(p, "outOfSupportMult", ov);
  const integrationMult = centralOf(p, "integrationMult", ov);
  const reviewH = centralOf(p, "reviewServiceHoursPerItem", ov);
  const regimeSigma = centralOf(p, "regimeSigma", ov);
  const regimeShift = centralOf(p, "regimeShift", ov);

  const off = options.disableSharedFactors === true;
  // Shared factors: ALWAYS drawn (keeps the RNG stream identical between the
  // full and idio-only runs), applied only when enabled.
  const mDraw = regimeShift * logNormal(rng, regimeSigma);
  const M = off ? 1 : mDraw;
  const repoIds = [...new Set(scenario.items.map((i) => i.repoId))].sort();
  const groupIds = [...new Set(scenario.items.map((i) => i.taskGroup))].sort();
  const R = new Map<string, number>();
  for (const id of repoIds) {
    const draw = logNormal(rng, MEASURED_ANCHORS.repoSigma);
    R.set(id, off ? 1 : draw);
  }
  const T = new Map<string, number>();
  for (const id of groupIds) {
    const draw = logNormal(rng, MEASURED_ANCHORS.groupSigma);
    T.set(id, off ? 1 : draw);
  }

  const burn =
    MEASURED_ANCHORS.tokensPerAttemptInSupport /
    MEASURED_ANCHORS.activeHoursPerAttemptInSupport;

  // ---- attempt loop per item -------------------------------------------
  const outcomes = new Map<string, ItemOutcome>();
  let tokens = 0;
  let inSupportTokens = 0;
  let reworkAttempts = 0;
  let failures = 0;
  let deliveredCount = 0;
  let aiCount = 0;

  for (const item of scenario.items) {
    if (!item.cls.aiSuitable || item.cls.humanOwned) continue;
    aiCount += 1;
    const injected = scenario.itemDistributions?.[item.id];
    let baseTokens: number;
    let baseHours: number;
    let sigmaTok: number;
    let sigmaHours: number;
    let itemPFail: number;
    if (injected) {
      // The injected distribution is AUTHORITATIVE for this item: internal
      // size/integration priors do not apply, and shared factors multiply
      // only where the distribution names them (see item-distribution.ts).
      const mult =
        (injected.sharedFactorKeys.includes("regime") ? M : 1) *
        (injected.sharedFactorKeys.includes(`repo:${item.repoId}`)
          ? (R.get(item.repoId) ?? 1)
          : 1) *
        (injected.sharedFactorKeys.includes(`group:${item.taskGroup}`)
          ? (T.get(item.taskGroup) ?? 1)
          : 1);
      baseTokens = Math.exp(injected.tokensLn.mu) * mult;
      baseHours = Math.exp(injected.activeHoursLn.mu) * mult;
      sigmaTok = injected.tokensLn.sigmaIdio;
      sigmaHours = injected.activeHoursLn.sigmaIdio;
      itemPFail = injected.failure.pFail;
    } else {
      const sizeMult = item.sizeClass === "in_support" ? 1 : outMult;
      baseTokens =
        MEASURED_ANCHORS.tokensPerAttemptInSupport *
        sizeMult *
        (item.cls.integration ? integrationMult : 1) *
        M *
        (R.get(item.repoId) ?? 1) *
        (T.get(item.taskGroup) ?? 1);
      baseHours = baseTokens / burn;
      sigmaTok = MEASURED_ANCHORS.idioSigma;
      sigmaHours = MEASURED_ANCHORS.idioSigma;
      itemPFail = pFail;
    }

    // ONE idiosyncratic draw per attempt, shared by tokens and hours —
    // they co-move through burn in the measured corpus. Draw counts are
    // identical with and without injection, so seeds stay comparable.
    const z = normal(rng);
    const firstTokens = baseTokens * Math.exp(sigmaTok * z);
    let itemTokens = firstTokens;
    const execHoursByAttempt = [baseHours * Math.exp(sigmaHours * z)];
    let reviewRounds = 0;
    let failed = false;

    if (rng() < itemPFail) {
      // FIRST-CLASS FAILURE: consumption kept, scope lost, no review.
      failed = true;
      failures += 1;
    } else if (item.cls.reviewRequired) {
      for (let round = 1; round <= MAX_REVIEW_ROUNDS; round++) {
        reviewRounds += 1;
        if (rng() < q) break;
        if (round === MAX_REVIEW_ROUNDS) break; // escalated; delivered as-is
        const zRework = normal(rng);
        itemTokens += f * baseTokens * Math.exp(sigmaTok * zRework);
        execHoursByAttempt.push(f * baseHours * Math.exp(sigmaHours * zRework));
        reworkAttempts += 1;
      }
    }

    tokens += itemTokens;
    if (item.sizeClass === "in_support") inSupportTokens += itemTokens;
    if (!failed) deliveredCount += 1;
    outcomes.set(item.id, {
      execHoursByAttempt,
      reviewRounds,
      tokens: itemTokens,
      failed,
    });
  }

  // ---- deterministic list scheduler ------------------------------------
  // Topological order by dependency depth, then id (same shape as
  // timeline.ts's topologicalOrder).
  const byId = new Map(scenario.items.map((i) => [i.id, i]));
  const depth = new Map<string, number>();
  const depthOf = (id: string): number => {
    const cached = depth.get(id);
    if (cached !== undefined) return cached;
    const item = byId.get(id);
    const value =
      item && item.dependencies.length > 0
        ? 1 +
          Math.max(
            ...item.dependencies.filter((d) => byId.has(d)).map(depthOf),
            -1,
          )
        : 0;
    depth.set(id, value);
    return value;
  };
  const ordered = [...scenario.items].sort((a, b) => {
    const d = depthOf(a.id) - depthOf(b.id);
    return d !== 0 ? d : a.id.localeCompare(b.id);
  });

  const lanes = Math.max(1, Math.min(scenario.agents, scenario.maxConcurrentAgents));
  const agentFreeAt = new Array<number>(lanes).fill(0);
  let reviewerFreeAt = 0;
  let humanFreeAt = 0;
  const finishAt = new Map<string, number>();
  let reviewHours = 0;
  let humanHours = 0;

  for (const item of ordered) {
    const depFinish = Math.max(
      0,
      ...item.dependencies.map((d) => finishAt.get(d) ?? 0),
    );

    if (item.cls.humanOwned || !item.cls.aiSuitable) {
      const effort = item.humanEffortHours ?? 16;
      humanHours += effort;
      const duration = effort / Math.max(1e-9, scenario.humanCapacityHoursPerWeek);
      const start = Math.max(depFinish, humanFreeAt);
      const finish = start + duration;
      humanFreeAt = finish;
      finishAt.set(item.id, finish);
      continue;
    }

    const outcome = outcomes.get(item.id)!;
    // Earliest-free agent lane.
    let lane = 0;
    for (let i = 1; i < lanes; i++) {
      if (agentFreeAt[i] < agentFreeAt[lane]) lane = i;
    }
    let cursor = Math.max(depFinish, agentFreeAt[lane]);

    // First attempt executes; each review round consumes reviewer capacity
    // (after pickup latency); each rework attempt re-occupies the agent lane.
    cursor += outcome.execHoursByAttempt[0] / ACTIVE_HOURS_PER_WEEK;
    if (!outcome.failed && item.cls.reviewRequired) {
      for (let round = 0; round < outcome.reviewRounds; round++) {
        const reviewStart =
          Math.max(cursor, reviewerFreeAt) + scenario.reviewers.pickupLatencyWeeks;
        const serviceWeeks =
          reviewH / Math.max(1e-9, scenario.reviewers.capacityHoursPerWeek);
        cursor = reviewStart + serviceWeeks;
        reviewerFreeAt = cursor;
        reviewHours += reviewH;
        const rework = outcome.execHoursByAttempt[round + 1];
        if (rework !== undefined) {
          cursor += rework / ACTIVE_HOURS_PER_WEEK;
        }
      }
    }
    agentFreeAt[lane] = cursor;
    finishAt.set(item.id, cursor);
  }

  const calendarWeeks = Math.max(0, ...finishAt.values());
  return {
    tokens,
    inSupportTokens,
    costUsd: (tokens / 1e6) * MEASURED_ANCHORS.costPerMTokUsd,
    activeAgentHours: outcomes.size
      ? [...outcomes.values()].reduce(
          (s, o) => s + o.execHoursByAttempt.reduce((a, b) => a + b, 0),
          0,
        )
      : 0,
    deliveredScope: aiCount > 0 ? deliveredCount / aiCount : 1,
    reworkAttempts,
    failures,
    calendarWeeks,
    reviewHours,
    humanHours,
  };
}

// ---------------------------------------------------------------------------
// Distributions and the public result
// ---------------------------------------------------------------------------

export interface Dist {
  p10: number;
  p50: number;
  p90: number;
  mean: number;
  /** sd of ln(value); 0 when any value is non-positive. */
  sdLn: number;
}

function dist(values: number[]): Dist {
  const s = [...values].sort((a, b) => a - b);
  const at = (q: number) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  const logs = s.every((v) => v > 0) ? s.map((v) => Math.log(v)) : null;
  let sdLn = 0;
  if (logs) {
    const m = logs.reduce((a, b) => a + b, 0) / logs.length;
    sdLn = Math.sqrt(
      logs.map((l) => (l - m) ** 2).reduce((a, b) => a + b, 0) /
        Math.max(1, logs.length - 1),
    );
  }
  return { p10: at(0.1), p50: at(0.5), p90: at(0.9), mean, sdLn };
}

export interface SimSummary {
  replicates: number;
  seed: number;
  tokens: Dist;
  costUsd: Dist;
  activeAgentHours: Dist;
  deliveredScope: Dist;
  reworkAttemptsMean: number;
  failureRateMean: number;
  /** Mean share of tokens from in-support (measured-link) items. */
  measuredCoverageShare: number;
  varianceDecomposition: {
    sdLnTokensFull: number;
    sdLnTokensIdioOnly: number;
    /** 1 - var(idioOnly)/var(full): the share the shared factors carry. */
    sharedShareOfVariance: number;
  };
  /** Full sensitivity ranking (both gated outputs' sweeps merged). */
  bindingParameters: BindingParameterReport[];
  /** GATED (G8): refused while a binding parameter is prior/policy. */
  calendarWeeks: Gated<Dist>;
  totalDeliveryCostUsd: Gated<Dist>;
}

/** Seed stream: replicate r of run `seed` is independent and reproducible. */
function replicateSeed(seed: number, r: number): number {
  return (seed ^ (Math.imul(r + 1, 0x9e3779b9) >>> 0)) >>> 0;
}

const SWEEP_KEYS: Array<keyof SimScenarioParams> = [
  "reviewServiceHoursPerItem",
  "qReviewPass",
  "reworkFraction",
  "pFail",
  "outOfSupportMult",
  "integrationMult",
  "specAuthoringHoursPerItem",
  "humanHourlyRateUsd",
];

const SWEEP_REPLICATES = 40;

function p50Of(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/**
 * One-at-a-time sensitivity of a gated output's P50 to each parameter's
 * declared range, on paired seeds. Structural candidates bind regardless —
 * narrowing a prior is not measuring it.
 */
function analyzeBinding(
  scenario: SimScenario,
  seed: number,
  output: "calendarWeeks" | "totalDeliveryCostUsd",
): BindingParameterReport[] {
  const reports: BindingParameterReport[] = [];
  const outputOf = (r: ReplicateResult, overrides: RunOptions["paramOverrides"]) => {
    if (output === "calendarWeeks") return r.calendarWeeks;
    const rate = centralOf(scenario.params, "humanHourlyRateUsd", overrides);
    const spec = centralOf(scenario.params, "specAuthoringHoursPerItem", overrides);
    const aiItems = scenario.items.filter(
      (i) => i.cls.aiSuitable && !i.cls.humanOwned,
    ).length;
    return r.costUsd + (r.reviewHours + r.humanHours + spec * aiItems) * rate;
  };
  for (const key of SWEEP_KEYS) {
    const param = scenario.params[key];
    const p50At = (value: number) => {
      const overrides = { [key]: value } as Partial<
        Record<keyof SimScenarioParams, number>
      >;
      const values: number[] = [];
      for (let r = 0; r < SWEEP_REPLICATES; r++) {
        const result = runReplicate(scenario, replicateSeed(seed + 7919, r), {
          paramOverrides: overrides,
        });
        values.push(outputOf(result, overrides));
      }
      return p50Of(values);
    };
    const low = p50At(param.low);
    const high = p50At(param.high);
    const impactRatio = low > 0 ? high / low : high > 0 ? Infinity : 1;
    const structural = STRUCTURAL_BINDING[output].includes(param.key);
    const sensitive = impactRatio >= BINDING_IMPACT_RATIO;
    const binding = structural
      ? sensitive
        ? ("structural+sensitivity" as const)
        : ("structural" as const)
      : sensitive
        ? ("sensitivity" as const)
        : ("none" as const);
    reports.push({
      key: param.key,
      label: param.label,
      provenance: param.provenance,
      impactRatio,
      binding,
      ...(structural && !sensitive
        ? {
            note: "structural candidate with a flat declared range — a narrowed prior still binds; narrowing is not measuring",
          }
        : {}),
    });
  }
  return reports.sort((a, b) => b.impactRatio - a.impactRatio);
}

/**
 * Gate reports for injected item-distribution links. An injected link has
 * no aggregator-level range to sweep, so it binds STRUCTURALLY on
 * provenance alone: a prior/policy link that `affects` a gated output
 * blocks that output exactly like a prior scenario parameter. Deduped by
 * link key, keeping a blocking provenance over a non-blocking one.
 */
function injectedLinkReports(
  scenario: SimScenario,
  output: GatedOutputKey,
): BindingParameterReport[] {
  const dists = scenario.itemDistributions;
  if (!dists) return [];
  const byKey = new Map<string, BindingParameterReport>();
  for (const dist of Object.values(dists)) {
    for (const link of dist.links) {
      if (!link.affects.includes(output)) continue;
      const key = `item:${link.key}`;
      const blocking = link.provenance === "prior" || link.provenance === "policy";
      const existing = byKey.get(key);
      const existingBlocking =
        existing !== undefined &&
        (existing.provenance === "prior" || existing.provenance === "policy");
      if (existing && (existingBlocking || !blocking)) continue;
      byKey.set(key, {
        key,
        label: `injected item-distribution link "${link.key}"`,
        provenance: link.provenance,
        impactRatio: 1,
        binding: "structural",
        note: `injected item-distribution link — not sweepable at aggregator level; provenance gates directly (source: ${link.source})`,
      });
    }
  }
  return [...byKey.values()];
}

export interface SimulateOptions {
  seed: number;
  replicates: number;
  /**
   * Recorded owner acknowledgments of POLICY parameters (e.g. the rate
   * card). Unlocks policy blockers only — a prior can never be accepted,
   * only measured (see PolicyAcceptance in provenance.ts).
   */
  policyAcceptances?: PolicyAcceptance[];
}

export function simulate(scenario: SimScenario, options: SimulateOptions): SimSummary {
  const { seed, replicates } = options;
  if (!Number.isFinite(seed)) throw new Error("simulate: explicit seed required");

  const full: ReplicateResult[] = [];
  const idioOnly: ReplicateResult[] = [];
  for (let r = 0; r < replicates; r++) {
    const s = replicateSeed(seed, r);
    full.push(runReplicate(scenario, s, {}));
    idioOnly.push(runReplicate(scenario, s, { disableSharedFactors: true }));
  }

  const tokens = dist(full.map((r) => r.tokens));
  const sdFull = tokens.sdLn;
  const sdIdio = dist(idioOnly.map((r) => r.tokens)).sdLn;
  const sharedShare =
    sdFull > 0 ? Math.max(0, 1 - (sdIdio * sdIdio) / (sdFull * sdFull)) : 0;

  const coverage =
    full.reduce(
      (s, r) => s + (r.tokens > 0 ? r.inSupportTokens / r.tokens : 1),
      0,
    ) / full.length;

  const calendarReports = [
    ...analyzeBinding(scenario, seed, "calendarWeeks"),
    ...injectedLinkReports(scenario, "calendarWeeks"),
  ];
  const costReports = [
    ...analyzeBinding(scenario, seed, "totalDeliveryCostUsd"),
    ...injectedLinkReports(scenario, "totalDeliveryCostUsd"),
  ];

  const p = scenario.params;
  const aiItems = scenario.items.filter(
    (i) => i.cls.aiSuitable && !i.cls.humanOwned,
  ).length;
  const screen: FeasibilityScreen = {
    reviewDemandHoursPerWeek: {
      low: (aiItems * p.reviewServiceHoursPerItem.low) / scenario.deadlineWeeks,
      central:
        (aiItems * p.reviewServiceHoursPerItem.central) / scenario.deadlineWeeks,
      high: (aiItems * p.reviewServiceHoursPerItem.high) / scenario.deadlineWeeks,
    },
    declaredReviewCapacityHoursPerWeek: scenario.reviewers.capacityHoursPerWeek,
    capacityMultiple: {
      low:
        (aiItems * p.reviewServiceHoursPerItem.low) /
        scenario.deadlineWeeks /
        scenario.reviewers.capacityHoursPerWeek,
      central:
        (aiItems * p.reviewServiceHoursPerItem.central) /
        scenario.deadlineWeeks /
        scenario.reviewers.capacityHoursPerWeek,
      high:
        (aiItems * p.reviewServiceHoursPerItem.high) /
        scenario.deadlineWeeks /
        scenario.reviewers.capacityHoursPerWeek,
    },
    understatements: [
      "no DAG critical path beyond the simulated items",
      "review queue latency beyond the fixed pickup delay",
      "human-owned item load shares the same people in a real org",
      "spec-authoring hours are costed but not scheduled",
    ],
  };

  const acceptances = options.policyAcceptances ?? [];
  const calendarWeeks = gateOutput(
    "calendarWeeks",
    calendarReports,
    screen,
    MEASUREMENT_DEMAND,
    () => dist(full.map((r) => r.calendarWeeks)),
    acceptances,
  );
  const totalDeliveryCostUsd = gateOutput(
    "totalDeliveryCostUsd",
    costReports,
    screen,
    MEASUREMENT_DEMAND,
    () =>
      dist(
        full.map(
          (r) =>
            r.costUsd +
            (r.reviewHours + r.humanHours + p.specAuthoringHoursPerItem.central * aiItems) *
              p.humanHourlyRateUsd.central,
        ),
      ),
    acceptances,
  );

  const merged = new Map<string, BindingParameterReport>();
  for (const report of [...calendarReports, ...costReports]) {
    const existing = merged.get(report.key);
    if (!existing || report.impactRatio > existing.impactRatio) {
      merged.set(report.key, report);
    }
  }

  return {
    replicates,
    seed,
    tokens,
    costUsd: dist(full.map((r) => r.costUsd)),
    activeAgentHours: dist(full.map((r) => r.activeAgentHours)),
    deliveredScope: dist(full.map((r) => r.deliveredScope)),
    reworkAttemptsMean:
      full.reduce((s, r) => s + r.reworkAttempts, 0) / full.length,
    failureRateMean:
      full.reduce((s, r) => s + r.failures, 0) /
      full.length /
      Math.max(1, aiItems),
    measuredCoverageShare: coverage,
    varianceDecomposition: {
      sdLnTokensFull: sdFull,
      sdLnTokensIdioOnly: sdIdio,
      sharedShareOfVariance: sharedShare,
    },
    bindingParameters: [...merged.values()].sort(
      (a, b) => b.impactRatio - a.impactRatio,
    ),
    calendarWeeks,
    totalDeliveryCostUsd,
  };
}
