/**
 * DIRECT PER-RESPONSE MEASUREMENT — counting our own calls instead of reading
 * somebody's bill.
 *
 * ===========================================================================
 * WHY THIS EXISTS
 * ===========================================================================
 *
 * The runner's only defensible token source used to be the Admin Usage API:
 * ask the provider what the organisation spent between two timestamps, prove
 * the window contained nothing else, take the number. That works, and it needs
 * an organisation Admin key, a dedicated API key id and a dedicated workspace
 * id — none of which an Individual Console account can create. On such an
 * account the runner was structurally incapable of ever producing a measured
 * record, which is a strange place for a measurement harness to be.
 *
 * The alternative was always available and was not being used: every model
 * response carries its own `usage` block, and the harness controls every
 * session that produces one. Counting them is not a weaker measurement than
 * reading a bill — it is a measurement of a different thing, taken closer to
 * the event, and it needs no isolation because a call this harness did not make
 * is not in the ledger.
 *
 * ===========================================================================
 * WHAT MAKES A LEDGER TRUSTWORTHY, MECHANICALLY
 * ===========================================================================
 *
 * Two questions, and this module exists to answer both rather than to sum an
 * array:
 *
 *   COMPLETENESS — did we see every call our own sessions made? The runtime
 *   reports an end-of-session roll-up computed independently of the per-message
 *   events. If the roll-up is BIGGER than the rows, calls happened that the
 *   stream did not surface, and the run is refused. This is the only local
 *   evidence there is that the capture has no holes, and it is why
 *   `parseStreamJson` keeps both figures instead of preferring one.
 *
 *   CONTAMINATION — is every row actually ours? Each row must name a session
 *   the harness itself started. A row with a foreign session id, or with none,
 *   is EXCLUDED from the totals and named in a refusal; it is never quietly
 *   counted and never quietly dropped.
 *
 * A roll-up SMALLER than the rows is a different matter and is not a refusal:
 * the runtime nets out calls it retried internally, and a retry that cost money
 * belongs in a measurement of what the task cost. It is recorded as a note with
 * both numbers, so the direction of the discrepancy stays visible.
 *
 * ===========================================================================
 * THE EVALUATOR IS COUNTED, AND COUNTED SEPARATELY
 * ===========================================================================
 *
 * The independent evaluator is a paid session the harness starts, so leaving it
 * out would mean "every controlled call is accounted for" was false. Its tokens
 * are kept under their own role and excluded from `totals`, because the
 * forecast being scored is a forecast of doing the task, not of checking it.
 * `harnessTotals` carries both, and that is the figure a cost ceiling is about.
 *
 * ===========================================================================
 * PURE
 * ===========================================================================
 *
 * No process, no socket, no filesystem, no clock. It is handed what the parser
 * saw and returns a validated ledger, so every refusal in it can be exercised
 * in a unit test without a paid call — which is the same reason the rest of
 * this directory is shaped the way it is.
 */
import {
  DirectUsageLedgerSchema,
  type ControlledSessionRole,
  type DirectRequestUsage,
  type DirectUsageLedger,
} from "@cba/contracts";

import type { CapturedResponse } from "./claude-code";

/**
 * How far the rows may fall short of the runtime's roll-up before the capture
 * is called incomplete.
 *
 * Tighter than `USAGE_RECONCILE_TOLERANCE` (2%, for two genuinely different
 * measurement systems) because these two numbers come from the same runtime
 * over the same session: they should differ by nothing at all, and 0.5% is
 * slack for integer rounding in a roll-up, not room for a missing call.
 */
export const DIRECT_USAGE_ROLLUP_TOLERANCE = 0.005;

/** What one harness-controlled session produced. */
export interface ControlledSessionCapture {
  role: ControlledSessionRole;
  /** The session id the runtime reported. Null when it reported none. */
  sessionId: string | null;
  /** Every response the stream surfaced with a usage block. */
  responses: CapturedResponse[];
  /** Responses the stream announced and reported no usage for. */
  responsesWithoutUsage: number;
  /** The runtime's own end-of-session total, computed independently of the rows. */
  rollupTotalTokens: number | null;
  /** The runtime's own cost estimate. Not a bill. */
  reportedCostUsd: number | null;
  /** The model the record declared, used only when a response names none. */
  declaredModelId: string;
}

export interface CollectDirectUsageOptions {
  /** The run every row is charged to. */
  runId: string;
  /** Every session the harness started. An empty list is itself a refusal. */
  sessions: ControlledSessionCapture[];
}

interface Accumulator {
  requestCount: number;
  uncachedInputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

function emptyAccumulator(): Accumulator {
  return {
    requestCount: 0,
    uncachedInputTokens: 0,
    cacheCreationInputTokens: 0,
    cacheReadInputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };
}

function add(into: Accumulator, row: DirectRequestUsage): void {
  into.requestCount += 1;
  into.uncachedInputTokens += row.uncachedInputTokens;
  into.cacheCreationInputTokens += row.cacheCreationInputTokens;
  into.cacheReadInputTokens += row.cacheReadInputTokens;
  into.outputTokens += row.outputTokens;
  into.totalTokens += row.totalTokens;
}

/**
 * Build the ledger.
 *
 * Always returns one, including when it refuses. A refusal that exists only as
 * a thrown exception is a refusal nobody can read six months later; this one is
 * a field on the record, and `envelopeBlockers` reads it.
 */
export function collectDirectUsage(options: CollectDirectUsageOptions): DirectUsageLedger {
  const refusals: string[] = [];
  const notes: string[] = [];
  const rows: DirectRequestUsage[] = [];
  const sessions: DirectUsageLedger["sessions"] = [];

  let completeness: DirectUsageLedger["completeness"] = "complete";
  let contamination: DirectUsageLedger["contamination"] = "clean";
  let reportedCostUsd: number | null = null;
  let sawImplementer = false;

  const runId = options.runId.trim();
  if (runId.length === 0) {
    // Cannot happen through the pipeline, which reads the id off a verified
    // frozen record. Checked anyway, because the whole association guarantee
    // rests on this string and a silent empty one would make every row's
    // `runId` field decorative.
    return DirectUsageLedgerSchema.parse({
      runId: "unassociated",
      measurementSource: "direct_api_response",
      sessions: [],
      requests: [],
      totals: emptyAccumulator(),
      byModel: [],
      harnessTotals: emptyAccumulator(),
      reportedCostUsd: null,
      completeness: "unknown",
      contamination: "unknown",
      refusals: [
        "no run id was supplied, so no model call can be charged to a run. Nothing was counted; a ledger with an anonymous total is a number waiting to be attached to whichever run reads it first.",
      ],
    });
  }

  for (const session of options.sessions) {
    if (session.role === "implementer") sawImplementer = true;

    if (session.sessionId === null) {
      contamination = "unknown";
      refusals.push(
        `the ${session.role} session reported no session id, so the ${session.responses.length} response(s) it produced cannot be shown to belong to run "${runId}" rather than to something else running at the same time.`,
      );
      continue;
    }

    let ledgerTotal = 0;
    let foreign = 0;
    let unassociated = 0;

    for (const response of session.responses) {
      if (response.sessionId === null) {
        unassociated += 1;
        continue;
      }
      if (response.sessionId !== session.sessionId) {
        foreign += 1;
        continue;
      }
      const row: DirectRequestUsage = {
        index: rows.length,
        runId,
        sessionId: session.sessionId,
        role: session.role,
        ...(response.messageId !== null ? { messageId: response.messageId } : {}),
        modelId: response.modelId ?? session.declaredModelId,
        uncachedInputTokens: response.uncachedInputTokens,
        cacheCreationInputTokens: response.cacheCreationInputTokens,
        cacheReadInputTokens: response.cacheReadInputTokens,
        outputTokens: response.outputTokens,
        totalTokens: response.totalTokens,
      };
      rows.push(row);
      ledgerTotal += row.totalTokens;
    }

    if (foreign > 0) {
      contamination = "contaminated";
      refusals.push(
        `${foreign} response(s) in the ${session.role} stream carry a session id other than "${session.sessionId}". They were NOT counted and were not discarded quietly: a model call the harness cannot place is the one thing a per-response ledger is supposed to notice.`,
      );
    }
    if (unassociated > 0) {
      contamination = contamination === "contaminated" ? "contaminated" : "unknown";
      refusals.push(
        `${unassociated} response(s) in the ${session.role} stream carry no session id at all, so they cannot be associated with run "${runId}". They were not counted.`,
      );
    }
    if (session.responsesWithoutUsage > 0) {
      completeness = "incomplete";
      refusals.push(
        `${session.responsesWithoutUsage} model response(s) in the ${session.role} stream reported no usage. The ledger is missing whatever they cost, so its total is a floor rather than a measurement.`,
      );
    }

    // The independent check. See the module header.
    if (session.rollupTotalTokens !== null) {
      const rollup = session.rollupTotalTokens;
      const slack = Math.max(1, rollup * DIRECT_USAGE_ROLLUP_TOLERANCE);
      if (ledgerTotal < rollup - slack) {
        completeness = "incomplete";
        refusals.push(
          `the ${session.role} runtime's own roll-up is ${rollup.toLocaleString("en-US")} tokens but only ${ledgerTotal.toLocaleString("en-US")} were captured across ${session.responses.length} response(s) — a shortfall of ${(rollup - ledgerTotal).toLocaleString("en-US")}. Calls were made that this harness did not see, so it cannot claim to have measured them all.`,
        );
      } else if (ledgerTotal > rollup + slack) {
        notes.push(
          `The ${session.role} per-response rows sum to ${ledgerTotal.toLocaleString("en-US")} against a runtime roll-up of ${rollup.toLocaleString("en-US")}. The rows were taken: the excess is calls the runtime retried and netted out of its own summary, and a retry that was billed is part of what the task cost. Both figures are on this record.`,
        );
      }
    } else if (session.responses.length > 0) {
      notes.push(
        `The ${session.role} runtime published no end-of-session total, so the ${session.responses.length} captured response(s) could not be checked against an independently computed figure. The rows are the only account there is of that session.`,
      );
    }

    if (session.reportedCostUsd !== null) {
      reportedCostUsd = (reportedCostUsd ?? 0) + session.reportedCostUsd;
    }

    sessions.push({
      sessionId: session.sessionId,
      role: session.role,
      requestCount: session.responses.length - foreign - unassociated,
      ledgerTotalTokens: ledgerTotal,
      rollupTotalTokens: session.rollupTotalTokens,
      reportedCostUsd: session.reportedCostUsd,
    });
  }

  if (!sawImplementer) {
    completeness = "unknown";
    refusals.push(
      "no implementing session was accounted for, so there is nothing to measure the task by. An empty ledger is not a zero-token run.",
    );
  }
  if (rows.length === 0 && refusals.length === 0) {
    completeness = "unknown";
    refusals.push(
      "not one model response carried a usage block. Recorded as unmeasured rather than as zero, because a zero here would read as a session that consumed nothing.",
    );
  }

  // ---- aggregation --------------------------------------------------------
  const harnessTotals = emptyAccumulator();
  const totals = emptyAccumulator();
  const perModel = new Map<string, Accumulator>();
  for (const row of rows) {
    add(harnessTotals, row);
    if (row.role !== "implementer") continue;
    add(totals, row);
    const existing = perModel.get(row.modelId) ?? emptyAccumulator();
    add(existing, row);
    perModel.set(row.modelId, existing);
  }

  const byModel = [...perModel.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([modelId, accumulator]) => ({ modelId, ...accumulator }));

  notes.push(
    "Counted from the `usage` block of each individual model response, by the process that issued it. No provider-side query was required, and no time window had to be proven free of other work — a call this harness did not make cannot be in this ledger.",
  );
  if (harnessTotals.totalTokens > totals.totalTokens) {
    notes.push(
      `Of ${harnessTotals.totalTokens.toLocaleString("en-US")} tokens across every controlled session, ${totals.totalTokens.toLocaleString("en-US")} are the task's and the remainder is the independent evaluator's. Only the task's are compared against the forecast; the forecast predicts the cost of doing the work, not of checking it.`,
    );
  }

  return DirectUsageLedgerSchema.parse({
    runId,
    measurementSource: "direct_api_response",
    sessions,
    requests: rows,
    totals,
    byModel,
    harnessTotals,
    reportedCostUsd,
    completeness,
    contamination,
    refusals: refusals.slice(0, 20),
    notes: notes.slice(0, 40),
  });
}

/** One line for a log. Counts and verdicts; nothing a credential could reach. */
export function describeDirectUsage(ledger: DirectUsageLedger): string {
  const head = `direct measurement: ${ledger.harnessTotals.requestCount} response(s) across ${ledger.sessions.length} controlled session(s), ${ledger.totals.totalTokens.toLocaleString("en-US")} task token(s) (${ledger.harnessTotals.totalTokens.toLocaleString("en-US")} including the evaluator) — ${ledger.completeness}/${ledger.contamination}`;
  return ledger.refusals.length === 0 ? head : `${head}; ${ledger.refusals[0]}`;
}
