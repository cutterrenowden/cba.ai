/**
 * CALIBRATION CORPUS — the immutable table the Calibration Phase works from.
 *
 * One row per MEASURED benchmark execution (every measured run, including the
 * two auth-5 governance-ineligible ones, which carry `confirmatoryEligible:
 * false` — governance eligibility is a FLAG, not a deletion; and genuine model
 * inefficiency is data, so nothing is filtered for being wasteful).
 * Implementation-agent usage is strictly separated from evaluator/apparatus
 * usage — asserted numerically at build time, not assumed.
 *
 * This script is deliberately thin. The row mapping, the schema every row is
 * validated against, the duplicate/leakage gates and the serialization all
 * live in `src/benchmark/calibration-corpus.ts`, where the suite reproduces
 * the committed corpus byte-identically from the committed records. Re-running
 * this reproduces the same bytes; a corpus CHANGE requires a new version file,
 * never an edit to a committed one.
 *
 * v2 (2026-08-15): composition columns come from directUsage.totals — the
 * finalized implementer-only roll-up (outputFinalizedFromRollup) — not from
 * summing streamed per-request rows, whose outputTokens is a snapshot LOWER
 * BOUND on older records (56 vs true 4,685 on changesurface r1; found by
 * Agent A in round 1). The streamed sum is kept as its own column for
 * transparency. v1 is immutable and stays on disk with the defect.
 *
 * Alongside the corpus it writes `corpus-<version>-diagnostics.json`:
 * per-column missing-value counts and the regime coverage table
 * (modelId x agentVersion x repository x taskType), so a reader can see at a
 * glance which cells of the design space the corpus actually covers.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { readBenchmarkRecords } from "../src/benchmark/index";
import {
  CORPUS_VERSION,
  buildCalibrationCorpus,
  serializeCorpus,
} from "../src/benchmark/calibration-corpus";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(HERE, "..", "results", "calibration");
const OUT = join(OUT_DIR, `corpus-${CORPUS_VERSION}.json`);
const DIAGNOSTICS_OUT = join(OUT_DIR, `corpus-${CORPUS_VERSION}-diagnostics.json`);

function main(): void {
  const { corpus, diagnostics } = buildCalibrationCorpus(readBenchmarkRecords());

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT, serializeCorpus(corpus));
  writeFileSync(DIAGNOSTICS_OUT, `${JSON.stringify(diagnostics, null, 2)}\n`);

  process.stdout.write(
    `corpus ${CORPUS_VERSION}: ${corpus.observationCount} observations (${corpus.confirmatoryEligibleCount} confirmatory-eligible) -> ${OUT}\n`,
  );
  process.stdout.write(`diagnostics -> ${DIAGNOSTICS_OUT}\n`);
  process.stdout.write("missing values by column (full table in the diagnostics file):\n");
  const missing = Object.entries(diagnostics.missingValueCounts).filter(([, count]) => count > 0);
  if (missing.length === 0) {
    process.stdout.write("  (none: every column has a value in every observation)\n");
  }
  for (const [column, count] of missing) {
    process.stdout.write(`  ${column}: ${count}/${corpus.observationCount}\n`);
  }
  process.stdout.write("regime coverage (modelId x agentVersion x repository x taskType):\n");
  for (const regime of diagnostics.regimeCoverage) {
    process.stdout.write(
      `  ${regime.modelId} | ${regime.agentVersion} | ${regime.repositoryId} | ${regime.taskType}: ${regime.observations} (${regime.confirmatoryEligible} eligible)\n`,
    );
  }
}

main();
