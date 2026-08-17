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
 * There is no netted-retries allowance in either direction any more: the
 * identity is exact, and a mismatch — up or down — is a call the ledger cannot
 * prove anything about. A run can be lost to that refusal; it can no longer be
 * miscounted by it.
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
 * Retired: completeness is now proven by the EXACT input/cache identity
 * against the roll-up, not by a tolerance. Kept exported so older callers
 * fail to compile against a removed name rather than silently importing
 * undefined, and documented as unused.
 * @deprecated the identity check replaced tolerance-based completeness.
 */
export const DIRECT_USAGE_ROLLUP_TOLERANCE = 0.005;

/** What one harness-controlled session produced. */
export interface ControlledSessionCapture {
  role: ControlledSessionRole;
  /** The session id the runtime reported. Null when it reported none. */
  sessionId: string | null;
  /** One row per API MESSAGE (the parser deduplicates by message id). */
  responses: CapturedResponse[];
  /** Messages the stream announced and reported no usage for. */
  responsesWithoutUsage: number;
  /** The runtime's own end-of-session total, computed independently of the rows. */
  rollupTotalTokens: number | null;
  /**
   * The roll-up's COMPONENTS. Input/cache figures are stable per message, so
   * their row sums must EQUAL these — the identity that proves every call was
   * seen. Output exists in its final form only here; the rows carry streamed
   * snapshots.
   */
  rollupUsage: {
    uncachedInputTokens: number;
    cacheCreationInputTokens: number;
    cacheReadInputTokens: number;
    outputTokens: number;
  } | null;
  /**
   * The runtime's per-model whole-session totals. `rollupUsage` covers the
   * MAIN CHAIN only (sub-c1 finding), so a session that spawned subagents
   * can be proven whole only against this.
   */
  modelUsageRollup: Array<{
    modelId: string;
    uncachedInputTokens: number;
    cacheCreationInputTokens: number;
    cacheReadInputTokens: number;
    outputTokens: number;
    reportedCostUsd: number | null;
  }> | null;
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
  /** Per-session final-output corrections, applied to the totals after the loop. */
  const outputCorrections: Array<{
    role: ControlledSessionRole;
    delta: number;
    models: string[];
  }> = [];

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
    // The previous COUNTED row's last observed event, for the per-request
    // latency derivation. Foreign and unassociated rows do not advance it:
    // they are excluded evidence, and a latency measured from evidence the
    // ledger refused would smuggle that evidence back in as timing.
    let previousLastEventAt: string | null = null;
    let sawNonMonotonicTimestamps = false;

    for (const response of session.responses) {
      if (response.sessionId === null) {
        unassociated += 1;
        continue;
      }
      if (response.sessionId !== session.sessionId) {
        foreign += 1;
        continue;
      }
      // Observed stream gap since the previous counted response: tool
      // execution plus the request round-trip. Derived from the stream's own
      // timestamps — this module still reads no clock — and omitted, never
      // zeroed, when either side is missing or the stream's clock ran
      // backwards.
      let interResponseLatencyMs: number | null = null;
      if (previousLastEventAt !== null && response.firstEventAt !== null) {
        const delta = Date.parse(response.firstEventAt) - Date.parse(previousLastEventAt);
        if (Number.isFinite(delta) && delta >= 0) interResponseLatencyMs = Math.round(delta);
        else if (Number.isFinite(delta)) sawNonMonotonicTimestamps = true;
      }
      const row: DirectRequestUsage = {
        index: rows.length,
        runId,
        sessionId: session.sessionId,
        role: session.role,
        ...(response.messageId !== null ? { messageId: response.messageId } : {}),
        ...(response.parentToolUseId !== null
          ? { parentToolUseId: response.parentToolUseId }
          : {}),
        modelId: response.modelId ?? session.declaredModelId,
        uncachedInputTokens: response.uncachedInputTokens,
        cacheCreationInputTokens: response.cacheCreationInputTokens,
        cacheReadInputTokens: response.cacheReadInputTokens,
        outputTokens: response.outputTokens,
        totalTokens: response.totalTokens,
        ...(response.firstEventAt !== null ? { firstEventAt: response.firstEventAt } : {}),
        ...(response.lastEventAt !== null ? { lastEventAt: response.lastEventAt } : {}),
        ...(interResponseLatencyMs !== null ? { interResponseLatencyMs } : {}),
        ...(response.toolUseCount !== null ? { toolUseCount: response.toolUseCount } : {}),
        ...(response.toolUseCount !== null && response.toolUseByName !== null
          ? { toolUseByName: response.toolUseByName }
          : {}),
      };
      rows.push(row);
      ledgerTotal += row.totalTokens;
      if (response.lastEventAt !== null) previousLastEventAt = response.lastEventAt;
    }

    if (sawNonMonotonicTimestamps) {
      notes.push(
        `the ${session.role} stream's event timestamps are not monotonic; per-request latency was omitted wherever the gap came out negative, because a negative latency is a clock artifact rather than a measurement.`,
      );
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

    // THE COMPLETENESS PROOF — an exact identity, not a tolerance.
    //
    // Input and cache figures are stable across a message's streamed events,
    // so row sums must EQUAL roll-up components token for token. CHAIN-AWARE
    // since sub-c1 (2026-08-17): the runtime's `result.usage` roll-up covers
    // the MAIN CONVERSATION CHAIN ONLY — a session that spawned subagent
    // tasks streams the sidechain's responses too, and comparing ALL rows to
    // a main-only roll-up mis-reads real consumption as phantom calls (the
    // sub-c1 evaluator: main rows equal the roll-up exactly; 22 sidechain
    // rows are the entire discrepancy). So:
    //
    //   MAIN rows   must equal `rollupUsage` exactly (the old identity).
    //   SIDE rows   must be covered by `modelUsageRollup`, the per-model
    //               whole-session figure — the only place they exist. A
    //               remainder above the rows is consumption that produced no
    //               stream events (background calls, e.g. haiku title
    //               generation) and is REFUSED as incomplete, not shrugged
    //               at: it is real usage this ledger cannot decompose.
    const counted = rows.filter((row) => row.sessionId === session.sessionId);
    const mainCounted = counted.filter((row) => row.parentToolUseId === undefined);
    const sideCounted = counted.filter((row) => row.parentToolUseId !== undefined);
    const sumOf = (subset: DirectRequestUsage[]) => ({
      uncached: subset.reduce((total, row) => total + row.uncachedInputTokens, 0),
      cacheCreation: subset.reduce((total, row) => total + row.cacheCreationInputTokens, 0),
      cacheRead: subset.reduce((total, row) => total + row.cacheReadInputTokens, 0),
      output: subset.reduce((total, row) => total + row.outputTokens, 0),
    });
    const countedSums = sumOf(counted);
    const mainSums = sumOf(mainCounted);
    // What the session ACCOUNT reports as the runtime's own roll-up. For a
    // single-chain session this is `result.usage`'s total, as ever. For a
    // sidechain-bearing session it becomes the per-model WHOLE-SESSION total
    // below — the main-only figure would make the contract's inflation bound
    // ("the ledger claims more than the runtimes admit to") refuse honest
    // sidechain consumption.
    let accountRollupTotal = session.rollupTotalTokens;
    if (session.rollupUsage !== null) {
      const rollup = session.rollupUsage;
      const mismatches: string[] = [];
      if (mainSums.uncached !== rollup.uncachedInputTokens) {
        mismatches.push(`uncached input ${mainSums.uncached.toLocaleString("en-US")} vs ${rollup.uncachedInputTokens.toLocaleString("en-US")}`);
      }
      if (mainSums.cacheCreation !== rollup.cacheCreationInputTokens) {
        mismatches.push(`cache creation ${mainSums.cacheCreation.toLocaleString("en-US")} vs ${rollup.cacheCreationInputTokens.toLocaleString("en-US")}`);
      }
      if (mainSums.cacheRead !== rollup.cacheReadInputTokens) {
        mismatches.push(`cache read ${mainSums.cacheRead.toLocaleString("en-US")} vs ${rollup.cacheReadInputTokens.toLocaleString("en-US")}`);
      }
      if (mismatches.length > 0) {
        completeness = "incomplete";
        refusals.push(
          `the ${session.role} MAIN-CHAIN rows' input/cache sums do not equal the runtime's final roll-up (${mismatches.join("; ")}). These components are stable per message and the roll-up covers exactly the main chain, so this identity holding is the proof that every main-chain call was seen — it does not hold, and the difference is a call this ledger cannot account for.`,
        );
      } else if (sideCounted.length === 0) {
        // ---- no sidechain: the original single-chain accounting ----------
        if (countedSums.output > rollup.outputTokens) {
          completeness = "incomplete";
          refusals.push(
            `the ${session.role} rows' streamed output snapshots sum to ${countedSums.output.toLocaleString("en-US")}, MORE than the runtime's final output total ${rollup.outputTokens.toLocaleString("en-US")}. A snapshot cannot exceed the final it converges to, so this accounting is inconsistent and refused.`,
          );
        } else {
          const delta = rollup.outputTokens - countedSums.output;
          outputCorrections.push({
            role: session.role,
            delta,
            models: [...new Set(counted.map((row) => row.modelId))],
          });
          if (delta > 0) {
            notes.push(
              `The ${session.role} session's final output total (${rollup.outputTokens.toLocaleString("en-US")}) exceeds the streamed per-response snapshots (${countedSums.output.toLocaleString("en-US")}) by ${delta.toLocaleString("en-US")} token(s). Streamed usage reports output as of each event, so the FINAL figure is taken from the runtime's own roll-up; the rows keep their snapshots as per-response lower bounds, and the input/cache identity above is what proves no call is missing.`,
            );
          }
        }
      } else if (session.modelUsageRollup === null) {
        completeness = "incomplete";
        refusals.push(
          `the ${session.role} session spawned subagent tasks (${sideCounted.length} sidechain response(s)) but the runtime published no per-model roll-up to verify them against; the main-chain identity holds, and the sidechain remains unproven.`,
        );
      } else {
        // ---- sidechain verification against the whole-session figure -----
        const whole = session.modelUsageRollup.reduce(
          (acc, entry) => ({
            uncached: acc.uncached + entry.uncachedInputTokens,
            cacheCreation: acc.cacheCreation + entry.cacheCreationInputTokens,
            cacheRead: acc.cacheRead + entry.cacheReadInputTokens,
            output: acc.output + entry.outputTokens,
          }),
          { uncached: 0, cacheCreation: 0, cacheRead: 0, output: 0 },
        );
        accountRollupTotal = whole.uncached + whole.cacheCreation + whole.cacheRead + whole.output;
        const overCoverage =
          countedSums.uncached > whole.uncached ||
          countedSums.cacheCreation > whole.cacheCreation ||
          countedSums.cacheRead > whole.cacheRead;
        const unsurfaced = {
          uncached: whole.uncached - countedSums.uncached,
          cacheCreation: whole.cacheCreation - countedSums.cacheCreation,
          cacheRead: whole.cacheRead - countedSums.cacheRead,
        };
        if (overCoverage) {
          completeness = "incomplete";
          refusals.push(
            `the ${session.role} rows sum to MORE than the runtime's own per-model whole-session totals; the accounting is inconsistent and refused.`,
          );
        } else if (
          unsurfaced.uncached > 0 ||
          unsurfaced.cacheCreation > 0 ||
          unsurfaced.cacheRead > 0
        ) {
          completeness = "incomplete";
          refusals.push(
            `the ${session.role} session's per-model roll-up exceeds every streamed row combined by ${unsurfaced.uncached.toLocaleString("en-US")} uncached / ${unsurfaced.cacheCreation.toLocaleString("en-US")} cache-creation / ${unsurfaced.cacheRead.toLocaleString("en-US")} cache-read token(s): calls that produced NO stream events (background model calls are one known shape). The main chain and the ${sideCounted.length} sidechain row(s) are accounted for; this remainder is not, so the capture is a floor rather than a proof.`,
          );
        } else {
          // Sidechain fully covered: finalize output from the whole-session
          // figure, which is the only one that includes the sidechain's.
          if (countedSums.output > whole.output) {
            completeness = "incomplete";
            refusals.push(
              `the ${session.role} rows' streamed output snapshots exceed the per-model whole-session output total; the accounting is inconsistent and refused.`,
            );
          } else {
            const delta = whole.output - countedSums.output;
            outputCorrections.push({
              role: session.role,
              delta,
              models: [...new Set(counted.map((row) => row.modelId))],
            });
            notes.push(
              `The ${session.role} session spawned subagent tasks: ${sideCounted.length} sidechain response(s) are counted as consumption and verified against the runtime's per-model roll-up (the main-chain-only result roll-up cannot see them). Final output is taken from the per-model figure for the same reason.`,
            );
          }
        }
      }
    } else if (session.responses.length > 0) {
      completeness = completeness === "incomplete" ? "incomplete" : "unknown";
      refusals.push(
        `the ${session.role} runtime published no final usage roll-up, so the capture cannot be PROVEN whole: without the input/cache identity a missing call is invisible, and the streamed output snapshots systematically undercount finals. Refused rather than assumed complete.`,
      );
    }

    // A session that produced NO countable rows has nothing for the identity
    // to bite on — it can hold vacuously (0 == 0) while a roll-up smuggles a
    // total in through the output correction. The rows are the evidence, and
    // a session with no rows has none.
    if (counted.length === 0 && session.responses.length === 0) {
      completeness = "unknown";
      refusals.push(
        `the ${session.role} session produced no countable response rows; a ledger entry with no rows has no evidence, whatever its roll-up says.`,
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
      rollupTotalTokens: accountRollupTotal,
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

  // ---- apply the final-output corrections ---------------------------------
  //
  // Only when the identity held for that session. Each delta lands on the
  // aggregate(s) it belongs to; per-model attribution is possible only when
  // the session served one model, and the by-model breakdown is DROPPED (with
  // a note) rather than guessed at when it served several.
  let byModelAttributable = true;
  let outputFinalizedFromRollup = false;
  for (const correction of outputCorrections) {
    if (correction.delta <= 0) continue;
    outputFinalizedFromRollup = true;
    const bump = (into: Accumulator) => {
      into.outputTokens += correction.delta;
      into.totalTokens += correction.delta;
    };
    bump(harnessTotals);
    if (correction.role === "implementer") {
      bump(totals);
      if (correction.models.length === 1) {
        const entry = perModel.get(correction.models[0]);
        if (entry) bump(entry);
        else byModelAttributable = false;
      } else {
        byModelAttributable = false;
      }
    }
  }
  if (!byModelAttributable) {
    notes.push(
      "The per-model breakdown is omitted: a final-output correction could not be attributed to a single model, and apportioning it would invent a per-model figure nobody measured.",
    );
  }

  const byModel = byModelAttributable
    ? [...perModel.entries()]
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([modelId, accumulator]) => ({ modelId, ...accumulator }))
    : [];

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
    ...(outputFinalizedFromRollup ? { outputFinalizedFromRollup: true } : {}),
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
