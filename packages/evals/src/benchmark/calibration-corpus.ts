/**
 * THE CALIBRATION CORPUS BUILDER — versioned, validated, reproducible.
 *
 * ===========================================================================
 * WHY THIS IS A LIBRARY AND NOT JUST A SCRIPT
 * ===========================================================================
 *
 * corpus-v1 shipped with a defect (streamed output snapshots recorded as
 * finals) that survived until a reader happened to notice, because the only
 * check on the script's output was the script itself. This module makes the
 * corpus a TESTED artifact: every row is validated against a schema before it
 * is written, the invariants that matter (no duplicate runs, no evaluator
 * usage summed into implementation numbers) are asserted numerically at build
 * time, and a vitest test reproduces the committed corpus byte for byte from
 * the committed records — so the next defect of that kind fails a suite
 * instead of waiting for a reader.
 *
 * ===========================================================================
 * THE RULES THE BUILD ENFORCES
 * ===========================================================================
 *
 *   IMMUTABILITY   corpus files are immutable once committed; a change is the
 *                  next version. This builder reproduces v2 exactly; new
 *                  instrumentation fields (per-request timestamps, latency,
 *                  tool attribution — 2026-08-15) exist only on FUTURE
 *                  records, so v2's shape is unchanged and stays v2.
 *
 *   ONE ROW PER RUN   the same runId appearing twice is an error, never a
 *                  silent overwrite or double count.
 *
 *   SEPARATION     evaluator/apparatus usage lives in its own columns and is
 *                  NEVER summed into implementation numbers. Asserted
 *                  numerically per record: the implementation columns must
 *                  reproduce the ledger's implementer-only totals, and the
 *                  recorded actual must equal them — not the harness total,
 *                  which includes the evaluator.
 *
 *   GENUINE INEFFICIENCY IS DATA   nothing is filtered or trimmed for being
 *                  wasteful; only non-measured records are excluded.
 */
import { z } from "zod";

import type { BenchmarkExecutionRecord } from "@cba/contracts";

// v3 (2026-08-17): extends v2 with semver r1, the third-repository (E3)
// measured execution that landed under auth-7.
// v4 (2026-08-17, agent E GAP-2): cost-basis awareness. `costBasis` is a
// column; `implementationCostUsd` carries ONLY invoiced/compute figures and
// is null for subscription_notional records, whose rate-card figure goes in
// `implementationCostNotionalUsd`. Without this, a subscription run's
// notional cost would have entered every downstream fit as if invoiced.
// Prior versions stay on disk, immutable.
// v5 (2026-08-18): the three subscription-comparability executions
// (sub-c1-b, sub-c2, sub-c3) are the first measured rows whose costBasis is
// `subscription_notional` — invoiced column null, notional column carrying
// the pricing-snapshot figure. No column changed; the observation set did,
// which is exactly what a version bump is for.
export const CORPUS_VERSION = "v5";

// ---------------------------------------------------------------------------
// Row schema — the exact v2 shape, validated before write
// ---------------------------------------------------------------------------

const tokenColumn = z.number().finite().nonnegative().nullable();
const countColumn = z.number().int().nonnegative().nullable();

/**
 * One observation. `.strict()` everywhere: a column that appears without
 * being declared here is a corpus change, and a corpus change is the next
 * version, not a quiet extra key.
 */
export const CorpusObservationSchema = z
  .object({
    runId: z.string().min(1).max(120),
    confirmatoryEligible: z.boolean(),
    governanceNote: z.string().max(400),
    // -- work characteristics ------------------------------------------
    repositoryId: z.string().min(1).max(120),
    repositoryLinesOfCode: countColumn,
    repositorySourceFiles: countColumn,
    repositoryTestFiles: countColumn,
    repositoryPackages: countColumn,
    repositoryDependencies: countColumn,
    monorepo: z.boolean().nullable(),
    taskId: z.string().min(1).max(120),
    taskType: z.string().min(1).max(60),
    taskComplexity: z.string().min(1).max(60),
    humanEquivalentEffortHours: z.number().finite().positive(),
    acceptanceCriteriaCount: z.number().int().nonnegative(),
    acceptanceCommandCount: countColumn,
    backlogItemCount: countColumn,
    // -- agent identity ------------------------------------------------
    agentVersion: z.string().min(1).max(60),
    modelId: z.string().min(1).max(120),
    // -- outcome -------------------------------------------------------
    taskCompleted: z.boolean().nullable(),
    completedScopeFraction: z.number().min(0).max(1).nullable(),
    acceptanceAllPassed: z.boolean().nullable(),
    exitStatus: z.string().max(40).nullable(),
    // -- implementation execution mechanics ----------------------------
    turns: countColumn,
    implementerApiRequests: countColumn,
    toolCalls: countColumn,
    toolCallsByName: z.record(z.string().max(60), z.number().int().nonnegative()).nullable(),
    toolDenials: countColumn,
    // -- implementation consumption (realized, uncut) ------------------
    activeAgentHours: z.number().finite().nonnegative().nullable(),
    elapsedHours: z.number().finite().nonnegative().nullable(),
    apiDurationHours: z.number().finite().nonnegative().nullable(),
    uncachedInputTokens: tokenColumn,
    cacheCreationTokens: tokenColumn,
    cacheReadTokens: tokenColumn,
    outputTokens: tokenColumn,
    outputTokensStreamedSum: tokenColumn,
    outputFinalizedFromRollup: z.boolean().nullable(),
    implementationTotalTokens: tokenColumn,
    /**
     * The INVOICED-or-billed-compute figure only. Null for a record whose
     * costBasis is subscription_notional — a notional figure in this column
     * would enter every downstream fit as money, which is GAP-2.
     */
    implementationCostUsd: z.number().finite().nonnegative().nullable(),
    /** The record's costDetail.costBasis. Null when the record predates it. */
    costBasis: z.string().max(60).nullable(),
    /**
     * The rate-card figure for subscription_notional records; null for every
     * other basis. NEVER summed with implementationCostUsd — they are
     * different regimes' numbers.
     */
    implementationCostNotionalUsd: z.number().finite().nonnegative().nullable(),
    medianContextPerRequest: tokenColumn,
    // -- apparatus usage, SEPARATE (never in implementation numbers) ---
    evaluatorRequests: countColumn,
    evaluatorTokens: tokenColumn,
    evaluatorCostUsd: z.number().finite().nonnegative().nullable(),
    // -- forecast this run was measured against ------------------------
    forecast: z
      .object({
        totalTokens: z.unknown(),
        costUsd: z.unknown(),
        agentHours: z.unknown(),
        inputsDigest: z.string().min(1).max(200),
      })
      .strict(),
  })
  .strict();
export type CorpusObservation = z.infer<typeof CorpusObservationSchema>;

export const CorpusFileSchema = z
  .object({
    corpusVersion: z.literal(CORPUS_VERSION),
    generatedFrom: z.string().min(1),
    immutability: z.string().min(1),
    observationCount: z.number().int().nonnegative(),
    confirmatoryEligibleCount: z.number().int().nonnegative(),
    notes: z.array(z.string().min(1)),
    observations: z.array(CorpusObservationSchema),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.observationCount !== value.observations.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["observationCount"],
        message: `observationCount says ${value.observationCount} but ${value.observations.length} observation(s) are present`,
      });
    }
    const eligible = value.observations.filter((row) => row.confirmatoryEligible).length;
    if (value.confirmatoryEligibleCount !== eligible) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmatoryEligibleCount"],
        message: `confirmatoryEligibleCount says ${value.confirmatoryEligibleCount} but ${eligible} row(s) are eligible`,
      });
    }
  });
export type CorpusFile = z.infer<typeof CorpusFileSchema>;

// ---------------------------------------------------------------------------
// Building
// ---------------------------------------------------------------------------

const AUTH5_INELIGIBLE = new Set([
  "cba-ai-layer1--cba-ignorerules-match-feature--r2",
  "cba-ai-layer1--cba-ignorerules-match-feature--r3",
]);

type MeasuredOutcome = Extract<BenchmarkExecutionRecord["outcome"], { status: "measured" }>;
type MeasuredRecord = BenchmarkExecutionRecord & { outcome: MeasuredOutcome };

function isMeasured(record: BenchmarkExecutionRecord): record is MeasuredRecord {
  return record.outcome.status === "measured";
}

interface RecordDirectUsage {
  requests: Array<{
    role: string;
    cacheReadInputTokens: number;
    cacheCreationInputTokens: number;
    uncachedInputTokens: number;
    outputTokens: number;
    totalTokens: number;
  }>;
  totals?: {
    uncachedInputTokens: number;
    cacheCreationInputTokens: number;
    cacheReadInputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  harnessTotals?: { totalTokens: number };
  outputFinalizedFromRollup?: boolean;
  sessions: Array<{
    role: string;
    requestCount: number;
    reportedCostUsd: number;
    rollupTotalTokens: number;
  }>;
}

function costBasisOf(r: MeasuredRecord): string | null {
  const basis = (r.outcome as { costDetail?: { costBasis?: string } }).costDetail?.costBasis;
  return typeof basis === "string" ? basis : null;
}

function buildObservation(r: MeasuredRecord): CorpusObservation {
  const task = r.preExecution.task;
  const signals = r.preExecution.repositorySignals as
    | { totalLinesOfCode?: number; sourceFileCount?: number; testFileCount?: number; packageCount?: number; dependencyCount?: number; monorepo?: boolean }
    | undefined;
  const session = (r.execution as {
    session?: {
      turnCount?: number;
      toolCallCount?: number;
      toolCallsByName?: Record<string, number>;
      toolDenialCount?: number;
      elapsedHours?: number;
      apiDurationHours?: number;
      exitStatus?: string;
      agentVersion?: string;
      modelId?: string;
    };
  }).session;
  const du = (r.execution as { directUsage?: RecordDirectUsage }).directUsage;
  const implRequests = (du?.requests ?? []).filter((q) => q.role === "implementer");
  const evalSession = (du?.sessions ?? []).find((s) => s.role === "evaluator");
  const sum = (f: (q: (typeof implRequests)[number]) => number) =>
    implRequests.reduce((a, q) => a + f(q), 0);
  const acceptance = (r.execution as { acceptance?: { commands?: unknown[]; allPassed?: boolean } })
    .acceptance;
  return {
    runId: r.runId,
    confirmatoryEligible: !AUTH5_INELIGIBLE.has(r.runId),
    governanceNote: AUTH5_INELIGIBLE.has(r.runId)
      ? "auth-5: executed without owner authorization; measurement sound, confirmatory use forbidden"
      : "",
    // -- work characteristics ------------------------------------------
    repositoryId: r.preExecution.repository.id,
    repositoryLinesOfCode: signals?.totalLinesOfCode ?? null,
    repositorySourceFiles: signals?.sourceFileCount ?? null,
    repositoryTestFiles: signals?.testFileCount ?? null,
    repositoryPackages: signals?.packageCount ?? null,
    repositoryDependencies: signals?.dependencyCount ?? null,
    monorepo: signals?.monorepo ?? null,
    taskId: task.id,
    taskType: task.type,
    taskComplexity: task.complexity,
    // Required by every task in the catalog; NaN if a future record somehow
    // lacks it, which the schema's finite() check refuses LOUDLY at build
    // rather than writing a null the fits downstream would quietly drop.
    humanEquivalentEffortHours: task.humanEquivalentEffortHours ?? Number.NaN,
    acceptanceCriteriaCount: task.acceptanceCriteria.length,
    acceptanceCommandCount: acceptance?.commands?.length ?? null,
    backlogItemCount: task.backlog?.length ?? null,
    // -- agent identity ------------------------------------------------
    agentVersion: session?.agentVersion ?? r.preExecution.agentConfig.agentVersion,
    modelId: session?.modelId ?? r.preExecution.agentConfig.modelId,
    // -- outcome -------------------------------------------------------
    taskCompleted: r.outcome.success?.taskCompleted ?? null,
    completedScopeFraction: r.outcome.completedScopeFraction ?? null,
    acceptanceAllPassed: acceptance?.allPassed ?? null,
    exitStatus: session?.exitStatus ?? null,
    // -- implementation execution mechanics ----------------------------
    turns: session?.turnCount ?? null,
    implementerApiRequests: implRequests.length || null,
    toolCalls: session?.toolCallCount ?? null,
    toolCallsByName: session?.toolCallsByName ?? null,
    toolDenials: session?.toolDenialCount ?? null,
    // -- implementation consumption (realized, uncut) ------------------
    activeAgentHours: r.outcome.actualActiveAgentHours ?? null,
    elapsedHours: session?.elapsedHours ?? null,
    apiDurationHours: session?.apiDurationHours ?? null,
    uncachedInputTokens: du?.totals?.uncachedInputTokens ?? (sum((q) => q.uncachedInputTokens) || null),
    cacheCreationTokens: du?.totals?.cacheCreationInputTokens ?? (sum((q) => q.cacheCreationInputTokens) || null),
    cacheReadTokens: du?.totals?.cacheReadInputTokens ?? (sum((q) => q.cacheReadInputTokens) || null),
    outputTokens: du?.totals?.outputTokens ?? (sum((q) => q.outputTokens) || null),
    outputTokensStreamedSum: sum((q) => q.outputTokens) || null,
    outputFinalizedFromRollup: du?.outputFinalizedFromRollup ?? null,
    implementationTotalTokens: r.outcome.actualTotalTokens ?? null,
    // Cost-basis routing (GAP-2): notional figures never sit in the invoiced
    // column. `actualAiCostUsd` is one field on the record, but which COLUMN
    // it belongs in depends on what kind of number it is.
    implementationCostUsd: costBasisOf(r) === "subscription_notional" ? null : (r.outcome.actualAiCostUsd ?? null),
    costBasis: costBasisOf(r),
    implementationCostNotionalUsd:
      costBasisOf(r) === "subscription_notional" ? (r.outcome.actualAiCostUsd ?? null) : null,
    medianContextPerRequest:
      implRequests.length > 0
        ? (() => {
            const ctx = implRequests
              .map((q) => q.cacheReadInputTokens + q.cacheCreationInputTokens + q.uncachedInputTokens)
              .sort((a, b) => a - b);
            const mid = Math.floor(ctx.length / 2);
            return ctx.length % 2 === 1 ? ctx[mid] : (ctx[mid - 1] + ctx[mid]) / 2;
          })()
        : null,
    // -- apparatus usage, SEPARATE (never in implementation numbers) ---
    evaluatorRequests: evalSession?.requestCount ?? null,
    evaluatorTokens: evalSession?.rollupTotalTokens ?? null,
    evaluatorCostUsd: evalSession?.reportedCostUsd ?? null,
    // -- forecast this run was measured against ------------------------
    forecast: {
      totalTokens: r.preExecution.forecast.totalTokens,
      costUsd: r.preExecution.forecast.costUsd,
      agentHours: r.preExecution.forecast.agentHours,
      inputsDigest: r.preExecution.forecast.inputsDigest,
    },
  };
}

/**
 * The numeric leakage assertions, per record.
 *
 * "Evaluator usage is never summed into implementation numbers" is a claim
 * about ARITHMETIC, so it is checked as arithmetic rather than trusted as a
 * convention: the implementation columns must reproduce the ledger's
 * implementer-only totals token for token, and the recorded actual must equal
 * those totals — never the harness total, whose difference from them IS the
 * evaluator's consumption.
 */
function assertNoEvaluatorLeakage(r: MeasuredRecord, row: CorpusObservation): void {
  const du = (r.execution as { directUsage?: RecordDirectUsage }).directUsage;
  if (du?.totals === undefined) return;
  const problems: string[] = [];

  if (row.uncachedInputTokens !== du.totals.uncachedInputTokens) {
    problems.push(
      `uncachedInputTokens ${row.uncachedInputTokens} != ledger implementer totals ${du.totals.uncachedInputTokens}`,
    );
  }
  if (row.cacheCreationTokens !== du.totals.cacheCreationInputTokens) {
    problems.push(
      `cacheCreationTokens ${row.cacheCreationTokens} != ledger implementer totals ${du.totals.cacheCreationInputTokens}`,
    );
  }
  if (row.cacheReadTokens !== du.totals.cacheReadInputTokens) {
    problems.push(
      `cacheReadTokens ${row.cacheReadTokens} != ledger implementer totals ${du.totals.cacheReadInputTokens}`,
    );
  }
  if (row.outputTokens !== du.totals.outputTokens) {
    problems.push(`outputTokens ${row.outputTokens} != ledger implementer totals ${du.totals.outputTokens}`);
  }

  if (
    r.outcome.source === "direct_api_response" &&
    row.implementationTotalTokens !== du.totals.totalTokens
  ) {
    problems.push(
      `implementationTotalTokens ${row.implementationTotalTokens} != ledger implementer totals ${du.totals.totalTokens}`,
    );
  }
  const harness = du.harnessTotals?.totalTokens;
  if (
    harness !== undefined &&
    (row.evaluatorTokens ?? 0) > 0 &&
    row.implementationTotalTokens !== null &&
    row.implementationTotalTokens >= harness
  ) {
    problems.push(
      `implementationTotalTokens ${row.implementationTotalTokens} >= harness total ${harness}, which includes the evaluator's usage`,
    );
  }

  if (problems.length > 0) {
    throw new Error(
      `evaluator-leakage check failed for ${r.runId}: ${problems.join("; ")}. The implementation columns must reproduce the implementer-only ledger totals; the evaluator's usage belongs in its own columns and nowhere else.`,
    );
  }
}

export interface CorpusDiagnostics {
  corpusVersion: string;
  observationCount: number;
  /** For every nullable column: how many observations carry null. */
  missingValueCounts: Record<string, number>;
  /** Who measured what: one row per modelId x agentVersion x repository x taskType. */
  regimeCoverage: Array<{
    modelId: string;
    agentVersion: string;
    repositoryId: string;
    taskType: string;
    observations: number;
    confirmatoryEligible: number;
  }>;
}

export function corpusDiagnostics(corpus: CorpusFile): CorpusDiagnostics {
  // Every column is reported, including at zero: "no value is missing" and
  // "nobody counted" must not share a spelling. Column order follows the
  // schema, which follows the corpus.
  const missingValueCounts: Record<string, number> = {};
  for (const key of Object.keys(CorpusObservationSchema.shape)) {
    missingValueCounts[key] = 0;
  }
  for (const row of corpus.observations) {
    for (const [key, value] of Object.entries(row)) {
      if (value === null) missingValueCounts[key] = (missingValueCounts[key] ?? 0) + 1;
    }
  }

  const regimes = new Map<string, CorpusDiagnostics["regimeCoverage"][number]>();
  for (const row of corpus.observations) {
    const key = [row.modelId, row.agentVersion, row.repositoryId, row.taskType].join("|");
    const entry =
      regimes.get(key) ??
      {
        modelId: row.modelId,
        agentVersion: row.agentVersion,
        repositoryId: row.repositoryId,
        taskType: row.taskType,
        observations: 0,
        confirmatoryEligible: 0,
      };
    entry.observations += 1;
    if (row.confirmatoryEligible) entry.confirmatoryEligible += 1;
    regimes.set(key, entry);
  }
  const regimeCoverage = [...regimes.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, entry]) => entry);

  return {
    corpusVersion: corpus.corpusVersion,
    observationCount: corpus.observations.length,
    missingValueCounts,
    regimeCoverage,
  };
}

/**
 * Build the corpus from records.
 *
 * Filters to measured records itself (the store's read-time refusals have
 * already excluded contract-refused files), validates every row, and THROWS
 * on a duplicate runId or an evaluator-leakage violation — a corpus that
 * fails its own invariants must not reach disk.
 */
export function buildCalibrationCorpus(records: BenchmarkExecutionRecord[]): {
  corpus: CorpusFile;
  diagnostics: CorpusDiagnostics;
} {
  const measured = records.filter(isMeasured);
  const seen = new Set<string>();
  const rows: CorpusObservation[] = [];
  for (const record of measured) {
    if (seen.has(record.runId)) {
      throw new Error(
        `run "${record.runId}" appears twice in the measured records. One execution is one observation; a duplicate would double its weight in every fit downstream.`,
      );
    }
    seen.add(record.runId);
    const row = CorpusObservationSchema.parse(buildObservation(record));
    assertNoEvaluatorLeakage(record, row);
    rows.push(row);
  }

  rows.sort((a, b) => a.runId.localeCompare(b.runId));
  const corpus = CorpusFileSchema.parse({
    corpusVersion: CORPUS_VERSION,
    generatedFrom: "packages/evals/results/benchmark (measured records only)",
    immutability:
      "corpus files are IMMUTABLE once committed; a change produces the next version. v4 adds cost-basis awareness (invoiced vs subscription-notional columns). v3 extends v2 with the semver third-repository execution (2026-08-17). v2 fixes v1s outputTokens (streamed lower bound) using the finalized roll-up.",
    observationCount: rows.length,
    confirmatoryEligibleCount: rows.filter((row) => row.confirmatoryEligible).length,
    notes: [
      "Genuine model inefficiency is data: no run is excluded or trimmed for wasteful behavior.",
      "Evaluator/harness usage is recorded in separate fields and must never be added to implementation numbers.",
      "The contract-refused globtoregexp r3 record is excluded by the store's own read-time refusal, not by this script.",
      "Review/rework burden and calendar-duration-with-humans are NOT measured by any current run; those columns do not exist rather than being zero.",
      "implementationCostUsd carries invoiced/compute figures only; a subscription_notional record's rate-card figure sits in implementationCostNotionalUsd and the two must never be summed.",
    ],
    observations: rows,
  });
  return { corpus, diagnostics: corpusDiagnostics(corpus) };
}

/** The one serialization. Byte-identity tests and the script both use it. */
export function serializeCorpus(corpus: CorpusFile): string {
  return `${JSON.stringify(corpus, null, 2)}\n`;
}
