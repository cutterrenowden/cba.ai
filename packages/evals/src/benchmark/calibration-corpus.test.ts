/**
 * THE CORPUS IS REPRODUCIBLE, VALIDATED, AND CANNOT LEAK THE EVALUATOR.
 *
 * The committed corpus-v2.json is the immutable table every calibration
 * analysis works from. This suite is the contract on the tool that writes it:
 *
 *   BYTE-IDENTITY — rebuilding from the committed records reproduces the
 *   committed file exactly. A builder change that alters even one byte of v2
 *   fails here and must ship as v3 instead, which is the versioning rule made
 *   mechanical.
 *
 *   PINS — 14 observations, 12 confirmatory-eligible. These may not move
 *   without new measured records, and no free (unpaid) work can produce one.
 *
 *   REFUSALS — a duplicate run or evaluator usage summed into implementation
 *   numbers is an ERROR at build time, not a corpus with a footnote.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import type { BenchmarkExecutionRecord } from "@cba/contracts";

import {
  CORPUS_VERSION,
  CorpusObservationSchema,
  buildCalibrationCorpus,
  corpusDiagnostics,
  serializeCorpus,
} from "./calibration-corpus";
import { readBenchmarkRecords } from "./store";

const HERE = dirname(fileURLToPath(import.meta.url));
const COMMITTED = join(HERE, "..", "..", "results", "calibration", `corpus-${CORPUS_VERSION}.json`);

/** Windows checkouts may translate line endings; the comparison must not care. */
function normalize(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

function records(): BenchmarkExecutionRecord[] {
  return readBenchmarkRecords();
}

describe("corpus reproduction", () => {
  it("reproduces the committed corpus byte-identically from the committed records", () => {
    const { corpus } = buildCalibrationCorpus(records());
    expect(normalize(serializeCorpus(corpus))).toBe(normalize(readFileSync(COMMITTED, "utf8")));
  });

  it("holds the corpus pins: 14 observations, 12 confirmatory-eligible", () => {
    const { corpus } = buildCalibrationCorpus(records());
    expect(corpus.observationCount).toBe(14);
    expect(corpus.confirmatoryEligibleCount).toBe(12);
  });

  it("validates every observation against the row schema before anything is written", () => {
    const { corpus } = buildCalibrationCorpus(records());
    for (const row of corpus.observations) {
      expect(() => CorpusObservationSchema.parse(row)).not.toThrow();
    }
    // And the schema is strict: an undeclared column is a corpus change.
    expect(() =>
      CorpusObservationSchema.parse({ ...corpus.observations[0], surpriseColumn: 1 }),
    ).toThrow(/unrecognized|Unrecognized/);
  });
});

describe("corpus refusals", () => {
  it("refuses the same run appearing twice", () => {
    const all = records();
    const measured = all.find((r) => r.outcome.status === "measured") as BenchmarkExecutionRecord;
    expect(() => buildCalibrationCorpus([...all, measured])).toThrow(/appears twice/);
  });

  it("refuses, numerically, implementation numbers that swallowed the evaluator's usage", () => {
    const all = records();
    const victim = all.find(
      (r) =>
        r.outcome.status === "measured" &&
        (r.execution as { directUsage?: { harnessTotals?: { totalTokens: number } } }).directUsage
          ?.harnessTotals !== undefined,
    ) as BenchmarkExecutionRecord;
    const tampered = JSON.parse(JSON.stringify(victim)) as BenchmarkExecutionRecord;
    const du = (tampered.execution as { directUsage: { harnessTotals: { totalTokens: number } } })
      .directUsage;
    // The classic leakage: recording the HARNESS total (implementer +
    // evaluator) as the implementation's actual.
    (tampered.outcome as { actualTotalTokens: number }).actualTotalTokens =
      du.harnessTotals.totalTokens;
    const rest = all.filter((r) => r.runId !== victim.runId);
    expect(() => buildCalibrationCorpus([...rest, tampered])).toThrow(/evaluator-leakage/);
  });

  it("refuses a recorded actual that no longer reproduces the implementer-only ledger total", () => {
    const all = records();
    const victim = all.find(
      (r) =>
        r.outcome.status === "measured" &&
        (r.execution as { directUsage?: { totals?: { outputTokens: number } } }).directUsage
          ?.totals !== undefined,
    ) as BenchmarkExecutionRecord;
    const tampered = JSON.parse(JSON.stringify(victim)) as BenchmarkExecutionRecord;
    // Shift the ledger's implementer-only totals out from under the recorded
    // actual. The mutation bypasses the record contract deliberately — the
    // check under test is the corpus's own, and it must not depend on every
    // upstream validator having run.
    const du = (tampered.execution as {
      directUsage: { totals: { outputTokens: number; totalTokens: number } };
    }).directUsage;
    du.totals.outputTokens += 1_000;
    du.totals.totalTokens += 1_000;
    const rest = all.filter((r) => r.runId !== victim.runId);
    expect(() => buildCalibrationCorpus([...rest, tampered])).toThrow(/evaluator-leakage/);
  });
});

describe("corpus diagnostics", () => {
  it("reports every column's missing-value count, zeros included", () => {
    const { corpus, diagnostics } = buildCalibrationCorpus(records());
    const columns = Object.keys(CorpusObservationSchema.shape);
    expect(Object.keys(diagnostics.missingValueCounts)).toEqual(columns);
    for (const count of Object.values(diagnostics.missingValueCounts)) {
      expect(count).toBeGreaterThanOrEqual(0);
      expect(count).toBeLessThanOrEqual(corpus.observationCount);
    }
  });

  it("covers every observation exactly once in the regime table", () => {
    const { corpus, diagnostics } = buildCalibrationCorpus(records());
    const total = diagnostics.regimeCoverage.reduce((a, regime) => a + regime.observations, 0);
    const eligible = diagnostics.regimeCoverage.reduce(
      (a, regime) => a + regime.confirmatoryEligible,
      0,
    );
    expect(total).toBe(corpus.observationCount);
    expect(eligible).toBe(corpus.confirmatoryEligibleCount);
    // The three regimes measured so far. A new regime appearing here means new
    // measured records exist — which no free work can produce.
    expect(diagnostics.regimeCoverage.length).toBe(3);
  });

  it("is itself reproducible from the corpus alone", () => {
    const { corpus, diagnostics } = buildCalibrationCorpus(records());
    expect(corpusDiagnostics(corpus)).toEqual(diagnostics);
  });
});
