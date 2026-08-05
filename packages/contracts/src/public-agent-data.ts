/**
 * PUBLIC SOFTWARE-AGENT RUN DATA — provenance, licensing, and normalized runs.
 *
 * ===========================================================================
 * WHY PUBLIC DATA CANNOT BE A BenchmarkExecutionRecord
 * ===========================================================================
 *
 * The obvious move is to import a published SWE-agent trajectory straight into
 * `BenchmarkExecutionRecordSchema`. That schema refuses it, and the refusal is
 * correct.
 *
 * A benchmark record REQUIRES `preExecution.forecast` with
 * `generatedBeforeExecution: z.literal(true)`. For a published run, ARCHITECT
 * made no forecast before the run — the run happened years or months ago, in
 * somebody else's lab. The only forecast we could attach would be one computed
 * now, with the outcome already on screen. There is no way to spell that in
 * the record schema, deliberately, and working around it by computing a
 * "forecast" after the fact would destroy the one guarantee the whole
 * benchmark corpus rests on.
 *
 * So public runs get a SIBLING type. It reuses the benchmark's vocabulary
 * wherever the vocabulary is about the same thing — token categories, model
 * ids, agent configuration, evidence tiers — and it carries provenance where
 * the benchmark carries a forecast. `normalizeExternalRun` in @cba/evals maps
 * one to the other's OUTCOME shape for calibration; nothing maps one to a
 * record, because nothing can.
 *
 * ===========================================================================
 * THREE STRUCTURAL GUARANTEES
 * ===========================================================================
 *
 * 1. A SOURCE STATES HOW ITS OWN METADATA WAS ESTABLISHED.
 *    `licenseVerification` and `metadataVerification` are required enums, and
 *    `unverified_model_knowledge` is one of the values. A licence somebody
 *    recalled and a licence somebody read off the repository are different
 *    claims, and an import pipeline that could not tell them apart would
 *    launder the first into the second.
 *
 * 2. AN ADAPTER REQUIRES A VERIFIED LICENCE.
 *    `sourceIsImportable` returns false unless the licence was verified from
 *    the primary source AND the terms permit reuse. "Create import adapters
 *    only for sources with sufficiently clear provenance and licensing" is a
 *    predicate here, not a note in a document.
 *
 * 3. A MISSING OUTCOME STAYS MISSING.
 *    Every outcome field except the token total is optional, and there is a
 *    required `absentFields` list naming what the source did not publish. A
 *    public dataset that reports task success and no token count is a real and
 *    common shape; representing it with a zero, or with a per-task figure
 *    divided out of a leaderboard aggregate, is the single easiest way to
 *    manufacture a calibration dataset that measures nothing.
 */
import { z } from "zod";

import { BenchmarkTokensByTypeSchema } from "./benchmark";
import { BenchmarkEvidenceTierSchema } from "./evidence";

const timestamp = z.string().min(4).max(40);
const count = z.number().int().nonnegative();
const tokenCount = z.number().finite().nonnegative();
const usd = z.number().finite().nonnegative();
const hours = z.number().finite().nonnegative();
const slug = z.string().min(1).max(160).regex(/^[a-z0-9][a-z0-9._-]*$/, "expected a lowercase slug");

// ---------------------------------------------------------------------------
// Verification
// ---------------------------------------------------------------------------

/**
 * How a fact about a public source was established.
 *
 * The bottom value is the important one. `unverified_model_knowledge` marks a
 * fact asserted from a language model's recollection — plausible, frequently
 * right, and not a citation. It is a legitimate way to POPULATE a registry
 * that a human will then check; it is never a legitimate basis for importing
 * somebody's data under an assumed licence.
 */
export const PUBLIC_DATA_VERIFICATIONS = [
  /** Someone fetched the artifact itself and read the field off it. */
  "verified_from_primary_source",
  /** Read from the source's own published documentation, not the artifact. */
  "stated_by_source_documentation",
  /** Asserted from model knowledge. MUST be checked before anything is imported. */
  "unverified_model_knowledge",
  /** Nobody has established this at all. */
  "unknown",
] as const;

export const PublicDataVerificationSchema = z.enum(PUBLIC_DATA_VERIFICATIONS);
export type PublicDataVerification = z.infer<typeof PublicDataVerificationSchema>;

export function verificationIsCitable(verification: PublicDataVerification): boolean {
  return (
    verification === "verified_from_primary_source" ||
    verification === "stated_by_source_documentation"
  );
}

// ---------------------------------------------------------------------------
// Field availability
// ---------------------------------------------------------------------------

/**
 * The fields the calibration work needs, as a checklist a source is scored
 * against. An enum rather than free text so "which sources carry per-task
 * token counts" is a filter rather than a reading exercise.
 */
export const PUBLIC_DATA_FIELDS = [
  "task_identifier",
  "repository",
  "commit",
  "task_description",
  "success_status",
  "total_tokens",
  "token_categories",
  "cost",
  "elapsed_time",
  "agent_hours",
  "turn_count",
  "tool_configuration",
  "caching_configuration",
  "retry_or_stopping_policy",
  "raw_trajectories",
  "repeated_executions_of_same_task",
] as const;

export const PublicDataFieldSchema = z.enum(PUBLIC_DATA_FIELDS);
export type PublicDataField = z.infer<typeof PublicDataFieldSchema>;

export const PublicDataFieldAvailabilitySchema = z.enum([
  /** Present per task, in the published artifact. */
  "per_task",
  /** Published only as an aggregate over tasks. Never a per-task label. */
  "aggregate_only",
  /** Documented as configuration that applied to every run in the source. */
  "run_configuration",
  /** The source does not publish it. */
  "absent",
  /** Nobody has looked. */
  "unknown",
]);
export type PublicDataFieldAvailability = z.infer<typeof PublicDataFieldAvailabilitySchema>;

/**
 * Availabilities from which a PER-TASK value may be read.
 *
 * `aggregate_only` is excluded, and that exclusion is the schema-level
 * statement of "do not use leaderboard aggregate scores as per-task token
 * labels": a mean token count over 500 tasks divided back out is not a
 * measurement of any of them.
 */
export function availabilityYieldsPerTaskValue(
  availability: PublicDataFieldAvailability,
): boolean {
  return availability === "per_task";
}

// ---------------------------------------------------------------------------
// The source
// ---------------------------------------------------------------------------

export const PublicDataLicenseSchema = z
  .object({
    /** SPDX identifier where one applies, else the licence's own name. */
    identifier: z.string().min(1).max(120),
    url: z.string().url().optional(),
    /** Does the licence permit re-use of the DATA for calibration? */
    permitsReuse: z.boolean().nullable(),
    /** Does it require attribution in derived work? */
    requiresAttribution: z.boolean().nullable(),
    verification: PublicDataVerificationSchema,
    notes: z.array(z.string().max(1000)).max(20).optional(),
  })
  .strict();
export type PublicDataLicense = z.infer<typeof PublicDataLicenseSchema>;

export const PublicDataSourceSchema = z
  .object({
    id: slug,
    name: z.string().min(1).max(200),
    /** Canonical location of the artifact, not a blog post about it. */
    url: z.string().url(),
    /** The paper, when there is one. */
    paperUrl: z.string().url().optional(),
    license: PublicDataLicenseSchema,

    /** The scaffold that ran the tasks (e.g. "swe-agent", "openhands"). */
    agentFramework: z.string().min(1).max(120),
    agentFrameworkVersion: z.string().max(60).optional(),
    /** Models the source's runs used. Empty means the source spans many. */
    modelIds: z.array(z.string().min(1).max(120)).max(60),

    /** Same-agent means Claude Code specifically, not "also uses Claude". */
    evidenceTier: BenchmarkEvidenceTierSchema,

    /** What the source publishes, field by field. Every field must be listed. */
    fieldAvailability: z.record(PublicDataFieldSchema, PublicDataFieldAvailabilitySchema),

    /** How the non-licence metadata above was established. */
    metadataVerification: PublicDataVerificationSchema,

    toolConfiguration: z.string().max(1000).optional(),
    cachingConfiguration: z.string().max(1000).optional(),
    retryOrStoppingPolicy: z.string().max(1000).optional(),

    /** Approximate task count, when the source states one. */
    taskCount: count.optional(),

    /**
     * Whether an adapter exists. `blocked` carries the reason, so a source
     * nobody could import is a documented decision rather than a gap.
     */
    adapterStatus: z.enum(["implemented", "planned", "blocked"]),
    adapterBlockedReason: z.string().min(1).max(1000).optional(),

    notes: z.array(z.string().max(2000)).max(40).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const missing = PUBLIC_DATA_FIELDS.filter((field) => value.fieldAvailability[field] === undefined);
    if (missing.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fieldAvailability"],
        message: `fieldAvailability omits ${missing.join(", ")}; an unlisted field reads as "not checked" and must say so explicitly`,
      });
    }
    if (value.adapterStatus === "blocked" && !value.adapterBlockedReason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["adapterBlockedReason"],
        message: "a blocked adapter must say what blocks it",
      });
    }
    if (value.adapterStatus === "implemented") {
      if (value.license.verification !== "verified_from_primary_source") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["adapterStatus"],
          message:
            "an implemented adapter requires a licence verified from the primary source; importing under a recalled licence is exactly the provenance failure this registry exists to prevent",
        });
      }
      if (value.license.permitsReuse !== true) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["adapterStatus"],
          message: "an implemented adapter requires a licence that is known to permit reuse",
        });
      }
    }
    if (value.evidenceTier === "synthetic_invariant") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["evidenceTier"],
        message: "a public data source describes real executions; the synthetic tier is not one of its options",
      });
    }
  });
export type PublicDataSource = z.infer<typeof PublicDataSourceSchema>;

/**
 * May an adapter read from this source? Guarantee 2.
 *
 * Defined as "nothing blocks it", so the predicate and the explanation cannot
 * drift: a source is importable exactly when `sourceImportBlockers` is empty,
 * and any new blocker automatically closes the gate.
 *
 * The licence is necessary and NOT sufficient. A permissively licensed
 * scaffold that publishes no runs is freely reusable and has nothing to
 * import; a licence-only predicate would answer "yes" for it and send an
 * adapter looking for data that does not exist. Verified against three of the
 * six registered sources, where exactly that turned out to be the case.
 */
export function sourceIsImportable(source: PublicDataSource): boolean {
  return sourceImportBlockers(source).length === 0;
}

/** What stops this source being imported, in sentences. Empty when nothing does. */
export function sourceImportBlockers(source: PublicDataSource): string[] {
  const blockers: string[] = [];
  if (source.license.verification !== "verified_from_primary_source") {
    blockers.push(
      `licence "${source.license.identifier}" is ${source.license.verification}; it must be read from the primary source before anything is imported under it`,
    );
  }
  if (source.license.permitsReuse === null) {
    blockers.push("nobody has established whether the licence permits reuse of the data");
  } else if (source.license.permitsReuse === false) {
    blockers.push("the licence does not permit reuse of the data");
  }
  if (!availabilityYieldsPerTaskValue(source.fieldAvailability.total_tokens ?? "unknown")) {
    blockers.push(
      `total_tokens is ${source.fieldAvailability.total_tokens ?? "unknown"} in this source; a per-task token label cannot be produced from it`,
    );
  }
  return blockers;
}

// ---------------------------------------------------------------------------
// One imported run
// ---------------------------------------------------------------------------

export const ExternalRunOutcomeSchema = z
  .object({
    /** The one field an importable run must carry. */
    totalTokens: tokenCount,
    tokensByType: BenchmarkTokensByTypeSchema.optional(),
    costUsd: usd.optional(),
    elapsedHours: hours.optional(),
    /**
     * Active agent-hours. Almost never published — most agent datasets record
     * wall-clock or nothing — and absent rather than equated to elapsed time,
     * because the two differ by exactly the concurrency factor the forecast is
     * trying to predict.
     */
    activeAgentHours: hours.optional(),
    turnCount: count.optional(),
    /** Attempts at the task, when the source distinguishes them from turns. */
    attemptCount: count.optional(),
    resolved: z.boolean(),
    /**
     * Fields the SOURCE does not publish for this run. Required, may be empty,
     * and checked against the fields that are actually absent.
     */
    absentFields: z.array(PublicDataFieldSchema).max(PUBLIC_DATA_FIELDS.length),
  })
  .strict();
export type ExternalRunOutcome = z.infer<typeof ExternalRunOutcomeSchema>;

export const ExternalAgentRunRecordSchema = z
  .object({
    schemaVersion: z.string().min(1).max(20),
    recordId: slug,
    sourceId: slug,
    /** Evidence tier, copied from the source and re-stated so a record travels alone. */
    evidenceTier: BenchmarkEvidenceTierSchema,

    /** The source's own identifier for this task (e.g. "django__django-11099"). */
    taskId: z.string().min(1).max(200),
    repositoryName: z.string().min(1).max(200),
    repositoryUrl: z.string().url().optional(),
    /** Base commit the agent started from, when the source publishes one. */
    baseCommitSha: z.string().regex(/^[0-9a-f]{7,40}$/).optional(),
    taskDescription: z.string().min(1).max(8000).optional(),

    agentFramework: z.string().min(1).max(120),
    modelId: z.string().min(1).max(120),
    toolConfiguration: z.string().max(1000).optional(),
    cachingConfiguration: z.string().max(1000).optional(),
    retryOrStoppingPolicy: z.string().max(1000).optional(),
    rawTrajectoryAvailable: z.boolean(),

    outcome: ExternalRunOutcomeSchema,

    /**
     * When a source publishes several attempts at the SAME task, they share a
     * `repetitionGroupId`. The holdout splitter uses it to keep repetitions on
     * one side of a split — repeated runs of one task in both training and
     * testing would let a model memorise the task rather than learn a driver.
     */
    repetitionGroupId: z.string().min(1).max(200),

    importedAt: timestamp,
    /** How the numbers above were established, per guarantee 1. */
    verification: PublicDataVerificationSchema,
    notes: z.array(z.string().max(2000)).max(40).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.evidenceTier === "synthetic_invariant") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["evidenceTier"],
        message: "an imported public run is a real execution; it cannot carry the synthetic tier",
      });
    }
    const o = value.outcome;
    const claimsAbsent = new Set(o.absentFields);
    const contradictions: Array<[PublicDataField, boolean]> = [
      ["cost", o.costUsd !== undefined],
      ["elapsed_time", o.elapsedHours !== undefined],
      ["agent_hours", o.activeAgentHours !== undefined],
      ["turn_count", o.turnCount !== undefined],
      ["token_categories", o.tokensByType !== undefined],
      ["raw_trajectories", value.rawTrajectoryAvailable],
      ["commit", value.baseCommitSha !== undefined],
      ["task_description", value.taskDescription !== undefined],
    ];
    for (const [field, present] of contradictions) {
      if (present && claimsAbsent.has(field)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["outcome", "absentFields"],
          message: `"${field}" is listed as absent but the record carries it`,
        });
      }
    }
  });
export type ExternalAgentRunRecord = z.infer<typeof ExternalAgentRunRecordSchema>;

export const EXTERNAL_RUN_SCHEMA_VERSION = "1.0.0";

/**
 * Is this run usable as a calibration observation for a given driver?
 *
 * Deliberately per-driver rather than a single boolean: a SWE-bench run with
 * tokens and turns but no timing is genuinely useful for tokens-per-turn and
 * genuinely useless for agent-hours, and one predicate covering both would
 * have to be wrong about one of them.
 */
export function externalRunSupports(
  record: ExternalAgentRunRecord,
  driver: "tokens" | "tokens_per_turn" | "agent_hours" | "tokens_per_agent_hour" | "retry_intensity",
): boolean {
  const o = record.outcome;
  switch (driver) {
    case "tokens":
      return o.totalTokens > 0;
    case "tokens_per_turn":
      return o.totalTokens > 0 && typeof o.turnCount === "number" && o.turnCount > 0;
    case "agent_hours":
      return typeof o.activeAgentHours === "number" && o.activeAgentHours > 0;
    case "tokens_per_agent_hour":
      return (
        o.totalTokens > 0 && typeof o.activeAgentHours === "number" && o.activeAgentHours > 0
      );
    case "retry_intensity":
      return typeof o.attemptCount === "number" && o.attemptCount > 0;
  }
}
