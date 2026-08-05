/**
 * THE RUN MANIFEST — the reproducibility unit of the harness.
 *
 * One manifest is everything needed to run one benchmark task once: which
 * repository at which commit, which task, which agent configuration, which
 * strategy, and which repetition this is. Two runs are comparable when their
 * manifests agree on repository, commit, task and agent configuration — and
 * `runsAreComparable` decides that by comparing DIGESTS, so a configuration
 * that grows a field does not silently grow an unchecked field with it.
 *
 * Two refusals are the point of this module:
 *
 * 1. AN UNPINNED REPOSITORY CANNOT BE RUN. `buildRunManifest` throws when the
 *    slot's `commitSha` is null. A benchmark against "whatever main was that
 *    day" cannot be re-forecast, re-run, or argued about.
 * 2. IDENTICAL CONFIGURATION IS CHECKED, NOT ASSERTED. `agentConfigDigest`
 *    is computed from the configuration itself; a caller cannot hand in a
 *    digest that does not match what it describes, because the builder
 *    computes it rather than accepting it.
 *
 * Deterministic throughout: `createdAt` is supplied by the caller. Nothing in
 * this directory reads a clock, and the suite scans the source to prove it.
 */
import {
  BenchmarkRunManifestSchema,
  type BenchmarkAgentConfig,
  type BenchmarkExecutionStrategy,
  type BenchmarkRepositorySignals,
  type BenchmarkRunManifest,
} from "@cba/contracts";

import { digestOf } from "./digest";
import { benchmarkTask, type BenchmarkTaskEntry } from "./tasks";
import {
  repositorySignalsFor,
  repositorySlot,
  type BenchmarkRepositorySlot,
} from "./repositories";

export const BENCHMARK_MANIFEST_VERSION = "1.0.0";

/** Agent configuration WITHOUT the digest — the builder computes that. */
export type BenchmarkAgentConfigInput = Omit<BenchmarkAgentConfig, "configDigest">;

export interface BuildRunManifestOptions {
  /** Task id from the catalog, or a task entry directly. */
  task: string | BenchmarkTaskEntry;
  /**
   * The pinned commit. REQUIRED, and the reason it is a separate argument
   * rather than a field on the catalog: pinning is a human act (someone
   * checked the repository out), and the catalog cannot perform it.
   */
  commitSha: string;
  agentConfig: BenchmarkAgentConfigInput;
  /** Strategy without the repetition index, which the builder fills per run. */
  strategy: Omit<BenchmarkExecutionStrategy, "repetitionIndex">;
  repetitionIndex: number;
  /**
   * Repository signals from a scan.
   *
   * Defaults to whatever has actually been measured for this repository and
   * task (`repositorySignalsFor`): the real counts for a scanned repository,
   * and an explicit `unavailable` reading for a slot nobody has walked. The
   * unavailable default is the honest one and the record schema refuses to let
   * it carry numbers.
   */
  repositorySignals?: BenchmarkRepositorySignals;
  /** ISO timestamp. Supplied, never read from a clock. */
  createdAt: string;
  /** Overrides the derived run id when a caller has its own scheme. */
  runId?: string;
  /** Overrides the derived project description. */
  projectDescription?: string;
}

/** Digest over the whole agent configuration, minus the digest field itself. */
export function agentConfigDigest(config: BenchmarkAgentConfigInput): string {
  return digestOf(config);
}

/**
 * Run id: repository, task and repetition. Deterministic and readable, so a
 * directory listing of completed runs is legible without opening a file.
 */
export function benchmarkRunId(
  repositoryId: string,
  taskId: string,
  repetitionIndex: number,
): string {
  return `${repositoryId}--${taskId}--r${repetitionIndex}`;
}

export function buildRunManifest(options: BuildRunManifestOptions): BenchmarkRunManifest {
  const entry = typeof options.task === "string" ? benchmarkTask(options.task) : options.task;
  const slot: BenchmarkRepositorySlot = repositorySlot(entry.repositoryId);

  if (!/^[0-9a-f]{7,40}$/.test(options.commitSha)) {
    throw new Error(
      `benchmark run for "${entry.spec.id}" needs a pinned hex commit sha; got "${options.commitSha}". ` +
        "A run against an unpinned checkout cannot be reproduced or re-forecast.",
    );
  }
  if (options.repetitionIndex < 1 || !Number.isInteger(options.repetitionIndex)) {
    throw new Error(`repetitionIndex must be a positive integer; got ${options.repetitionIndex}`);
  }

  const manifest: BenchmarkRunManifest = {
    manifestVersion: BENCHMARK_MANIFEST_VERSION,
    runId:
      options.runId ??
      benchmarkRunId(slot.ref.id, entry.spec.id, options.repetitionIndex),
    projectDescription:
      options.projectDescription ??
      `${entry.spec.title} in ${slot.ref.name} (${slot.ref.sizeClass} repository, ${entry.spec.type}). ${entry.intent}`,
    repository: { ...slot.ref, commitSha: options.commitSha },
    repositorySignals:
      options.repositorySignals ?? repositorySignalsFor(slot.ref.id, entry.spec.id),
    task: entry.spec,
    agentConfig: { ...options.agentConfig, configDigest: agentConfigDigest(options.agentConfig) },
    executionStrategy: { ...options.strategy, repetitionIndex: options.repetitionIndex },
    createdAt: options.createdAt,
  };

  // Parsed rather than trusted: a manifest that does not satisfy the contract
  // must not reach a runner, because the record built from it would fail
  // validation only after the run had been paid for.
  return BenchmarkRunManifestSchema.parse(manifest);
}

/**
 * Build the full set of repetitions for one task. "Repeated executions of the
 * same task" is a first-class harness capability rather than a loop a caller
 * writes, because variance BETWEEN repetitions of an identical setup is the
 * measurement that tells a forecast error from agent nondeterminism.
 */
export function buildRepetitions(
  options: Omit<BuildRunManifestOptions, "repetitionIndex">,
): BenchmarkRunManifest[] {
  const total = options.strategy.plannedRepetitions;
  return Array.from({ length: total }, (_, index) =>
    buildRunManifest({ ...options, repetitionIndex: index + 1 }),
  );
}

export function manifestDigest(manifest: BenchmarkRunManifest): string {
  return digestOf(manifest);
}

/**
 * Are two runs comparable — i.e. is any difference in their outcomes
 * attributable to execution rather than to setup?
 *
 * Repetition index and creation time are excluded by construction (they are
 * SUPPOSED to differ between repetitions). Everything else must match, and
 * the agent configuration matches on its digest.
 */
export function runsAreComparable(a: BenchmarkRunManifest, b: BenchmarkRunManifest): boolean {
  return (
    a.repository.id === b.repository.id &&
    a.repository.commitSha === b.repository.commitSha &&
    a.task.id === b.task.id &&
    digestOf(a.task) === digestOf(b.task) &&
    a.agentConfig.configDigest === b.agentConfig.configDigest &&
    a.executionStrategy.templateId === b.executionStrategy.templateId &&
    a.executionStrategy.plannedAgents === b.executionStrategy.plannedAgents &&
    a.executionStrategy.plannedDurationDays === b.executionStrategy.plannedDurationDays &&
    a.executionStrategy.reviewPolicy === b.executionStrategy.reviewPolicy &&
    a.executionStrategy.environment === b.executionStrategy.environment
  );
}
