/**
 * AUTOMATED AGENT EXECUTION — session telemetry, usage attribution, acceptance
 * and independent evaluation.
 *
 * ===========================================================================
 * WHAT THIS FILE IS FOR
 * ===========================================================================
 *
 * `benchmark.ts` describes what a finished measurement LOOKS like. It says
 * nothing about how the measurement was obtained, because until now it was
 * obtained by a human reading a console.
 *
 * This file is the contract for obtaining it automatically: what an agent
 * runtime reported about its own session, which slice of a provider's billing
 * the run is allowed to claim, whether that slice was contaminated by
 * unrelated work, whether the two independent token sources agree, what the
 * acceptance commands did, and what an evaluator that never saw the
 * implementer concluded.
 *
 * ===========================================================================
 * FOUR STRUCTURAL GUARANTEES, IN THE SAME STYLE AS THE RECORD
 * ===========================================================================
 *
 * 1. NO SECRET HAS A FIELD.
 *    There is no field anywhere in this file for an API key, a token, a
 *    bearer credential or an `Authorization` header, and none may be added.
 *    `apiKeyId` is an opaque provider-assigned IDENTIFIER for a key created
 *    for a benchmark batch; `apiKeyName` deliberately has no field at all,
 *    because key names in the wild are things like "fenlei-laptop" and this
 *    repository does not meter people (the same rule
 *    `ai-usage-actuals.ts` and `benchmark.ts` hold). A conforming producer
 *    cannot leak a credential through this schema, so redaction is a property
 *    of the type rather than of somebody's `console.log` discipline.
 *
 * 2. AN EVALUATION CANNOT HAVE SEEN THE IMPLEMENTER.
 *    `reusedImplementationSession` and `sawImplementerSelfAssessment` are
 *    `z.literal(false)`. There is no way to spell an evaluation that reused
 *    the implementation conversation or read the implementer's own verdict —
 *    the same mechanism `forecast.generatedBeforeExecution: z.literal(true)`
 *    uses one file over, and for the same reason: the guarantee has to survive
 *    a future caller who does not know it exists.
 *
 * 3. A CONTAMINATED WINDOW IS A REFUSAL, NOT A CAVEAT.
 *    `UsageAttributionWindowSchema` requires `contamination` to be stated, and
 *    a window that is `contaminated` or `unknown` is REQUIRED to carry a
 *    `rejectionReason`. A usage export covers a workspace over a date range,
 *    not a run; the only honest thing to do with a window that also billed
 *    somebody's unrelated experiment is to refuse it.
 *
 * 4. TOKEN SOURCES ARE RECONCILED, NEVER SILENTLY PICKED.
 *    `UsageReconciliationSchema` carries EVERY total it had and the relative
 *    difference between them. A reconciliation that names a chosen source
 *    without carrying the other sides' numbers fails validation, so "the
 *    Admin API said 3.1M" can never quietly become the record when the agent
 *    runtime said 5.8M.
 *
 * 5. A MEASUREMENT IS A LEDGER, NOT A TOTAL.
 *    `DirectUsageLedgerSchema` holds one row per model response the harness
 *    controlled — each row carrying the run id it belongs to and the session
 *    that issued it — and the schema itself checks that the rows sum to the
 *    totals. A ledger that cannot account for every call it knows about is
 *    REQUIRED to say so in `completeness`/`contamination` and to carry a
 *    refusal, and `envelopeBlockers` refuses to measure from it. That is what
 *    makes provider-side billing an optional cross-check rather than the only
 *    defensible source: the harness can count its own calls, and can show that
 *    it counted all of them.
 */
import { z } from "zod";

import { BenchmarkMeasurementSourceSchema } from "./evidence";

// ---------------------------------------------------------------------------
// Primitives (local; @cba/contracts modules do not import each other's private
// helpers, so that a change to one file's validation cannot silently loosen
// another's)
// ---------------------------------------------------------------------------

const timestamp = z.string().min(4).max(40);
const count = z.number().int().nonnegative();
const tokenCount = z.number().finite().nonnegative();
const usd = z.number().finite().nonnegative();
const hours = z.number().finite().nonnegative();
const fraction = z.number().finite().min(0).max(1);

// ---------------------------------------------------------------------------
// Agent session telemetry
// ---------------------------------------------------------------------------

/**
 * How an agent session ended.
 *
 * `limit_reached` is separate from `error` on purpose: an agent that stopped
 * because it hit a turn or cost ceiling produced a TRUNCATED execution, and
 * folding that into "error" would hide the most common way a benchmark
 * under-reports tokens.
 */
export const AgentSessionExitStatusSchema = z.enum([
  "completed",
  "error",
  "timeout",
  "aborted",
  "limit_reached",
]);
export type AgentSessionExitStatus = z.infer<typeof AgentSessionExitStatusSchema>;

/** Per-type token usage as an agent RUNTIME reports it (not a billing export). */
export const AgentReportedUsageSchema = z
  .object({
    uncachedInputTokens: tokenCount.optional(),
    cacheReadInputTokens: tokenCount.optional(),
    cacheCreationInputTokens: tokenCount.optional(),
    outputTokens: tokenCount.optional(),
    totalTokens: tokenCount.optional(),
    byModel: z
      .array(
        z
          .object({
            modelId: z.string().min(1).max(120),
            uncachedInputTokens: tokenCount.optional(),
            cacheReadInputTokens: tokenCount.optional(),
            cacheCreationInputTokens: tokenCount.optional(),
            outputTokens: tokenCount.optional(),
            totalTokens: tokenCount,
          })
          .strict(),
      )
      .max(50)
      .optional(),
  })
  .strict();
export type AgentReportedUsage = z.infer<typeof AgentReportedUsageSchema>;

/**
 * What the agent runtime said about its own session.
 *
 * Everything here is SELF-REPORTED. That is not a reason to omit it — it is
 * the only source for turn counts and API time — but it is a reason for the
 * field to be named after its source, so a reader of a record never mistakes
 * `reportedCostUsd` for a bill.
 */
export const AgentSessionTelemetrySchema = z
  .object({
    /** The runtime's own session identifier, for correlating with its logs. */
    sessionId: z.string().min(1).max(200),
    agentId: z.string().min(1).max(120),
    agentVersion: z.string().min(1).max(60),
    modelId: z.string().min(1).max(120),
    startedAt: timestamp,
    finishedAt: timestamp,
    /** Wall-clock, computed by the caller from the two timestamps above. */
    elapsedHours: hours,
    /**
     * Time the runtime says it spent waiting on the provider. Optional
     * because not every runtime reports it, and absent rather than zero when
     * it does not — a zero here would read as "the API was instantaneous".
     */
    apiDurationHours: hours.optional(),
    turnCount: count.optional(),
    /** The runtime's own cost estimate. NOT a bill; see the field name. */
    reportedCostUsd: usd.optional(),
    exitStatus: AgentSessionExitStatusSchema,
    exitCode: z.number().int().min(-256).max(256).optional(),
    usage: AgentReportedUsageSchema.optional(),
    /**
     * How many concurrent agents actually ran, when the runtime reports it.
     * The forecast's concurrency input is a PLAN; this is the observation.
     */
    observedConcurrentAgents: z.number().int().min(1).max(1000).optional(),
    toolCallCount: count.optional(),
    toolCallsByName: z.record(z.string().max(60), count).optional(),
    /**
     * Tool calls the PERMISSION SYSTEM refused, total and by tool name.
     *
     * First-class fields rather than prose in `notes`, because the validity
     * gate reads them deterministically: a denial of a tool the frozen config
     * INTENDED to grant means the executor was blocked by the harness, and a
     * run in that state is not a measurement of the task. This is exactly how
     * the first paid execution failed — lowercase tool identifiers granted
     * nothing, every Edit/Write/Bash was refused, and the only trace was prose
     * inside the agent's final message.
     */
    toolDenialCount: count.optional(),
    toolDenialsByName: z.record(z.string().max(60), count).optional(),
    /**
     * The auth source the runtime's own init event reported (e.g.
     * "ANTHROPIC_API_KEY", "none" under a claude.ai login). Optional and
     * additive (2026-08-17): this is the per-session half of the billing-route
     * proof — what the session SAID it authenticated with, beside what the
     * harness DID to its environment (`billingRoute` on the envelope).
     */
    apiKeySource: z.string().min(1).max(60).optional(),
    /**
     * Rate-limit / usage-limit signals observed in the session's stream or
     * stderr, first-class rather than buried in notes: a throttled session's
     * duration and request pacing describe the throttle as much as the task.
     * Absent means none were DETECTED — not that none occurred.
     */
    throttleEventCount: count.optional(),
    throttleEvents: z.array(z.string().min(1).max(600)).max(20).optional(),
    notes: z.array(z.string().max(1000)).max(40).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.apiDurationHours !== undefined && value.apiDurationHours > value.elapsedHours + 1e-9) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["apiDurationHours"],
        message: `apiDurationHours ${value.apiDurationHours} exceeds elapsedHours ${value.elapsedHours}; a session cannot spend more time in the API than it existed for`,
      });
    }
    const byModel = value.usage?.byModel;
    const total = value.usage?.totalTokens;
    if (byModel && byModel.length > 0 && typeof total === "number") {
      const sum = byModel.reduce((a, m) => a + m.totalTokens, 0);
      if (sum > total * 1.01 + 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["usage", "byModel"],
          message: `per-model tokens sum to ${sum} which exceeds reported totalTokens ${total}`,
        });
      }
    }
  });
export type AgentSessionTelemetry = z.infer<typeof AgentSessionTelemetrySchema>;

// ---------------------------------------------------------------------------
// Usage attribution and contamination
// ---------------------------------------------------------------------------

/**
 * Whether the billing slice this run claims is really this run's.
 *
 * `unknown` is NOT a softer `clean`. It means nobody checked, and it is
 * treated exactly as `contaminated` is: the window is rejected and the reason
 * is recorded. A benchmark whose denominator might include somebody else's
 * afternoon is not a benchmark.
 */
export const UsageContaminationSchema = z.enum(["clean", "contaminated", "unknown"]);
export type UsageContamination = z.infer<typeof UsageContaminationSchema>;

export const UsageAttributionWindowSchema = z
  .object({
    /** Inclusive bounds of the slice being claimed. */
    from: timestamp,
    to: timestamp,
    /**
     * Provider-assigned key IDENTIFIER. Never the secret, and there is
     * deliberately no field for the key's NAME — see guarantee 1.
     */
    apiKeyId: z.string().max(120).optional(),
    workspaceId: z.string().max(120).optional(),
    /** Models the query was filtered to. Empty means "all models in the window". */
    modelIds: z.array(z.string().min(1).max(120)).max(50).optional(),
    /** Did the operator assert this key/workspace ran nothing else? */
    isolationClaimed: z.boolean(),
    contamination: UsageContaminationSchema,
    /** Rows inside the window that belong to something other than this run. */
    foreignRowCount: count,
    foreignTokens: tokenCount.optional(),
    /** Rows that were inside the window and did belong to this run. */
    attributedRowCount: count,
    /** Required unless the window is clean. */
    rejectionReason: z.string().min(1).max(2000).nullable(),
    notes: z.array(z.string().max(1000)).max(40).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.contamination !== "clean" && value.rejectionReason === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionReason"],
        message: `contamination is "${value.contamination}" but no rejectionReason is given; a window that is not demonstrably clean must say what is wrong with it`,
      });
    }
    if (value.contamination === "clean" && value.foreignRowCount > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contamination"],
        message: `window is marked clean but carries ${value.foreignRowCount} foreign row(s); a window with unrelated usage in it is contaminated`,
      });
    }
    if (value.from > value.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to"],
        message: `attribution window starts after it ends: ${value.from}..${value.to}`,
      });
    }
  });
export type UsageAttributionWindow = z.infer<typeof UsageAttributionWindowSchema>;

/** Is this window allowed to produce a measurement? */
export function attributionWindowIsUsable(window: UsageAttributionWindow): boolean {
  return window.contamination === "clean";
}

// ---------------------------------------------------------------------------
// Direct per-response measurement
// ---------------------------------------------------------------------------

/**
 * Which harness-controlled session issued a request.
 *
 * Both are paid model calls the runner started, so both must be accounted for
 * (guarantee 5). They are kept APART because they measure different things: the
 * implementer's tokens are the cost of the task, which is what the forecast is
 * scored against, and the evaluator's tokens are the cost of checking the task,
 * which is harness overhead. Summing them into one number would inflate every
 * measured record by however much the checking happened to cost.
 */
export const ControlledSessionRoleSchema = z.enum(["implementer", "evaluator"]);
export type ControlledSessionRole = z.infer<typeof ControlledSessionRoleSchema>;

/** Token counts as one API response reported them. */
const directTokenFields = {
  uncachedInputTokens: tokenCount,
  cacheCreationInputTokens: tokenCount,
  cacheReadInputTokens: tokenCount,
  outputTokens: tokenCount,
  totalTokens: tokenCount,
};

/** Relative slack allowed when a set of rows is checked against its own total. */
export const DIRECT_USAGE_SUM_TOLERANCE = 0.001;

function checkPartsSumToTotal(
  value: {
    uncachedInputTokens: number;
    cacheCreationInputTokens: number;
    cacheReadInputTokens: number;
    outputTokens: number;
    totalTokens: number;
  },
  ctx: z.RefinementCtx,
): void {
  const sum =
    value.uncachedInputTokens +
    value.cacheCreationInputTokens +
    value.cacheReadInputTokens +
    value.outputTokens;
  if (Math.abs(sum - value.totalTokens) > Math.max(1, value.totalTokens * DIRECT_USAGE_SUM_TOLERANCE)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["totalTokens"],
      message: `the token types sum to ${sum} but totalTokens says ${value.totalTokens}; a ledger whose own arithmetic does not close cannot be checked against anything else`,
    });
  }
}

/**
 * ONE MODEL RESPONSE.
 *
 * `runId` is on every row rather than only on the ledger, and that is the
 * mechanism behind "every controlled request is associated with the run": a row
 * cannot be constructed without naming the run it belongs to, so a response the
 * harness could not associate has nowhere to go except a refusal.
 *
 * There is no field for the request or response BODY, the prompt, the reply, or
 * any header — the same rule guarantee 1 holds for credentials. This is an
 * accounting row, not a transcript.
 */
export const DirectRequestUsageSchema = z
  .object({
    /** Position in the order the harness observed them, 0-based. */
    index: count,
    /** The benchmark run this call is charged to. Required; see guarantee 5. */
    runId: z.string().min(1).max(120),
    /** The harness-controlled session that issued it. */
    sessionId: z.string().min(1).max(200),
    role: ControlledSessionRoleSchema,
    /** The provider's own id for the response, when the runtime surfaced it. */
    messageId: z.string().min(1).max(200).optional(),
    modelId: z.string().min(1).max(120),
    /**
     * The tool_use id of the SUBAGENT task this response belongs to, when the
     * runtime spawned one (2026-08-17, sub-c1): sidechain responses are real
     * session consumption but are EXCLUDED from the runtime's `result.usage`
     * roll-up, which covers the main conversation chain only. Absent for
     * main-chain responses — which is every response of every record before
     * the first subagent-bearing session.
     */
    parentToolUseId: z.string().min(1).max(200).optional(),
    ...directTokenFields,
    /**
     * When the stream stamped its events: the FIRST and LAST moments this
     * response was observed arriving. The stream emits one event per content
     * block, each with its own timestamp, so `firstEventAt` approximates when
     * the response started streaming and `lastEventAt` when its final block
     * was seen. Optional and ADDITIVE (2026-08-15): rows captured before
     * per-request timing existed carry neither, and absence means "the stream
     * did not say" — never "instantaneous".
     */
    firstEventAt: timestamp.optional(),
    lastEventAt: timestamp.optional(),
    /**
     * Milliseconds from the PREVIOUS counted response's last observed event to
     * this response's first, within the same session: the observed gap in
     * which tool execution and the request round-trip happened. Derived from
     * stream timestamps alone — no clock of this package's is involved — and
     * absent on a session's first response or when either timestamp is
     * missing. This is the raw material of the hours/latency model.
     */
    interResponseLatencyMs: z.number().int().nonnegative().optional(),
    /**
     * `tool_use` blocks observed on THIS response's content, deduplicated by
     * block id. Present only when the stream surfaced the response's content:
     * 0 means "content observed, no tool call"; absence means "content never
     * observed", which is not the same claim.
     */
    toolUseCount: count.optional(),
    toolUseByName: z.record(z.string().max(60), count).optional(),
  })
  .strict()
  .superRefine(checkPartsSumToTotal)
  .superRefine((value, ctx) => {
    if (
      value.firstEventAt !== undefined &&
      value.lastEventAt !== undefined &&
      Number.isFinite(Date.parse(value.firstEventAt)) &&
      Number.isFinite(Date.parse(value.lastEventAt)) &&
      Date.parse(value.firstEventAt) > Date.parse(value.lastEventAt)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lastEventAt"],
        message: `firstEventAt ${value.firstEventAt} is after lastEventAt ${value.lastEventAt}; a response cannot finish being observed before it started`,
      });
    }
    if (value.toolUseByName !== undefined) {
      if (value.toolUseCount === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["toolUseByName"],
          message: "toolUseByName is present without toolUseCount; the by-name split must accompany the count it decomposes",
        });
      } else {
        const sum = Object.values(value.toolUseByName).reduce((a, b) => a + b, 0);
        if (sum !== value.toolUseCount) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["toolUseByName"],
            message: `toolUseByName sums to ${sum} but toolUseCount says ${value.toolUseCount}`,
          });
        }
      }
    }
  });
export type DirectRequestUsage = z.infer<typeof DirectRequestUsageSchema>;

export const DirectUsageTotalsSchema = z
  .object({ requestCount: count, ...directTokenFields })
  .strict()
  .superRefine(checkPartsSumToTotal);
export type DirectUsageTotals = z.infer<typeof DirectUsageTotalsSchema>;

export const DirectUsageByModelSchema = z
  .object({ modelId: z.string().min(1).max(120), requestCount: count, ...directTokenFields })
  .strict()
  .superRefine(checkPartsSumToTotal);
export type DirectUsageByModel = z.infer<typeof DirectUsageByModelSchema>;

/**
 * One session the harness started, and what it is known to have consumed.
 *
 * `rollupTotalTokens` is the runtime's own end-of-session figure, kept beside
 * the ledger's sum precisely so the two can disagree visibly. A roll-up larger
 * than the sum means the session made calls the harness did not see.
 */
export const ControlledSessionAccountSchema = z
  .object({
    sessionId: z.string().min(1).max(200),
    role: ControlledSessionRoleSchema,
    requestCount: count,
    /** Sum over this session's ledger rows. */
    ledgerTotalTokens: tokenCount,
    /** The runtime's own roll-up for the same session. Null when it reported none. */
    rollupTotalTokens: tokenCount.nullable(),
    /** The runtime's own cost estimate. NOT a bill. Null when it reported none. */
    reportedCostUsd: usd.nullable(),
  })
  .strict();
export type ControlledSessionAccount = z.infer<typeof ControlledSessionAccountSchema>;

/** Is every controlled call accounted for? `unknown` is treated as `incomplete`. */
export const DirectUsageCompletenessSchema = z.enum(["complete", "incomplete", "unknown"]);
export type DirectUsageCompleteness = z.infer<typeof DirectUsageCompletenessSchema>;

/**
 * THE LEDGER: every model response the harness controlled, counted at the
 * response rather than inferred from a bill.
 *
 * This is what makes an Admin API key optional. The Admin Usage API answers
 * "what did this organisation spend between these two times", which is only
 * this run's number when nothing else was running — hence a dedicated key, a
 * dedicated workspace, and a contamination check. The ledger answers "what did
 * the calls I made cost", which needs no isolation at all, because a call the
 * harness did not make is not in it.
 *
 * The two remaining risks are answered by the two verdicts:
 *
 *   `completeness`   did I see every call MY OWN sessions made? Checked against
 *                    the runtime's roll-up, which is computed independently.
 *   `contamination`  is every row I have actually mine? Checked by requiring
 *                    each row to name a session the harness started.
 */
export const DirectUsageLedgerSchema = z
  .object({
    /** The run every row is charged to. */
    runId: z.string().min(1).max(120),
    /**
     * Fixed. A ledger is `direct_api_response` by construction, and spelling it
     * on the object means a reader of a serialised record does not have to know
     * which producer wrote it to know what the number is.
     */
    measurementSource: z.literal("direct_api_response"),
    /** Every session the harness started, whether or not it produced rows. */
    sessions: z.array(ControlledSessionAccountSchema).max(20),
    /** One row per captured response, in observation order. */
    requests: z.array(DirectRequestUsageSchema).max(2000),
    /**
     * The TASK's consumption: rows whose role is `implementer`. This is the
     * quantity a forecast of the task is scored against.
     */
    totals: DirectUsageTotalsSchema,
    byModel: z.array(DirectUsageByModelSchema).max(50),
    /**
     * EVERY controlled call, implementer and evaluator together. What the batch
     * actually spent, which is the figure a cost ceiling is about.
     */
    harnessTotals: DirectUsageTotalsSchema,
    /**
     * TRUE when the totals' OUTPUT component was taken from the runtime's
     * final roll-up rather than summed from the rows.
     *
     * The stream reports per-message output as progressive snapshots; the
     * final figure exists only in the roll-up. Under this flag the rows'
     * input/cache sums must still EQUAL the totals (that identity is the
     * completeness proof), while the output total may exceed the rows'
     * snapshots — never the other way around.
     */
    outputFinalizedFromRollup: z.boolean().optional(),
    /** Roll-up of the runtime's own cost estimates. Null when none reported. */
    reportedCostUsd: usd.nullable(),
    completeness: DirectUsageCompletenessSchema,
    contamination: UsageContaminationSchema,
    /**
     * Why this ledger may not be measured from. Required unless it is both
     * complete and clean — the same rule `UsageAttributionWindowSchema` holds
     * for a window, for the same reason.
     */
    refusals: z.array(z.string().min(1).max(2000)).max(20),
    notes: z.array(z.string().max(1000)).max(40).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

    if ((value.completeness !== "complete" || value.contamination !== "clean") && value.refusals.length === 0) {
      issue(
        ["refusals"],
        `completeness is "${value.completeness}" and contamination is "${value.contamination}", but no refusal is recorded; a ledger that is not demonstrably whole must say what is missing from it`,
      );
    }
    if (value.completeness === "complete" && value.contamination === "clean" && value.refusals.length > 0) {
      issue(
        ["refusals"],
        "the ledger claims to be complete and clean while carrying refusals; one of the two is wrong",
      );
    }

    if (value.requests.length !== value.harnessTotals.requestCount) {
      issue(
        ["harnessTotals", "requestCount"],
        `harnessTotals.requestCount is ${value.harnessTotals.requestCount} but ${value.requests.length} row(s) are recorded; the total must be over the rows that are here, not over rows that were dropped`,
      );
    }

    // Arithmetic. The rows are the evidence; the totals are a convenience, and
    // a convenience that disagrees with its evidence is worse than no total.
    //
    // Under `outputFinalizedFromRollup` the comparison is COMPONENT-AWARE:
    // input/cache sums must match the rows (that identity is the completeness
    // proof), while output may exceed the rows' streamed snapshots — the final
    // figure lives in the roll-up, not in any row. It may never be less.
    const finalized = value.outputFinalizedFromRollup === true;
    const checkAgainstRows = (
      rows: DirectRequestUsage[],
      totals: z.infer<typeof DirectUsageTotalsSchema>,
      path: string,
    ) => {
      const sums = {
        uncached: rows.reduce((a, row) => a + row.uncachedInputTokens, 0),
        cacheCreation: rows.reduce((a, row) => a + row.cacheCreationInputTokens, 0),
        cacheRead: rows.reduce((a, row) => a + row.cacheReadInputTokens, 0),
        output: rows.reduce((a, row) => a + row.outputTokens, 0),
        total: rows.reduce((a, row) => a + row.totalTokens, 0),
      };
      if (!finalized) {
        if (Math.abs(sums.total - totals.totalTokens) > Math.max(1, sums.total * DIRECT_USAGE_SUM_TOLERANCE)) {
          issue(
            [path, "totalTokens"],
            `the ${rows.length} row(s) sum to ${sums.total} but ${path} says ${totals.totalTokens}`,
          );
        }
        return;
      }
      const inputSlack = Math.max(1, (sums.uncached + sums.cacheCreation + sums.cacheRead) * DIRECT_USAGE_SUM_TOLERANCE);
      const inputDelta =
        Math.abs(sums.uncached - totals.uncachedInputTokens) +
        Math.abs(sums.cacheCreation - totals.cacheCreationInputTokens) +
        Math.abs(sums.cacheRead - totals.cacheReadInputTokens);
      if (inputDelta > inputSlack) {
        issue(
          [path, "uncachedInputTokens"],
          `${path}'s input/cache components disagree with the rows by ${inputDelta} token(s); under outputFinalizedFromRollup those components must still equal the rows — that identity is the completeness proof`,
        );
      }
      if (totals.outputTokens < sums.output) {
        issue(
          [path, "outputTokens"],
          `${path}.outputTokens ${totals.outputTokens} is LESS than the rows' streamed snapshots ${sums.output}; the final output may exceed snapshots, never trail them`,
        );
      }
    };
    checkAgainstRows(value.requests, value.harnessTotals, "harnessTotals");
    const implementerRows = value.requests.filter((row) => row.role === "implementer");
    checkAgainstRows(implementerRows, value.totals, "totals");
    if (implementerRows.length !== value.totals.requestCount) {
      issue(
        ["totals", "requestCount"],
        `totals.requestCount is ${value.totals.requestCount} but ${implementerRows.length} implementer row(s) are recorded`,
      );
    }

    // The one component no row can verify is the roll-up-finalized OUTPUT, so
    // it gets an upper bound of its own: the harness cannot have spent more
    // than every session's own roll-up combined. Without this, the inflation
    // vector simply moves from duplicate rows (refused above) to the output
    // aggregate.
    const rollups = value.sessions.map((entry) => entry.rollupTotalTokens);
    if (
      value.completeness === "complete" &&
      rollups.length > 0 &&
      rollups.every((total): total is number => total !== null)
    ) {
      const rollupSum = rollups.reduce((a, b) => a + b, 0);
      if (value.harnessTotals.totalTokens > rollupSum + Math.max(1, rollupSum * DIRECT_USAGE_SUM_TOLERANCE)) {
        issue(
          ["harnessTotals", "totalTokens"],
          `harnessTotals.totalTokens ${value.harnessTotals.totalTokens} exceeds the sum of every session's own roll-up (${rollupSum}); the ledger claims more than the runtimes admit to`,
        );
      }
    }

    // Duplicate message ids among counted rows would mean the same API
    // response was counted more than once — the exact defect that inflated
    // the first measured run by two thirds. The producer deduplicates; this
    // is the backstop that keeps a regression from becoming a record.
    const seenMessageIds = new Set<string>();
    for (const [index, row] of value.requests.entries()) {
      if (row.messageId === undefined) continue;
      const key = `${row.sessionId}:${row.messageId}`;
      if (seenMessageIds.has(key)) {
        issue(
          ["requests", index, "messageId"],
          `message ${row.messageId} appears more than once for session ${row.sessionId}; one API response may be counted once`,
        );
      }
      seenMessageIds.add(key);
    }

    const byModelSum = value.byModel.reduce((a, entry) => a + entry.totalTokens, 0);
    if (
      value.byModel.length > 0 &&
      Math.abs(byModelSum - value.totals.totalTokens) > Math.max(1, byModelSum * DIRECT_USAGE_SUM_TOLERANCE)
    ) {
      issue(
        ["byModel"],
        `byModel sums to ${byModelSum} which does not match totals.totalTokens ${value.totals.totalTokens}`,
      );
    }

    // Every row must name a session the ledger declares. A row pointing at a
    // session the harness never started is the shape of a foreign call, and it
    // is caught by the type rather than by whoever reads the record next.
    const declared = new Set(value.sessions.map((session) => session.sessionId));
    for (const [index, row] of value.requests.entries()) {
      if (row.runId !== value.runId) {
        issue(
          ["requests", index, "runId"],
          `row ${index} is charged to run "${row.runId}" but this ledger is for "${value.runId}"`,
        );
      }
      if (!declared.has(row.sessionId)) {
        issue(
          ["requests", index, "sessionId"],
          `row ${index} names session "${row.sessionId}", which is not one of the sessions this run started; an unassociated call cannot be counted as this run's`,
        );
      }
    }
  });
export type DirectUsageLedger = z.infer<typeof DirectUsageLedgerSchema>;

/**
 * May a measurement be taken from this ledger?
 *
 * The direct analogue of `attributionWindowIsUsable`, and deliberately just as
 * strict: `unknown` is not a softer `complete`.
 */
export function directUsageIsMeasurable(ledger: DirectUsageLedger): boolean {
  return ledger.completeness === "complete" && ledger.contamination === "clean";
}

// ---------------------------------------------------------------------------
// Multi-source reconciliation
// ---------------------------------------------------------------------------

/**
 * How the independent token counts relate.
 *
 * `single_source` is honest and common — the Admin API needs an organisation
 * Admin key that an individual account cannot even provision, and the runtime
 * reports a roll-up the Admin API cannot break down per session. `disagree`
 * does NOT block a record: it records the disagreement, every number it had,
 * and which one was taken, because a silent pick is the failure mode this
 * schema exists to prevent.
 */
export const UsageAgreementSchema = z.enum(["agree", "disagree", "single_source", "no_source"]);
export type UsageAgreement = z.infer<typeof UsageAgreementSchema>;

/** Relative difference above which two token totals are reported as disagreeing. */
export const USAGE_RECONCILE_TOLERANCE = 0.02;

export const UsageReconciliationSchema = z
  .object({
    /**
     * What the harness counted from every controlled response, one row at a
     * time. Null when no usable ledger was built.
     *
     * OPTIONAL rather than required-and-nullable so that records frozen before
     * per-response measurement existed still validate. Absent means the
     * producer had no ledger concept at all; `null` means it had one and it
     * yielded nothing.
     */
    directMeasuredTotalTokens: tokenCount.nullable().optional(),
    /** The agent runtime's own end-of-session roll-up. Null when it reported none. */
    agentReportedTotalTokens: tokenCount.nullable(),
    /** What the provider's Admin Usage API returned. Null when unavailable. */
    adminApiTotalTokens: tokenCount.nullable(),
    agreement: UsageAgreementSchema,
    /**
     * The LARGEST pairwise |a - b| / max(a, b) among the totals that are
     * present. Null unless at least two are. Reported even when they agree, so
     * "they agreed" is a number rather than a claim.
     *
     * Largest rather than a single pair, because with three sources the useful
     * question is "how far apart is my worst pair", and averaging would let one
     * agreeing pair hide a disagreeing one.
     */
    relativeDifference: z.number().finite().min(0).nullable(),
    /** The number that went into the record. Null when neither source produced one. */
    chosenTotalTokens: tokenCount.nullable(),
    chosenSource: BenchmarkMeasurementSourceSchema.nullable(),
    /** Why that source, in one sentence. Required whenever a choice was made. */
    chosenBecause: z.string().min(1).max(1000).nullable(),
    notes: z.array(z.string().max(1000)).max(40).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const presentCount = [
      value.directMeasuredTotalTokens ?? null,
      value.agentReportedTotalTokens,
      value.adminApiTotalTokens,
    ].filter((total) => total !== null).length;
    const comparable = presentCount >= 2;
    if (comparable && value.relativeDifference === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["relativeDifference"],
        message:
          "more than one token source is present but no relative difference is recorded; sources must be reconciled rather than compared informally",
      });
    }
    if ((value.agreement === "agree" || value.agreement === "disagree") && !comparable) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["agreement"],
        message: `agreement is "${value.agreement}" but only one source is present; that is "single_source"`,
      });
    }
    if (value.chosenSource === "direct_api_response" && !value.directMeasuredTotalTokens) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["chosenSource"],
        message:
          "the chosen source is the per-response ledger, but no directMeasuredTotalTokens is recorded; the number a record rests on must be on the record",
      });
    }
    if (value.chosenTotalTokens !== null && value.chosenBecause === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["chosenBecause"],
        message:
          "a token total was chosen but no reason is recorded; silently choosing between two disagreeing sources is the failure this schema exists to prevent",
      });
    }
    if (value.chosenTotalTokens !== null && value.chosenSource === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["chosenSource"],
        message: "a token total was chosen but no source is named for it",
      });
    }
  });
export type UsageReconciliation = z.infer<typeof UsageReconciliationSchema>;

// ---------------------------------------------------------------------------
// Acceptance
// ---------------------------------------------------------------------------

export const AcceptanceCommandResultSchema = z
  .object({
    command: z.string().min(1).max(400),
    exitCode: z.number().int().min(-256).max(256),
    durationSeconds: z.number().finite().nonnegative(),
    passed: z.boolean(),
    /**
     * Tail of the command's output, for a human diagnosing a failure.
     * Bounded, because a full test log in a committed record is noise that
     * makes the diff between two runs unreadable.
     */
    outputTail: z.string().max(4000).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.passed !== (value.exitCode === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["passed"],
        message: `passed=${value.passed} contradicts exitCode=${value.exitCode}`,
      });
    }
  });
export type AcceptanceCommandResult = z.infer<typeof AcceptanceCommandResultSchema>;

export const AcceptanceCriterionResultSchema = z
  .object({
    /** Index into `task.acceptanceCriteria`, so a result cannot drift off its criterion. */
    index: z.number().int().min(0).max(39),
    criterion: z.string().min(1).max(600),
    status: z.enum(["passed", "failed", "not_evaluated"]),
    /**
     * What was OBSERVED. Required, including for `not_evaluated`, where the
     * honest evidence is "no command or inspection covers this criterion".
     */
    evidence: z.string().min(1).max(2000),
  })
  .strict();
export type AcceptanceCriterionResult = z.infer<typeof AcceptanceCriterionResultSchema>;

/**
 * The deterministic half of the verdict: commands that either exited zero or
 * did not. No model is involved anywhere in this object.
 */
export const DeterministicAcceptanceSchema = z
  .object({
    commands: z.array(AcceptanceCommandResultSchema).max(40),
    allPassed: z.boolean(),
    /** Files the run changed, relative to the measurement baseline. */
    changedFiles: z.array(z.string().min(1).max(400)).max(500),
    /** Changed files that no `expectedChangeSurface` glob covers. */
    unexpectedChangedFiles: z.array(z.string().min(1).max(400)).max(500),
    /** Present only when the task declared an expected change surface. */
    changeSurfaceChecked: z.boolean(),
    /**
     * TRUE when the run changed more files than the lists above may carry, and
     * they were truncated rather than the measurement being destroyed.
     *
     * The first paid execution died exactly here: dependency setup mutated 787
     * package-store files, the 500-element cap threw, and the whole pipeline —
     * session, usage, ledger, record — was lost with it. An acceptance limit is
     * allowed to REJECT a candidate result; it is not allowed to erase the
     * evidence that the run happened. A record carrying this flag is a
     * structured failure (`change_surface_exceeded`), never calibration
     * evidence, and the validity gate refuses it.
     */
    changeSurfaceExceeded: z.boolean().optional(),
    /** The real count before truncation. Required when the flag is set. */
    totalChangedFileCount: count.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.changeSurfaceExceeded === true) {
      if (value.totalChangedFileCount === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["totalChangedFileCount"],
          message:
            "changeSurfaceExceeded is set but the real file count is not; a truncation that hides its own size reads as a complete list",
        });
      } else if (value.totalChangedFileCount < value.changedFiles.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["totalChangedFileCount"],
          message: `totalChangedFileCount ${value.totalChangedFileCount} is smaller than the ${value.changedFiles.length} file(s) actually listed`,
        });
      }
    }
    const derived = value.commands.length > 0 && value.commands.every((c) => c.passed);
    if (value.commands.length > 0 && value.allPassed !== derived) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["allPassed"],
        message: `allPassed=${value.allPassed} contradicts the individual command results`,
      });
    }
    if (!value.changeSurfaceChecked && value.unexpectedChangedFiles.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["unexpectedChangedFiles"],
        message:
          "unexpected changed files are listed but changeSurfaceChecked is false; without a declared change surface there is nothing to call unexpected",
      });
    }
  });
export type DeterministicAcceptance = z.infer<typeof DeterministicAcceptanceSchema>;

// ---------------------------------------------------------------------------
// Independent evaluation
// ---------------------------------------------------------------------------

/**
 * What an evaluator that never met the implementer concluded.
 *
 * The two `z.literal(false)` fields are guarantee 2. They are not
 * documentation: a producer that reused the implementation session cannot
 * construct a value of this type, so the isolation survives a future caller
 * who has forgotten why it matters.
 */
export const IndependentEvaluationSchema = z
  .object({
    evaluatorId: z.string().min(1).max(120),
    /** The evaluator's own session id — necessarily different from the implementer's. */
    evaluatorSessionId: z.string().min(1).max(200),
    evaluatorModelId: z.string().min(1).max(120),
    evaluatedAt: timestamp,

    /** Guarantee 2, spelled as a type. */
    reusedImplementationSession: z.literal(false),
    sawImplementerSelfAssessment: z.literal(false),

    /**
     * The evaluator's tool policy. One value today, and an enum rather than a
     * boolean so a future policy is a new NAME rather than a silent widening
     * of what "read-only" meant on old records.
     */
    toolPolicy: z.literal("read_only_plus_tests"),

    /** The evaluator's verdict. Independent of anything the implementer said. */
    taskCompleted: z.boolean(),
    criteria: z.array(AcceptanceCriterionResultSchema).min(1).max(40),
    completedScopeFraction: fraction,

    /** Changes the evaluator judged unrelated to the task, with paths. */
    unrelatedFileChanges: z.array(z.string().min(1).max(400)).max(200),

    /**
     * Why, in observable terms. At least one sentence — an evaluation that
     * reaches a verdict and records no evidence for it is an opinion.
     */
    findings: z.array(z.string().min(1).max(2000)).min(1).max(50),

    /** Inputs the evaluator was given, named so the isolation is auditable. */
    inputsProvided: z
      .array(
        z.enum([
          "task_statement",
          "acceptance_criteria",
          "starting_commit",
          "final_diff",
          "acceptance_command_results",
          "repository_checkout",
        ]),
      )
      .min(1)
      .max(6),
  })
  .strict()
  .superRefine((value, ctx) => {
    const scored = value.criteria.filter((c) => c.status !== "not_evaluated");
    if (value.taskCompleted && scored.some((c) => c.status === "failed")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["taskCompleted"],
        message:
          "taskCompleted is true while at least one acceptance criterion is marked failed; the verdict must follow the criteria it is built from",
      });
    }
    const indices = value.criteria.map((c) => c.index);
    if (new Set(indices).size !== indices.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["criteria"],
        message: "two criterion results share an index; each criterion is scored exactly once",
      });
    }
  });
export type IndependentEvaluation = z.infer<typeof IndependentEvaluationSchema>;

// ---------------------------------------------------------------------------
// The execution envelope
// ---------------------------------------------------------------------------

/**
 * WHICH BUDGET A RUN'S MODEL CALLS ACTUALLY WENT TO, with the evidence.
 *
 * Exists because `claude_subscription` (2026-08-17) is a distinct billing
 * REGIME: the spawned CLI sessions run without ANTHROPIC_API_KEY in their
 * child environment and authenticate with the machine's claude.ai login, so
 * the marginal invoice is ~zero and every dollar figure on such a record is
 * NOTIONAL (composition x rate card), never an invoice.
 *
 * The proof is two-sided, and both sides are recorded: what the harness DID
 * (`apiKeyOmittedFromChildEnv`, the pre-spawn login probe) and what each
 * session SAID (the init event's `apiKeySource`, kept per role). A session
 * that reports having used the API key under a subscription declaration is a
 * VIOLATION, and `envelopeBlockers` refuses to measure from the run — the
 * numbers may be fine, but they belong to a different regime than the record
 * claims.
 *
 * PII rule: the login probe's output includes the account email and org name.
 * They have NO field here and must never be recorded — this repository does
 * not meter people (guarantee 1). `loggedIn`, `authMethod` and
 * `subscriptionType` are the whole of what the record may keep.
 */
export const BillingRouteSchema = z
  .object({
    declaredMode: z.enum(["subscription", "api_credits", "claude_subscription"]),
    /**
     * Did the harness strip the token family from the SUBSCRIPTION-billED
     * session's (implementer's) child env? Per the E-reviewed protocol
     * (2026-08-17) the EVALUATOR deliberately keeps the api_credits
     * environment — the judge bills identically across regimes, so a
     * cross-regime comparison never compares two different evaluators.
     */
    apiKeyOmittedFromChildEnv: z.boolean(),
    /** The pre-spawn login probe (`claude auth status`), PII-free. */
    probe: z
      .object({
        attempted: z.boolean(),
        loggedIn: z.boolean().nullable(),
        authMethod: z.string().max(60).nullable(),
        subscriptionType: z.string().max(60).nullable(),
      })
      .strict()
      .optional(),
    /** role -> the `apiKeySource` that session's own init event reported. */
    observedApiKeySources: z.record(z.string().max(20), z.string().max(60)).optional(),
    /**
     * What the runtime said the sessions cost. A rate multiplication under
     * ANY auth route; under a subscription login it may be zero or a figure,
     * and it is never an invoice.
     */
    reportedCostUsd: usd.nullable().optional(),
    /**
     * Composition x list prices at a pricing snapshot. Null when it could not
     * be derived at record time; never silently substituted by the reported
     * figure. Covers the SUBSCRIPTION-billed (implementer) session only.
     */
    notionalCostUsd: usd.nullable().optional(),
    /**
     * What the EVALUATOR invoiced on api_credits (2026-08-17: the evaluator
     * is the verifier constant — it always bills credits, never the
     * subscription, so cross-regime comparisons rest on an identically-billed
     * judge). Null when the runtime reported no figure for it.
     */
    evaluatorInvoicedUsd: usd.nullable().optional(),
    /** Route violations. Non-empty means the record must not be measured. */
    violations: z.array(z.string().min(1).max(600)).max(10).optional(),
    notes: z.array(z.string().max(1000)).max(20).optional(),
  })
  .strict();
export type BillingRoute = z.infer<typeof BillingRouteSchema>;

/**
 * Everything the automated runner observed, in one object, attached to a
 * record alongside the measured outcome.
 *
 * Deliberately SEPARATE from `outcome`: the outcome is the six numbers a
 * forecast is scored against, and it must stay readable by someone who does
 * not care how the run was orchestrated. This is the provenance behind those
 * six numbers, and every field in it names its own source.
 */
export const AgentExecutionEnvelopeSchema = z
  .object({
    /** Which orchestrator produced this, and at which version. */
    runnerId: z.string().min(1).max(120),
    runnerVersion: z.string().min(1).max(40),
    /**
     * The Node.js runtime the HARNESS itself ran under (e.g. "v20.17.0").
     * Not the agent's version — that is `session.agentVersion`. Recorded so
     * that a measurement made by a different harness runtime is
     * distinguishable from one made by this one. Optional and additive:
     * records produced by runner versions before 1.1.0 do not carry it.
     */
    harnessNodeVersion: z.string().min(1).max(40).optional(),
    /**
     * `dry_run` means NOTHING was executed and NO provider call was made. It
     * is a first-class mode, not a failure: the whole flow is exercised
     * end-to-end with no paid call anywhere, and a record produced this way
     * can never be evidence.
     */
    mode: z.enum(["dry_run", "live"]),
    isolatedCheckoutPath: z.string().max(400).optional(),
    startingCommitSha: z.string().min(7).max(40),
    /**
     * The MEASUREMENT BASELINE: a local commit created in the throwaway
     * checkout AFTER dependency installation and BEFORE the agent started.
     *
     * The change surface and the evaluator's diff are taken against this, not
     * against `startingCommitSha`, because "what did the agent change" and
     * "what did dependency setup change" are different questions and the first
     * paid execution conflated them — `pnpm install` mutated 787 tracked
     * package-store files that then appeared as the agent's work. Setup
     * artifacts belong to setup by construction, not by a filter list someone
     * has to maintain.
     */
    setupCommitSha: z.string().min(7).max(40).optional(),
    session: AgentSessionTelemetrySchema.optional(),
    /**
     * The per-response ledger. The PRIMARY measurement, and the reason a live
     * run needs no Admin API key.
     *
     * Optional because a dry run has none and a record transcribed by a human
     * has none. Its ABSENCE on a live run is a blocker (`envelopeBlockers`),
     * not a shrug.
     */
    directUsage: DirectUsageLedgerSchema.optional(),
    /** The provider-side cross-check, when an Admin key made one possible. */
    attributionWindow: UsageAttributionWindowSchema.optional(),
    reconciliation: UsageReconciliationSchema.optional(),
    acceptance: DeterministicAcceptanceSchema.optional(),
    evaluation: IndependentEvaluationSchema.optional(),
    /**
     * The billing regime and its evidence. Recorded ONLY for runs declared
     * under the subscription route; api_credits records predating (and
     * following) this field carry nothing here and mean what they always did.
     */
    billingRoute: BillingRouteSchema.optional(),
    /** Credentials the runner LOOKED FOR — names only, values never read into a field. */
    credentialsPresent: z.record(z.string().max(80), z.boolean()).optional(),
    /** Capabilities the runner could not exercise, and exactly what was missing. */
    missingCapabilities: z.array(z.string().min(1).max(600)).max(40).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.mode === "dry_run" && value.session !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["session"],
        message:
          "a dry run carries no agent session telemetry; if a session really ran, the mode is live",
      });
    }
    if (value.mode === "dry_run" && value.reconciliation !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reconciliation"],
        message: "a dry run reconciles nothing, because it queried nothing",
      });
    }
    if (value.mode === "dry_run" && value.directUsage !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["directUsage"],
        message:
          "a dry run has no per-response ledger, because it issued no responses to count",
      });
    }
    if (value.directUsage && value.session && value.directUsage.sessions.length > 0) {
      const known = new Set(value.directUsage.sessions.map((entry) => entry.sessionId));
      if (!known.has(value.session.sessionId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["directUsage", "sessions"],
          message: `the ledger accounts for ${[...known].join(", ")} but the session telemetry describes "${value.session.sessionId}"; the run being measured and the run being counted must be the same run`,
        });
      }
    }
  });
export type AgentExecutionEnvelope = z.infer<typeof AgentExecutionEnvelopeSchema>;

/**
 * May this envelope's run produce a MEASURED outcome?
 *
 * All structural: it really executed, the session finished rather than being
 * truncated by a limit, SOME token source is trustworthy, and an independent
 * evaluator reached a verdict. Returns the reasons rather than a boolean so a
 * refusal can be recorded in the record's own `blockedOn`.
 *
 * THE ADMIN WINDOW IS NO LONGER LOAD-BEARING, AND THAT IS THE POINT.
 *
 * A contaminated or unknown attribution window used to block unconditionally,
 * which meant a run without an organisation Admin key could never be measured —
 * and an Individual Console account cannot provision one at all. It now blocks
 * only when the provider-side figure is the ONLY source: with a complete,
 * uncontaminated per-response ledger the window is a cross-check that failed,
 * and a failed cross-check is recorded rather than fatal. The strictness moved
 * rather than loosened — it now sits on the ledger, which is checkable without
 * anybody's permission.
 */
export function envelopeBlockers(envelope: AgentExecutionEnvelope): string[] {
  const blockers: string[] = [];
  const ledger = envelope.directUsage;
  const directUsable = ledger !== undefined && directUsageIsMeasurable(ledger);

  if (envelope.mode === "dry_run") {
    blockers.push(
      "the run was a dry run: no agent executed, no provider was called, and nothing was measured",
    );
  }
  if (envelope.mode === "live" && envelope.session === undefined) {
    blockers.push("no agent session telemetry was captured, so the execution cannot be described");
  }
  if (envelope.session && envelope.session.exitStatus === "limit_reached") {
    blockers.push(
      "the agent session stopped at a configured limit, so its token total is a truncation rather than the cost of the task",
    );
  }
  if (envelope.mode === "live" && envelope.session !== undefined && ledger === undefined) {
    blockers.push(
      "no per-response usage ledger was built, so the run's model calls cannot be shown to have been counted or associated with it; a total nobody can decompose into the calls that produced it is not a measurement",
    );
  }
  if (ledger !== undefined && !directUsable) {
    blockers.push(
      `the per-response ledger is ${ledger.completeness}/${ledger.contamination}: ${ledger.refusals[0] ?? "no reason recorded"}`,
    );
  }
  if (
    envelope.attributionWindow &&
    !attributionWindowIsUsable(envelope.attributionWindow) &&
    !directUsable
  ) {
    blockers.push(
      `the usage attribution window is ${envelope.attributionWindow.contamination} and there is no usable per-response ledger to fall back on: ${envelope.attributionWindow.rejectionReason ?? "no reason recorded"}`,
    );
  }
  if (envelope.evaluation === undefined) {
    blockers.push(
      "no independent evaluation exists; a measured outcome is written only after a separate evaluator session and the deterministic tests have both finished",
    );
  }
  // A run whose sessions demonstrably billed a different route than the
  // record declares is mislabeled evidence: the numbers may be sound, but
  // they belong to another regime, and a regime label is part of what a
  // measured record asserts.
  if (envelope.billingRoute !== undefined && (envelope.billingRoute.violations?.length ?? 0) > 0) {
    blockers.push(
      `the declared billing route (${envelope.billingRoute.declaredMode}) was violated: ${envelope.billingRoute.violations?.[0] ?? ""}`,
    );
  }
  return blockers;
}
