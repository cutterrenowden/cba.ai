/**
 * THE LEDGER, AND THE THINGS IT IS SUPPOSED TO REFUSE.
 *
 * The claim this file has to earn is "every model call the harness made is in
 * the ledger, and the totals are the rows". Two halves, and the second one is
 * the easy half:
 *
 *   TOTALS RECONCILE — the rows sum to `totals`, `totals` to `byModel`, the
 *   implementer's share to the record's `actualTotalTokens`, and the whole
 *   thing to the runtime's independently computed roll-up. Asserted below and
 *   ALSO enforced by `DirectUsageLedgerSchema`, so a producer that got the
 *   arithmetic wrong cannot construct one.
 *
 *   EVERY CALL IS CAPTURED — which cannot be proven by counting rows, because
 *   the failure being guarded against is a call that left no row. It is proven
 *   negatively: each way a call can go missing has a test here showing the
 *   ledger REFUSES rather than reporting a plausible smaller number. A capture
 *   that cannot fail is a capture nobody should believe.
 */
import { describe, expect, it } from "vitest";

import {
  AgentExecutionEnvelopeSchema,
  DirectUsageLedgerSchema,
  directUsageIsMeasurable,
  envelopeBlockers,
  type IndependentEvaluation,
} from "@cba/contracts";

import { parseStreamJson, type CapturedResponse } from "./claude-code";
import { collectDirectUsage, type ControlledSessionCapture } from "./direct-usage";
import {
  EVAL_TOTAL_TOKENS,
  EVAL_SESSION_ID,
  IMPL_MODEL_ID,
  IMPL_SESSION_ID,
  IMPL_TOTAL_TOKENS,
  agentStreamJson,
  evaluatorStreamJson,
} from "./test-fixtures";

const RUN_ID = "cba-ai-layer1--fixture-task--r1";

function captureFrom(
  stdout: string,
  role: "implementer" | "evaluator",
): ControlledSessionCapture {
  const parsed = parseStreamJson(stdout, { exitCode: 0, timedOut: false });
  return {
    role,
    sessionId: parsed.sessionId,
    responses: parsed.responses,
    responsesWithoutUsage: parsed.responsesWithoutUsage,
    rollupTotalTokens: parsed.rollupTotalTokens,
    rollupUsage: parsed.rollupUsage,
    modelUsageRollup: parsed.modelUsageRollup,
    reportedCostUsd: parsed.reportedCostUsd,
    declaredModelId: IMPL_MODEL_ID,
  };
}

function implementer(options: Parameters<typeof agentStreamJson>[0] = {}) {
  return captureFrom(agentStreamJson(options), "implementer");
}

function evaluator() {
  return captureFrom(evaluatorStreamJson(), "evaluator");
}

function ledgerFor(...sessions: ControlledSessionCapture[]) {
  return collectDirectUsage({ runId: RUN_ID, sessions });
}

/** A minimal passing evaluation, so a blocker test isolates the thing it tests. */
const EVALUATION: IndependentEvaluation = {
  evaluatorId: "cba-benchmark-independent-evaluator",
  evaluatorSessionId: EVAL_SESSION_ID,
  evaluatorModelId: IMPL_MODEL_ID,
  evaluatedAt: "2026-08-04T10:00:00Z",
  reusedImplementationSession: false,
  sawImplementerSelfAssessment: false,
  toolPolicy: "read_only_plus_tests",
  taskCompleted: true,
  criteria: [{ index: 0, criterion: "the tests pass", status: "passed", evidence: "exit 0" }],
  completedScopeFraction: 1,
  unrelatedFileChanges: [],
  findings: ["one criterion, checked"],
  inputsProvided: ["task_statement", "final_diff"],
};

// ===========================================================================
// The parser keeps every response, and keeps the roll-up separately
// ===========================================================================

describe("per-response capture", () => {
  it("emits one row per model response, with its own token counts", () => {
    const parsed = parseStreamJson(agentStreamJson(), { exitCode: 0, timedOut: false });
    expect(parsed.responses).toHaveLength(3);
    expect(parsed.responses.map((r) => r.totalTokens)).toEqual([55_400, 457_300, 458_300]);
    expect(parsed.responses[0].messageId).toBe("msg_0");
    expect(parsed.responses[0].modelId).toBe(IMPL_MODEL_ID);
  });

  it("keeps the runtime's roll-up as a SEPARATE number rather than replacing it", () => {
    // The whole detection mechanism depends on these two being computed
    // independently. A parser that returned one number could not notice a gap.
    const parsed = parseStreamJson(agentStreamJson(), { exitCode: 0, timedOut: false });
    const summed = parsed.responses.reduce((a, r) => a + r.totalTokens, 0);
    expect(parsed.rollupTotalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(summed).toBe(IMPL_TOTAL_TOKENS);
    expect(parsed.rollupTotalTokens).not.toBeNull();
  });

  it("counts an announced response that reported no usage", () => {
    const parsed = parseStreamJson(agentStreamJson({ dropUsageFromOneResponse: true }), {
      exitCode: 0,
      timedOut: false,
    });
    expect(parsed.responses).toHaveLength(2);
    expect(parsed.responsesWithoutUsage).toBe(1);
    expect(parsed.warnings.join(" ")).toContain("no usage block");
  });
});

// ===========================================================================
// Totals reconcile
// ===========================================================================

describe("the totals are the rows", () => {
  it("sums the implementer's responses into the task's total", () => {
    const ledger = ledgerFor(implementer());
    expect(directUsageIsMeasurable(ledger)).toBe(true);
    expect(ledger.totals.requestCount).toBe(3);
    expect(ledger.totals.totalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(ledger.requests.reduce((a, r) => a + r.totalTokens, 0)).toBe(IMPL_TOTAL_TOKENS);
  });

  it("keeps the per-type breakdown consistent with the total", () => {
    const { totals } = ledgerFor(implementer());
    expect(
      totals.uncachedInputTokens +
        totals.cacheCreationInputTokens +
        totals.cacheReadInputTokens +
        totals.outputTokens,
    ).toBe(totals.totalTokens);
    expect(totals.uncachedInputTokens).toBe(1_000);
    expect(totals.cacheCreationInputTokens).toBe(50_000);
    expect(totals.cacheReadInputTokens).toBe(900_000);
    expect(totals.outputTokens).toBe(20_000);
  });

  it("groups by model without losing or inventing a token", () => {
    const { byModel, totals } = ledgerFor(implementer());
    expect(byModel).toHaveLength(1);
    expect(byModel[0].modelId).toBe(IMPL_MODEL_ID);
    expect(byModel.reduce((a, m) => a + m.totalTokens, 0)).toBe(totals.totalTokens);
    expect(byModel[0].requestCount).toBe(3);
  });

  it("counts the evaluator, and keeps it out of the task's total", () => {
    const ledger = ledgerFor(implementer(), evaluator());
    expect(directUsageIsMeasurable(ledger)).toBe(true);
    expect(ledger.requests).toHaveLength(4);
    expect(ledger.totals.totalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(ledger.harnessTotals.totalTokens).toBe(IMPL_TOTAL_TOKENS + EVAL_TOTAL_TOKENS);
    expect(ledger.sessions.map((s) => s.sessionId)).toEqual([IMPL_SESSION_ID, EVAL_SESSION_ID]);
    // Cost is summed across everything the harness started.
    expect(ledger.reportedCostUsd).toBeCloseTo(4.9, 6);
    expect(ledger.notes?.join(" ")).toContain("not of checking it");
  });

  it("charges every row to the run, so no row can be reused by another one", () => {
    const ledger = ledgerFor(implementer(), evaluator());
    expect(ledger.runId).toBe(RUN_ID);
    expect(ledger.requests.every((row) => row.runId === RUN_ID)).toBe(true);
    expect(ledger.measurementSource).toBe("direct_api_response");
  });
});

// ===========================================================================
// Every way a call can go missing
// ===========================================================================

describe("a call that cannot be accounted for is a refusal", () => {
  it("REFUSES when the roll-up knows about tokens the responses did not carry", () => {
    // 400k of hidden input in the roll-up breaks the input/cache identity —
    // the exact signature of a call the stream never surfaced.
    const ledger = ledgerFor(implementer({ hiddenCallTokens: 400_000 }));
    expect(ledger.completeness).toBe("incomplete");
    expect(directUsageIsMeasurable(ledger)).toBe(false);
    expect(ledger.refusals.join(" ")).toContain("do not equal the runtime's final roll-up");
    expect(ledger.refusals.join(" ")).toContain("every main-chain call was seen");
  });

  it("REFUSES when a response reported no usage", () => {
    const ledger = ledgerFor(implementer({ dropUsageFromOneResponse: true }));
    expect(ledger.completeness).toBe("incomplete");
    expect(ledger.refusals.join(" ")).toContain("reported no usage");
    // And it does not report the smaller number as if it were the answer.
    expect(ledger.totals.totalTokens).toBeLessThan(IMPL_TOTAL_TOKENS);
    expect(directUsageIsMeasurable(ledger)).toBe(false);
  });

  it("REFUSES a response stamped with a session the harness never started", () => {
    const ledger = ledgerFor(implementer({ foreignSessionOnOneResponse: true }));
    expect(ledger.contamination).toBe("contaminated");
    expect(ledger.refusals.join(" ")).toContain("session id other than");
    // Excluded from the totals rather than quietly counted...
    expect(ledger.requests).toHaveLength(2);
    // ...and the foreign session is not smuggled into the accounting either.
    expect(ledger.sessions.map((s) => s.sessionId)).toEqual([IMPL_SESSION_ID]);
  });

  it("REFUSES a response with no session id at all", () => {
    const ledger = ledgerFor(implementer({ unassociatedOneResponse: true }));
    expect(ledger.contamination).toBe("unknown");
    expect(ledger.refusals.join(" ")).toContain("no session id at all");
    expect(directUsageIsMeasurable(ledger)).toBe(false);
  });

  it("REFUSES a session that never identified itself", () => {
    const capture = implementer();
    const ledger = ledgerFor({ ...capture, sessionId: null });
    expect(ledger.contamination).toBe("unknown");
    expect(ledger.refusals.join(" ")).toContain("reported no session id");
  });

  it("REFUSES a ledger with no implementing session in it", () => {
    const ledger = ledgerFor(evaluator());
    expect(ledger.completeness).toBe("unknown");
    expect(ledger.refusals.join(" ")).toContain("nothing to measure the task by");
  });

  it("REFUSES an empty capture rather than reporting zero tokens", () => {
    const empty: ControlledSessionCapture = {
      role: "implementer",
      sessionId: IMPL_SESSION_ID,
      responses: [],
      responsesWithoutUsage: 0,
      rollupTotalTokens: null,
      rollupUsage: null,
      modelUsageRollup: null,
      reportedCostUsd: null,
      declaredModelId: IMPL_MODEL_ID,
    };
    const ledger = ledgerFor(empty);
    expect(ledger.totals.totalTokens).toBe(0);
    expect(ledger.completeness).toBe("unknown");
    expect(ledger.refusals.join(" ")).toContain("no countable response rows");
  });

  it("REFUSES a run id it does not have", () => {
    const ledger = collectDirectUsage({ runId: "   ", sessions: [implementer()] });
    expect(ledger.completeness).toBe("unknown");
    expect(ledger.contamination).toBe("unknown");
    expect(ledger.requests).toEqual([]);
    expect(ledger.refusals.join(" ")).toContain("no model call can be charged to a run");
  });
});

// ===========================================================================
// Discrepancies that are NOT refusals
// ===========================================================================

describe("the identity is exact, in both directions", () => {
  it("REFUSES rows whose input/cache EXCEED the roll-up — excess is as unaccountable as shortfall", () => {
    // Under the identity there is no "netted retries" allowance: a mismatch in
    // either direction is a call the ledger cannot prove anything about.
    const capture = implementer();
    const shrunk = {
      ...capture,
      rollupUsage: {
        ...(capture.rollupUsage as NonNullable<typeof capture.rollupUsage>),
        cacheReadInputTokens:
          (capture.rollupUsage as NonNullable<typeof capture.rollupUsage>).cacheReadInputTokens - 300_000,
      },
    };
    const ledger = ledgerFor(shrunk);
    expect(ledger.completeness).toBe("incomplete");
    expect(directUsageIsMeasurable(ledger)).toBe(false);
    expect(ledger.refusals.join(" ")).toContain("do not equal the runtime's final roll-up");
  });

  it("REFUSES a session the runtime never totalled — wholeness cannot be proven without the identity", () => {
    const capture = implementer({ noRollup: true });
    const ledger = ledgerFor(capture);
    expect(directUsageIsMeasurable(ledger)).toBe(false);
    expect(ledger.completeness).toBe("unknown");
    expect(ledger.refusals.join(" ")).toContain("cannot be PROVEN whole");
  });

  it("takes final OUTPUT from the roll-up when snapshots lag, and says so", () => {
    // Streamed per-message output undercounts finals; the identity on
    // input/cache proves completeness and the output aggregate comes from the
    // one place the final figure exists.
    const ledger = ledgerFor(implementer({ streamedOutputLag: 150 }));
    expect(directUsageIsMeasurable(ledger)).toBe(true);
    expect(ledger.outputFinalizedFromRollup).toBe(true);
    expect(ledger.totals.totalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(ledger.totals.outputTokens).toBe(20_000);
    const rowsOutput = ledger.requests
      .filter((row) => row.role === "implementer")
      .reduce((total, row) => total + row.outputTokens, 0);
    expect(rowsOutput).toBeLessThan(20_000);
    expect(ledger.notes?.join(" ")).toContain("taken from the runtime's own roll-up");
  });

  it("REFUSES snapshots that exceed the final output — a snapshot cannot pass what it converges to", () => {
    const capture = implementer();
    const lowered = {
      ...capture,
      rollupUsage: {
        ...(capture.rollupUsage as NonNullable<typeof capture.rollupUsage>),
        outputTokens: 10_000,
      },
      rollupTotalTokens: IMPL_TOTAL_TOKENS - 10_000,
    };
    const ledger = ledgerFor(lowered);
    expect(ledger.completeness).toBe("incomplete");
    expect(ledger.refusals.join(" ")).toContain("accounting is inconsistent");
  });

  it("DEDUPLICATES the stream's one-event-per-content-block repetition", () => {
    // The exact shape that inflated the third paid run by two thirds: the
    // same message's usage emitted three times. One message, one row.
    const ledger = ledgerFor(implementer({ duplicateEventsPerMessage: 3 }));
    expect(ledger.requests).toHaveLength(3);
    expect(ledger.totals.totalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(directUsageIsMeasurable(ledger)).toBe(true);
  });
});

// ===========================================================================
// The contract refuses what the collector would never build
// ===========================================================================

describe("the schema is the backstop", () => {
  const base = () => JSON.parse(JSON.stringify(ledgerFor(implementer())));

  it("rejects totals that do not match the rows", () => {
    const broken = base();
    broken.totals.totalTokens += 5_000;
    expect(() => DirectUsageLedgerSchema.parse(broken)).toThrow(/row\(s\) sum to/);
  });

  it("rejects a row charged to a different run", () => {
    const broken = base();
    broken.requests[0].runId = "some-other-run";
    expect(() => DirectUsageLedgerSchema.parse(broken)).toThrow(/charged to run/);
  });

  it("rejects a row naming a session the ledger does not declare", () => {
    const broken = base();
    broken.requests[0].sessionId = "a-session-nobody-started";
    expect(() => DirectUsageLedgerSchema.parse(broken)).toThrow(/not one of the sessions/);
  });

  it("rejects an incomplete ledger that records no reason", () => {
    const broken = base();
    broken.completeness = "incomplete";
    broken.refusals = [];
    expect(() => DirectUsageLedgerSchema.parse(broken)).toThrow(/no refusal is recorded/);
  });

  it("rejects a ledger that claims to be clean while carrying refusals", () => {
    const broken = base();
    broken.refusals = ["something was wrong"];
    expect(() => DirectUsageLedgerSchema.parse(broken)).toThrow(/one of the two is wrong/);
  });

  it("rejects a row whose own token types do not add up", () => {
    const broken = base();
    broken.requests[0].outputTokens += 1_000;
    expect(() => DirectUsageLedgerSchema.parse(broken)).toThrow(/arithmetic does not close/);
  });

  it("rejects a ledger whose rows were dropped from the count", () => {
    const broken = base();
    const dropped = broken.requests.pop() as { totalTokens: number };
    broken.harnessTotals.totalTokens -= dropped.totalTokens;
    broken.totals.totalTokens -= dropped.totalTokens;
    expect(() => DirectUsageLedgerSchema.parse(broken)).toThrow(/requestCount/);
  });
});

// ===========================================================================
// What the ledger changes about whether a record may be measured
// ===========================================================================

describe("the admin window stops being load-bearing", () => {
  const envelope = (extra: Record<string, unknown>) =>
    AgentExecutionEnvelopeSchema.parse({
      runnerId: "r",
      runnerVersion: "1",
      mode: "live",
      startingCommitSha: "55b3ef1",
      session: {
        sessionId: IMPL_SESSION_ID,
        agentId: "claude-code",
        agentVersion: "2.1.222",
        modelId: IMPL_MODEL_ID,
        startedAt: "2026-08-04T09:00:00.000Z",
        finishedAt: "2026-08-04T09:24:00.000Z",
        elapsedHours: 0.4,
        exitStatus: "completed",
      },
      evaluation: EVALUATION,
      ...extra,
    });

  const contaminatedWindow = {
    from: "2026-08-04T09:00:00.000Z",
    to: "2026-08-04T09:25:00.000Z",
    isolationClaimed: true,
    contamination: "contaminated" as const,
    foreignRowCount: 2,
    attributedRowCount: 1,
    rejectionReason: "somebody else was billing on this key during the window",
  };

  it("does NOT block a record whose ledger is complete, even with a refused window", () => {
    const blockers = envelopeBlockers(
      envelope({
        directUsage: ledgerFor(implementer(), evaluator()),
        attributionWindow: contaminatedWindow,
      }),
    );
    expect(blockers).toEqual([]);
  });

  it("DOES block when the refused window is the only source left", () => {
    const blockers = envelopeBlockers(
      envelope({
        directUsage: ledgerFor(implementer({ hiddenCallTokens: 400_000 })),
        attributionWindow: contaminatedWindow,
      }),
    );
    expect(blockers.join(" ")).toContain("per-response ledger is incomplete");
    expect(blockers.join(" ")).toContain("no usable per-response ledger to fall back on");
  });

  it("blocks a live run that built no ledger at all", () => {
    const blockers = envelopeBlockers(envelope({}));
    expect(blockers.join(" ")).toContain("no per-response usage ledger was built");
  });

  it("refuses an envelope whose ledger describes a different session", () => {
    expect(() =>
      envelope({ directUsage: ledgerFor({ ...evaluator(), role: "implementer" }) }),
    ).toThrow(/the run being measured and the run being counted/);
  });

  it("refuses a dry run that somehow carries a ledger", () => {
    expect(() =>
      AgentExecutionEnvelopeSchema.parse({
        runnerId: "r",
        runnerVersion: "1",
        mode: "dry_run",
        startingCommitSha: "55b3ef1",
        directUsage: ledgerFor(implementer()),
      }),
    ).toThrow(/issued no responses to count/);
  });
});

// ===========================================================================
// No credential, and no field one could reach
// ===========================================================================

describe("what a ledger cannot contain", () => {
  it("has no field for a prompt, a reply, a header or a key", () => {
    const serialized = JSON.stringify(ledgerFor(implementer(), evaluator()));
    for (const forbidden of ["prompt", "apiKey", "api_key", "authorization", "sk-ant", "header"]) {
      expect(serialized.toLowerCase()).not.toContain(forbidden.toLowerCase());
    }
  });

  it("counts a response the runtime described with no model name", () => {
    // Falls back to the declared model rather than dropping the row: a row we
    // cannot name the model for is still a row we were billed for.
    const capture = implementer();
    const anonymous: CapturedResponse[] = capture.responses.map((r) => ({ ...r, modelId: null }));
    const ledger = ledgerFor({ ...capture, responses: anonymous });
    expect(ledger.totals.totalTokens).toBe(IMPL_TOTAL_TOKENS);
    expect(ledger.byModel[0].modelId).toBe(IMPL_MODEL_ID);
  });
});
