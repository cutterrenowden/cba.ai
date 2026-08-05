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
 * 4. TWO TOKEN SOURCES ARE RECONCILED, NEVER SILENTLY PICKED.
 *    `UsageReconciliationSchema` carries BOTH totals and the relative
 *    difference between them. A reconciliation that names a chosen source
 *    without carrying the other side's number fails validation, so "the
 *    Admin API said 3.1M" can never quietly become the record when the agent
 *    runtime said 5.8M.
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
// Two-source reconciliation
// ---------------------------------------------------------------------------

/**
 * How two independent token counts relate.
 *
 * `single_source` is honest and common — the Admin API needs credentials the
 * runtime does not, and the runtime reports usage the Admin API cannot break
 * down per session. `disagree` does NOT block a record: it records the
 * disagreement, both numbers, and which one was taken, because a silent pick
 * is the failure mode this schema exists to prevent.
 */
export const UsageAgreementSchema = z.enum(["agree", "disagree", "single_source", "no_source"]);
export type UsageAgreement = z.infer<typeof UsageAgreementSchema>;

/** Relative difference above which two token totals are reported as disagreeing. */
export const USAGE_RECONCILE_TOLERANCE = 0.02;

export const UsageReconciliationSchema = z
  .object({
    /** What the agent runtime reported. Null when the runtime reported none. */
    agentReportedTotalTokens: tokenCount.nullable(),
    /** What the provider's Admin Usage API returned. Null when unavailable. */
    adminApiTotalTokens: tokenCount.nullable(),
    agreement: UsageAgreementSchema,
    /**
     * |a - b| / max(a, b). Null unless both sides are present. Reported even
     * when the two agree, so "they agreed" is a number rather than a claim.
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
    const bothPresent =
      value.agentReportedTotalTokens !== null && value.adminApiTotalTokens !== null;
    if (bothPresent && value.relativeDifference === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["relativeDifference"],
        message:
          "both token sources are present but no relative difference is recorded; two sources must be reconciled rather than compared informally",
      });
    }
    if ((value.agreement === "agree" || value.agreement === "disagree") && !bothPresent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["agreement"],
        message: `agreement is "${value.agreement}" but only one source is present; that is "single_source"`,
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
    /** Files the run changed, relative to the starting commit. */
    changedFiles: z.array(z.string().min(1).max(400)).max(500),
    /** Changed files that no `expectedChangeSurface` glob covers. */
    unexpectedChangedFiles: z.array(z.string().min(1).max(400)).max(500),
    /** Present only when the task declared an expected change surface. */
    changeSurfaceChecked: z.boolean(),
  })
  .strict()
  .superRefine((value, ctx) => {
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
     * `dry_run` means NOTHING was executed and NO provider call was made. It
     * is a first-class mode, not a failure: the whole flow is exercised
     * end-to-end with no paid call anywhere, and a record produced this way
     * can never be evidence.
     */
    mode: z.enum(["dry_run", "live"]),
    isolatedCheckoutPath: z.string().max(400).optional(),
    startingCommitSha: z.string().min(7).max(40),
    session: AgentSessionTelemetrySchema.optional(),
    attributionWindow: UsageAttributionWindowSchema.optional(),
    reconciliation: UsageReconciliationSchema.optional(),
    acceptance: DeterministicAcceptanceSchema.optional(),
    evaluation: IndependentEvaluationSchema.optional(),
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
  });
export type AgentExecutionEnvelope = z.infer<typeof AgentExecutionEnvelopeSchema>;

/**
 * May this envelope's run produce a MEASURED outcome?
 *
 * Four conditions, all structural: it really executed, the session finished
 * rather than being truncated by a limit, the billing slice was clean, and an
 * independent evaluator reached a verdict. Returns the reasons rather than a
 * boolean so a refusal can be recorded in the record's own `blockedOn`.
 */
export function envelopeBlockers(envelope: AgentExecutionEnvelope): string[] {
  const blockers: string[] = [];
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
  if (envelope.attributionWindow && !attributionWindowIsUsable(envelope.attributionWindow)) {
    blockers.push(
      `the usage attribution window is ${envelope.attributionWindow.contamination}: ${envelope.attributionWindow.rejectionReason ?? "no reason recorded"}`,
    );
  }
  if (envelope.evaluation === undefined) {
    blockers.push(
      "no independent evaluation exists; a measured outcome is written only after a separate evaluator session and the deterministic tests have both finished",
    );
  }
  return blockers;
}
