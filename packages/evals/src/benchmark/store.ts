/**
 * WHERE COMPLETED RUNS LIVE, AND WHAT THE PILE OF THEM IS ALLOWED TO CLAIM.
 *
 * ===========================================================================
 * LAYOUT
 * ===========================================================================
 *
 *   packages/evals/results/benchmark/
 *     index.json                                  <- summary + the claim gate
 *     <repositoryId>/<taskId>/<runId>.json        <- one record per run
 *
 * One file per run, never an appended log: a repeated execution of the same
 * task is a SEPARATE record with its own run id, so variance between
 * repetitions is visible as separate files rather than averaged away at write
 * time. The path is derived from the record, so a file cannot end up
 * describing a run other than the one its name says.
 *
 * Files are written with sorted keys and a trailing newline. A record is a
 * committed artifact; a diff between two of them should show what changed in
 * the RUN, not what changed in the serialiser.
 *
 * ===========================================================================
 * THE CLAIM GATE
 * ===========================================================================
 *
 * `buildBenchmarkIndex` computes, alongside the counts, the sentence that
 * states what this corpus may be used to claim. While no record is measured
 * evidence, that sentence says so in the artifact itself — not in a README
 * somebody may not read, and not as a caveat a slide can drop. The suite
 * asserts the sentence, so the day the first real record lands the assertion
 * fails and a human has to look at it.
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  BenchmarkExecutionRecordSchema,
  isBenchmarkEvidence,
  type BenchmarkExecutionRecord,
  type BenchmarkRepositoryClass,
  type BenchmarkTaskType,
} from "@cba/contracts";

import { canonicalValue } from "./digest";

export const BENCHMARK_RESULTS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "results",
  "benchmark",
);

export const BENCHMARK_INDEX_VERSION = "1.0.0";

/** Path of a record's file, relative to the results directory. */
export function recordRelativePath(record: BenchmarkExecutionRecord): string {
  return join(
    record.preExecution.repository.id,
    record.preExecution.task.id,
    `${record.runId}.json`,
  );
}

/** Serialise with sorted keys and a trailing newline. */
export function serializeBenchmarkRecord(record: BenchmarkExecutionRecord): string {
  return `${JSON.stringify(canonicalValue(record), null, 2)}\n`;
}

export function parseBenchmarkRecord(raw: string): BenchmarkExecutionRecord {
  return BenchmarkExecutionRecordSchema.parse(JSON.parse(raw));
}

export interface WriteOptions {
  /** Defaults to BENCHMARK_RESULTS_DIR. */
  dir?: string;
}

export function writeBenchmarkRecord(
  record: BenchmarkExecutionRecord,
  options: WriteOptions = {},
): string {
  const root = options.dir ?? BENCHMARK_RESULTS_DIR;
  const path = join(root, recordRelativePath(record));
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, serializeBenchmarkRecord(record), "utf8");
  return path;
}

/**
 * Every record in the store, sorted by path so the order is the same on every
 * machine. A file that does not satisfy the contract throws with its path —
 * silently skipping it would mean a corrupt record disappears from the counts
 * that decide what may be claimed.
 */
export interface BenchmarkRecordReadResult {
  records: BenchmarkExecutionRecord[];
  /** Files present but refused by the contract, with the first reason. */
  unreadable: Array<{ path: string; reason: string }>;
}

/**
 * Read every record, keeping files the CONTRACT refuses out of the result —
 * loudly.
 *
 * A tightened contract can retroactively refuse a historical record (the
 * duplicate-message-id backstop refuses the third paid run's persisted file,
 * whose token total was inflated exactly that way). Such a file is history:
 * it stays on disk and in git, it is named on stderr at every read, and it is
 * excluded from evidence, indexing and calibration — which is stricter than
 * any downstream filter could be. What must NOT happen is one refused record
 * making the whole store unreadable, because the store is how the NEXT run
 * finds its frozen forecast.
 */
export function readBenchmarkRecordsDetailed(
  dir: string = BENCHMARK_RESULTS_DIR,
): BenchmarkRecordReadResult {
  const records: BenchmarkExecutionRecord[] = [];
  const unreadable: BenchmarkRecordReadResult["unreadable"] = [];
  for (const file of jsonFilesUnder(dir).sort()) {
    try {
      records.push(parseBenchmarkRecord(readFileSync(file, "utf8")));
    } catch (error) {
      unreadable.push({ path: file, reason: (error as Error).message.slice(0, 300) });
    }
  }
  return { records, unreadable };
}

export function readBenchmarkRecords(dir: string = BENCHMARK_RESULTS_DIR): BenchmarkExecutionRecord[] {
  const { records, unreadable } = readBenchmarkRecordsDetailed(dir);
  for (const entry of unreadable) {
    process.stderr.write(
      `benchmark record REFUSED by the contract and excluded from the store: ${entry.path}\n  ${entry.reason}\n`,
    );
  }
  return records;
}

function jsonFilesUnder(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir).sort();
  } catch {
    return [];
  }
  const out: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...jsonFilesUnder(full));
    } else if (entry.endsWith(".json") && entry !== "index.json") {
      out.push(full);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The index
// ---------------------------------------------------------------------------

/**
 * The sentence a corpus with no measured evidence is required to carry.
 * Exported so the suite asserts the exact text rather than a paraphrase.
 */
export const NO_EVIDENCE_CLAIM =
  "No measured execution record exists in this corpus. No forecast-accuracy claim may be made from it, at any sample size, however many synthetic records it contains.";

export interface BenchmarkIndex {
  indexVersion: string;
  recordCount: number;
  /** Records that are BOTH measured and carry an outcome. */
  measuredEvidenceCount: number;
  syntheticRecordCount: number;
  /** Real runs that produced no telemetry. Tracked gaps, not evidence. */
  unavailableOutcomeCount: number;
  coverage: {
    repositoryClasses: Record<BenchmarkRepositoryClass, number>;
    taskTypes: Record<BenchmarkTaskType, number>;
  };
  /** What this corpus may be used to claim. Always present. */
  accuracyClaim: string;
  runIds: string[];
}

const ALL_CLASSES: BenchmarkRepositoryClass[] = ["small", "medium", "large"];
const ALL_TASK_TYPES: BenchmarkTaskType[] = [
  "bug_fix",
  "ui_feature",
  "backend_feature",
  "api_integration",
  "database_migration",
  "test_expansion",
  "refactor",
  "multi_service_feature",
];

/**
 * Coverage counts EVIDENCE ONLY.
 *
 * A synthetic record filling the `large` slot would make the corpus look
 * covered while covering nothing, and coverage is the number a reader uses to
 * decide whether a result generalises. Counting fixtures here would be the
 * quietest possible way to overstate the corpus.
 */
export function buildBenchmarkIndex(records: BenchmarkExecutionRecord[]): BenchmarkIndex {
  const repositoryClasses = Object.fromEntries(
    ALL_CLASSES.map((c) => [c, 0]),
  ) as Record<BenchmarkRepositoryClass, number>;
  const taskTypes = Object.fromEntries(ALL_TASK_TYPES.map((t) => [t, 0])) as Record<
    BenchmarkTaskType,
    number
  >;

  let measured = 0;
  let synthetic = 0;
  let unavailable = 0;

  for (const record of records) {
    if (record.evidenceClass === "synthetic_fixture") synthetic += 1;
    if (record.outcome.status === "unavailable") unavailable += 1;
    if (isBenchmarkEvidence(record)) {
      measured += 1;
      repositoryClasses[record.preExecution.projectClass] += 1;
      taskTypes[record.preExecution.task.type] += 1;
    }
  }

  return {
    indexVersion: BENCHMARK_INDEX_VERSION,
    recordCount: records.length,
    measuredEvidenceCount: measured,
    syntheticRecordCount: synthetic,
    unavailableOutcomeCount: unavailable,
    coverage: { repositoryClasses, taskTypes },
    accuracyClaim:
      measured === 0
        ? NO_EVIDENCE_CLAIM
        : `${measured} measured execution record(s). Any accuracy figure derived from them must be reported with this sample size beside it, and the corpus additionally holds ${synthetic} synthetic record(s) that must never be counted alongside them.`,
    runIds: records.map((r) => r.runId).sort(),
  };
}

export function writeBenchmarkIndex(index: BenchmarkIndex, options: WriteOptions = {}): string {
  const root = options.dir ?? BENCHMARK_RESULTS_DIR;
  const path = join(root, "index.json");
  mkdirSync(root, { recursive: true });
  writeFileSync(path, `${JSON.stringify(canonicalValue(index), null, 2)}\n`, "utf8");
  return path;
}
