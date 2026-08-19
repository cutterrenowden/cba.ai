/**
 * REGIME SENTINEL — prototype detector for "the world the corpus measured has
 * changed" (calibration-phase backlog item 11; consolidated report E5).
 *
 * ISOLATED PROTOTYPE. Nothing here is exposed to production or customers; no
 * production code imports this directory (same discipline as ./provenance.ts:
 * NOTHING HERE IS APPLIED).
 *
 * THE PROBLEM. Every calibrated anchor in the proposed forecasting chain —
 * N_req medians, the harness context floor C0, exploration budget B, output
 * per turn, latency per request, burn — is a property of ONE measured regime
 * (claude-sonnet-5 x agent 2.1.226/2.1.232 x local harness). A model upgrade,
 * an agent-CLI upgrade, or a harness change can move any of them silently,
 * and the chain would keep forecasting from anchors that no longer describe
 * anything. The sentinel's job: given one or more NEW measured observations
 * and the corpus, say whether the regime still looks like the reference —
 * and, when it does not, say what the consumer must do about it.
 *
 * WHAT IT CHECKS, PER OBSERVATION BATCH
 *
 *   requests per task           N — the chain's primary driver
 *   tokens per request          the chain's tightest link (corpus geoSD 1.090x)
 *   median context per request  C0 + B level (geoSD 1.12x)
 *   output per turn             omega (geoSD 1.54x)
 *   api seconds per request     latency-law anchor (geoSD 1.49x)
 *   cache-read share (logit)    token composition (measured 0.83-0.963)
 *   tool calls per request      tool mix level
 *   bash share of tool calls    retry/verify proxy (test rerun loops)
 *   turns per request           retry proxy (non-API turns)
 *   acceptance success          categorical, count-based honesty (see below)
 *
 * HOW THRESHOLDS WERE SET (from corpus-v2 variances — the numbers are the
 * eligible-12 geoSDs computed by scratch-d/agent-d-round2-verify.mjs, and the
 * within-task-group spreads visible in the same output):
 *
 *  - A metric's reference spread is the log-sd of the regime-keyed reference
 *    rows: TASK-scoped when >= MIN_REFERENCE rows share the new observation's
 *    taskId (the E5 design: rerun a frozen task on the new version — within a
 *    task group spreads are far tighter, e.g. changesurface N = 10,10,11), else
 *    REGIME-scoped (cross-group, wider, honest about it).
 *  - The log-sd is FLOORED at SD_FLOOR = 0.08. Within-group replicate spreads
 *    reach ~0.01 in log terms (changesurface tokens/request varies 1.3%
 *    across reps); an unfloored sd would flag ordinary run-to-run noise as a
 *    regime break on the tightest metrics.
 *  - |z| >= HARD_Z (3) on any metric is a HARD signal; SOFT_Z (2) <= |z| <
 *    HARD_Z is SOFT. One soft signal among ~9 metrics is within family-wise
 *    noise (P(any |z|>2) ~ 0.35 under the null across 9 metrics) and does NOT
 *    shift the verdict; it is reported and widens uncertainty. Two or more
 *    soft signals, or any hard signal, is a shift (P(two |z|>2) ~ 0.05).
 *  - k new observations shrink the standard error by sqrt(k) on the median of
 *    the new values. SMALL-N HONESTY is the point, in both directions: one
 *    observation against the cross-group latency spread (sd_ln 0.40) canNOT
 *    detect a 2x latency change (z = 1.7) — and the sentinel says consistent,
 *    because one run genuinely cannot tell a doubled-latency regime from an
 *    ordinarily slow task. Three such observations can (z = 3.0), and do.
 *
 * SUCCESS IS COUNTED, NEVER z-SCORED. The reference is 14/14 on acceptance
 * (by acceptanceAllPassed && exitStatus === "completed"; the corpus's
 * taskCompleted=false globtoregexp rows still passed acceptance). At n=14 the
 * rule-of-three upper bound on the true failure rate is 3/14 ~ 0.214, so a
 * SINGLE new failure is compatible with the measured regime and must not
 * scream "regime change" — it widens uncertainty and is reported. Two or more
 * failures in a batch of <= 5, or a failure share above the rule-of-three
 * bound with k >= 3, is a soft signal (binomial: P(>=2 fails in 3 | p=0.214)
 * ~ 0.11 — evidence, not proof, hence soft).
 *
 * REGIME KEY. modelId exactly, agentVersion to major.minor ("2.1.226" and
 * "2.1.232" are one family — they were pooled throughout the phase; a 2.2.x
 * or 3.x agent, or any other model, is a COLD START: no in-regime reference
 * exists, the verdict is `insufficient`, and the consumer must demand new
 * calibration rather than borrow the old anchors silently).
 *
 * ACTIONS (the output contract; consumers act, the sentinel only rules):
 *   widen-uncertainty        any signal at all, insufficient reference, or
 *                            cold start — bands must grow before numbers move.
 *   reset-partial-pooling    >= 1 HARD signal on a pooled-anchor metric: the
 *                            pooled medians (N, tokens/request, context,
 *                            output, latency, composition) no longer describe
 *                            the regime; group-level pooling must restart
 *                            from the new observations.
 *   demand-new-calibration   cold start, or >= 3 HARD-shifted metrics (the
 *                            regime is broadly different; no anchor survives
 *                            by default).
 */

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

/** The corpus-row fields the sentinel consumes. Matches corpus-v2 rows. */
export interface SentinelObservation {
  runId: string;
  taskId: string;
  modelId: string;
  agentVersion: string;
  implementerApiRequests: number;
  turns: number;
  toolCalls: number;
  toolCallsByName?: Record<string, number>;
  activeAgentHours: number;
  apiDurationHours: number;
  uncachedInputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  /** Finalized output tokens (corpus-v2 semantics: the rollup total). */
  outputTokens: number;
  implementationTotalTokens: number;
  medianContextPerRequest: number;
  acceptanceAllPassed: boolean;
  exitStatus: string;
}

export type SentinelMetricKey =
  | "requestsPerTask"
  | "tokensPerRequest"
  | "medianContextPerRequest"
  | "outputPerTurn"
  | "apiSecondsPerRequest"
  | "cacheReadShareLogit"
  | "toolCallsPerRequest"
  | "bashShareOfToolCalls"
  | "turnsPerRequest";

export type SentinelSignal = "none" | "soft" | "hard" | "insufficient";

export interface SentinelMetricReport {
  metric: SentinelMetricKey;
  /** Median of the new observations, natural units. */
  observed: number;
  /** Median of the reference rows, natural units. */
  reference: number;
  referenceN: number;
  /** Floored log-sd used for the z. */
  sdLn: number;
  sdFloored: boolean;
  /** |ln(observed/reference)| / (sdLn / sqrt(k)). Null when insufficient. */
  zAbs: number | null;
  signal: SentinelSignal;
  note: string;
}

export type SentinelAction =
  | "widen-uncertainty"
  | "reset-partial-pooling"
  | "demand-new-calibration";

export type SentinelStatus = "consistent" | "shifted" | "insufficient";

export interface SentinelVerdict {
  status: SentinelStatus;
  triggeredActions: SentinelAction[];
  /** "modelId@major.minor" for both sides, plus the cold-start ruling. */
  regime: { reference: string | null; observation: string; coldStart: boolean };
  referenceScope: "task" | "regime" | "none";
  metrics: SentinelMetricReport[];
  success: {
    newObservations: number;
    newFailures: number;
    referenceFailures: number;
    referenceN: number;
    /** Rule-of-three bound on the true failure rate at the reference n. */
    ruleOfThreeBound: number;
    signal: SentinelSignal;
    note: string;
  };
  explanation: string[];
}

// ---------------------------------------------------------------------------
// Thresholds (justified in the module header; corpus-v2 variances)
// ---------------------------------------------------------------------------

export const SD_FLOOR = 0.08;
export const SOFT_Z = 2;
export const HARD_Z = 3;
export const MIN_REFERENCE = 3;
/** Hard signals on this many metrics = the regime is broadly different. */
export const BROAD_BREAK_HARD_COUNT = 3;
/** Pooled-anchor metrics: a hard shift here invalidates pooled medians. */
const POOLED_ANCHOR_METRICS: ReadonlySet<SentinelMetricKey> = new Set([
  "requestsPerTask",
  "tokensPerRequest",
  "medianContextPerRequest",
  "outputPerTurn",
  "apiSecondsPerRequest",
  "cacheReadShareLogit",
]);

// ---------------------------------------------------------------------------
// Metric derivation
// ---------------------------------------------------------------------------

function inputSideTokens(o: SentinelObservation): number {
  return o.uncachedInputTokens + o.cacheCreationTokens + o.cacheReadTokens;
}

function logit(p: number): number {
  const clamped = Math.min(Math.max(p, 1e-6), 1 - 1e-6);
  return Math.log(clamped / (1 - clamped));
}

/**
 * A metric's raw value for one observation, or null when the observation
 * cannot produce it (missing tool breakdown, zero denominators). The value
 * space per metric is chosen so that a plain log-ratio is meaningful; the
 * cache share is passed through a logit first (shares are bounded, and a
 * log-ratio of shares saturates exactly where composition flips matter).
 * The logit is then compared on the LINEAR scale via differences, so its
 * entry below returns exp(logit) — i.e. odds — making ln(odds ratio) the
 * comparison, which is the standard measure for a composition shift.
 */
function metricValue(o: SentinelObservation, metric: SentinelMetricKey): number | null {
  const req = o.implementerApiRequests;
  switch (metric) {
    case "requestsPerTask":
      return req > 0 ? req : null;
    case "tokensPerRequest":
      return req > 0 ? o.implementationTotalTokens / req : null;
    case "medianContextPerRequest":
      return o.medianContextPerRequest > 0 ? o.medianContextPerRequest : null;
    case "outputPerTurn":
      return o.turns > 0 ? o.outputTokens / o.turns : null;
    case "apiSecondsPerRequest":
      return req > 0 && o.apiDurationHours > 0 ? (o.apiDurationHours * 3600) / req : null;
    case "cacheReadShareLogit": {
      const input = inputSideTokens(o);
      if (input <= 0) return null;
      // Odds of a token on the input side being a cache read. ln of the
      // odds ratio is the logit difference — the right scale for shares.
      return Math.exp(logit(o.cacheReadTokens / input));
    }
    case "toolCallsPerRequest":
      return req > 0 && o.toolCalls > 0 ? o.toolCalls / req : null;
    case "bashShareOfToolCalls": {
      if (!o.toolCallsByName || o.toolCalls <= 0) return null;
      const bash = o.toolCallsByName["Bash"] ?? 0;
      if (bash <= 0) return null;
      return Math.exp(logit(bash / o.toolCalls));
    }
    case "turnsPerRequest":
      return req > 0 && o.turns > 0 ? o.turns / req : null;
  }
}

const ALL_METRICS: SentinelMetricKey[] = [
  "requestsPerTask",
  "tokensPerRequest",
  "medianContextPerRequest",
  "outputPerTurn",
  "apiSecondsPerRequest",
  "cacheReadShareLogit",
  "toolCallsPerRequest",
  "bashShareOfToolCalls",
  "turnsPerRequest",
];

// ---------------------------------------------------------------------------
// Regime keying
// ---------------------------------------------------------------------------

/** "claude-sonnet-5@2.1" — modelId exactly, agent version to major.minor. */
export function regimeFamily(modelId: string, agentVersion: string): string {
  const parts = agentVersion.split(".");
  const family = parts.length >= 2 ? `${parts[0]}.${parts[1]}` : agentVersion;
  return `${modelId}@${family}`;
}

// ---------------------------------------------------------------------------
// Robust statistics
// ---------------------------------------------------------------------------

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function logSd(values: number[]): number {
  const logs = values.map(Math.log);
  const mean = logs.reduce((a, b) => a + b, 0) / logs.length;
  const varSum = logs.reduce((a, b) => a + (b - mean) ** 2, 0);
  return Math.sqrt(varSum / Math.max(1, logs.length - 1));
}

function isSuccess(o: SentinelObservation): boolean {
  return o.acceptanceAllPassed && o.exitStatus === "completed";
}

// ---------------------------------------------------------------------------
// The sentinel
// ---------------------------------------------------------------------------

export function runRegimeSentinel(
  newObservations: SentinelObservation[],
  corpus: SentinelObservation[],
): SentinelVerdict {
  const explanation: string[] = [];
  if (newObservations.length === 0) {
    return {
      status: "insufficient",
      triggeredActions: ["widen-uncertainty"],
      regime: { reference: null, observation: "(none)", coldStart: false },
      referenceScope: "none",
      metrics: [],
      success: {
        newObservations: 0,
        newFailures: 0,
        referenceFailures: 0,
        referenceN: corpus.length,
        ruleOfThreeBound: corpus.length > 0 ? 3 / corpus.length : 1,
        signal: "insufficient",
        note: "No new observations were supplied.",
      },
      explanation: ["No new observations were supplied; nothing can be ruled."],
    };
  }

  // One batch, one regime: mixed-regime batches are a caller error worth
  // refusing loudly rather than averaging across regimes.
  const obsFamilies = new Set(
    newObservations.map((o) => regimeFamily(o.modelId, o.agentVersion)),
  );
  if (obsFamilies.size > 1) {
    throw new Error(
      `runRegimeSentinel: the batch spans ${obsFamilies.size} regime families (${[...obsFamilies].join(", ")}); rule one regime at a time.`,
    );
  }
  const observationFamily = [...obsFamilies][0];

  // Cold start: no corpus row shares the batch's regime family.
  const reference = corpus.filter(
    (o) => regimeFamily(o.modelId, o.agentVersion) === observationFamily,
  );
  const newIds = new Set(newObservations.map((o) => o.runId));
  const referenceRows = reference.filter((o) => !newIds.has(o.runId));

  if (referenceRows.length < MIN_REFERENCE) {
    const coldStart = referenceRows.length === 0;
    explanation.push(
      coldStart
        ? `Cold start: no corpus observation shares the regime family ${observationFamily}. Every calibrated anchor was measured under a different regime; none may be borrowed silently.`
        : `Only ${referenceRows.length} in-regime reference observation(s) exist (minimum ${MIN_REFERENCE}); no shift can be ruled either way.`,
    );
    return {
      status: "insufficient",
      triggeredActions: coldStart
        ? ["widen-uncertainty", "demand-new-calibration"]
        : ["widen-uncertainty"],
      regime: {
        reference: referenceRows.length > 0 ? observationFamily : null,
        observation: observationFamily,
        coldStart,
      },
      referenceScope: "none",
      metrics: [],
      success: successReport(newObservations, referenceRows),
      explanation,
    };
  }

  // Reference scope: the E5 design reruns a FROZEN task on the new version,
  // so when the reference holds enough rows of the same task, use them — a
  // task-scoped reference is far tighter and makes single-run detection
  // honest for the tight metrics.
  const taskIds = new Set(newObservations.map((o) => o.taskId));
  const sameTask =
    taskIds.size === 1
      ? referenceRows.filter((o) => o.taskId === newObservations[0].taskId)
      : [];
  const scoped = sameTask.length >= MIN_REFERENCE ? sameTask : referenceRows;
  const referenceScope: "task" | "regime" =
    sameTask.length >= MIN_REFERENCE ? "task" : "regime";
  explanation.push(
    referenceScope === "task"
      ? `Task-scoped reference: ${scoped.length} corpus run(s) of ${newObservations[0].taskId} in regime ${observationFamily}.`
      : `Regime-scoped reference: ${scoped.length} corpus run(s) in ${observationFamily}; spreads are cross-task and wider, so single-run shifts on noisy metrics honestly cannot be ruled.`,
  );

  const k = newObservations.length;
  const metrics: SentinelMetricReport[] = [];
  for (const metric of ALL_METRICS) {
    const refValues = scoped
      .map((o) => metricValue(o, metric))
      .filter((v): v is number => v !== null && Number.isFinite(v) && v > 0);
    const newValues = newObservations
      .map((o) => metricValue(o, metric))
      .filter((v): v is number => v !== null && Number.isFinite(v) && v > 0);

    if (refValues.length < MIN_REFERENCE || newValues.length === 0) {
      metrics.push({
        metric,
        observed: newValues.length > 0 ? median(newValues) : Number.NaN,
        reference: refValues.length > 0 ? median(refValues) : Number.NaN,
        referenceN: refValues.length,
        sdLn: Number.NaN,
        sdFloored: false,
        zAbs: null,
        signal: "insufficient",
        note: `Not comparable: ${refValues.length} reference value(s), ${newValues.length} new value(s).`,
      });
      continue;
    }

    const refMedian = median(refValues);
    const rawSd = logSd(refValues);
    const sdLn = Math.max(rawSd, SD_FLOOR);
    const obsMedian = median(newValues);
    const se = sdLn / Math.sqrt(k);
    const zAbs = Math.abs(Math.log(obsMedian / refMedian)) / se;
    const signal: SentinelSignal = zAbs >= HARD_Z ? "hard" : zAbs >= SOFT_Z ? "soft" : "none";
    metrics.push({
      metric,
      observed: obsMedian,
      reference: refMedian,
      referenceN: refValues.length,
      sdLn,
      sdFloored: rawSd < SD_FLOOR,
      zAbs,
      signal,
      note:
        signal === "none"
          ? `Within ${SOFT_Z} reference log-sds.`
          : `${(obsMedian / refMedian).toFixed(2)}x the reference median, |z| = ${zAbs.toFixed(1)} over ${k} new observation(s).`,
    });
  }

  const success = successReport(newObservations, scoped);

  const hard = metrics.filter((m) => m.signal === "hard");
  const soft = metrics.filter((m) => m.signal === "soft");
  const softSignals = soft.length + (success.signal === "soft" ? 1 : 0);
  const shifted = hard.length >= 1 || softSignals >= 2;

  const actions = new Set<SentinelAction>();
  if (shifted || softSignals >= 1 || success.signal === "soft") {
    actions.add("widen-uncertainty");
  }
  // A single new failure is not evidence of a regime change (rule-of-three),
  // but a consumer that keeps publishing unwidened bands over a fresh failure
  // would be ignoring the one outcome the corpus never contained.
  if (success.newFailures > 0) {
    actions.add("widen-uncertainty");
  }
  if (hard.some((m) => POOLED_ANCHOR_METRICS.has(m.metric))) {
    actions.add("reset-partial-pooling");
  }
  if (hard.length >= BROAD_BREAK_HARD_COUNT) {
    actions.add("demand-new-calibration");
  }

  if (shifted) {
    explanation.push(
      `Shifted: ${hard.length} hard signal(s) [${hard.map((m) => m.metric).join(", ")}]` +
        (soft.length > 0 ? `, ${soft.length} soft [${soft.map((m) => m.metric).join(", ")}]` : "") +
        (success.signal === "soft" ? ", plus a success-rate signal" : "") +
        ".",
    );
  } else if (softSignals === 1) {
    explanation.push(
      "One soft signal among ~9 metrics is within family-wise noise; reported and widened, not ruled a shift.",
    );
  } else {
    explanation.push("Every comparable metric sits inside the reference spread.");
  }

  return {
    status: shifted ? "shifted" : "consistent",
    triggeredActions: [...actions],
    regime: { reference: observationFamily, observation: observationFamily, coldStart: false },
    referenceScope,
    metrics,
    success,
    explanation,
  };
}

function successReport(
  newObservations: SentinelObservation[],
  referenceRows: SentinelObservation[],
): SentinelVerdict["success"] {
  const referenceN = referenceRows.length;
  const referenceFailures = referenceRows.filter((o) => !isSuccess(o)).length;
  const newFailures = newObservations.filter((o) => !isSuccess(o)).length;
  const k = newObservations.length;
  const ruleOfThreeBound = referenceN > 0 ? 3 / referenceN : 1;

  if (k === 0 || referenceN === 0) {
    return {
      newObservations: k,
      newFailures,
      referenceFailures,
      referenceN,
      ruleOfThreeBound,
      signal: "insufficient",
      note: "No basis for a success-rate comparison.",
    };
  }

  // Counting honesty (module header): a single failure is compatible with a
  // clean reference at these sample sizes; repeated failure is a soft signal,
  // never hard — acceptance failure has too many non-regime causes (task
  // authoring, environment) to hard-trip a regime alarm on its own.
  let signal: SentinelSignal = "none";
  let note = `${newFailures} failure(s) in ${k} new observation(s); reference ${referenceFailures}/${referenceN} failed (rule-of-three bound ${ruleOfThreeBound.toFixed(3)}).`;
  if (newFailures >= 2 && k <= 5) {
    signal = "soft";
    note += " Repeated failure in a small batch exceeds what the clean reference makes likely.";
  } else if (k >= 3 && newFailures / k > ruleOfThreeBound) {
    signal = "soft";
    note += " The failure share exceeds the rule-of-three bound the reference supports.";
  } else if (newFailures === 1) {
    note += " A single failure is inside the rule-of-three bound and is not, alone, evidence of a regime change.";
  }

  return {
    newObservations: k,
    newFailures,
    referenceFailures,
    referenceN,
    ruleOfThreeBound,
    signal,
    note,
  };
}
