/**
 * CALIBRATION CORPUS v1 — the immutable table the Calibration Phase works from.
 *
 * One row per MEASURED benchmark execution (every measured run, including the
 * two auth-5 governance-ineligible ones, which carry `confirmatoryEligible:
 * false` — governance eligibility is a FLAG, not a deletion; and genuine model
 * inefficiency is data, so nothing is filtered for being wasteful).
 * Implementation-agent usage is strictly separated from evaluator/apparatus
 * usage. Deterministic: reads committed records, writes
 * results/calibration/corpus-v1.json. Re-running reproduces the same bytes;
 * a corpus CHANGE requires a new version file, never an edit to v1.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { readBenchmarkRecords } from "../src/benchmark/index";

const HERE = dirname(fileURLToPath(import.meta.url));

const AUTH5_INELIGIBLE = new Set([
  "cba-ai-layer1--cba-ignorerules-match-feature--r2",
  "cba-ai-layer1--cba-ignorerules-match-feature--r3",
]);

const OUT_DIR = join(HERE, "..", "results", "calibration");
// v2 (2026-08-15): composition columns now come from directUsage.totals —
// the finalized implementer-only roll-up (outputFinalizedFromRollup) — not
// from summing streamed per-request rows, whose outputTokens is a snapshot
// LOWER BOUND on older records (56 vs true 4,685 on changesurface r1;
// found by Agent A in round 1). The streamed sum is kept as its own column
// for transparency. v1 is immutable and stays on disk with the defect.
const OUT = join(OUT_DIR, "corpus-v2.json");

function main(): void {
  const records = readBenchmarkRecords().filter((r) => r.outcome.status === "measured");
  const rows = records.map((r) => {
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
    const du = (r.execution as {
      directUsage?: {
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
        };
        outputFinalizedFromRollup?: boolean;
        sessions: Array<{ role: string; requestCount: number; reportedCostUsd: number; rollupTotalTokens: number }>;
      };
    }).directUsage;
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
      humanEquivalentEffortHours: task.humanEquivalentEffortHours,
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
      implementationCostUsd: r.outcome.actualAiCostUsd ?? null,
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
  });

  rows.sort((a, b) => a.runId.localeCompare(b.runId));
  const corpus = {
    corpusVersion: "v2",
    generatedFrom: "packages/evals/results/benchmark (measured records only)",
    immutability:
      "corpus files are IMMUTABLE once committed; a change produces the next version. v2 fixes v1s outputTokens (streamed lower bound) using the finalized roll-up.",
    observationCount: rows.length,
    confirmatoryEligibleCount: rows.filter((row) => row.confirmatoryEligible).length,
    notes: [
      "Genuine model inefficiency is data: no run is excluded or trimmed for wasteful behavior.",
      "Evaluator/harness usage is recorded in separate fields and must never be added to implementation numbers.",
      "The contract-refused globtoregexp r3 record is excluded by the store's own read-time refusal, not by this script.",
      "Review/rework burden and calendar-duration-with-humans are NOT measured by any current run; those columns do not exist rather than being zero.",
    ],
    observations: rows,
  };
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT, `${JSON.stringify(corpus, null, 2)}\n`);
  process.stdout.write(
    `corpus v2: ${rows.length} observations (${corpus.confirmatoryEligibleCount} confirmatory-eligible) -> ${OUT}\n`,
  );
}

main();
