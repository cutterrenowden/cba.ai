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
 *   PINS — 18 observations, 16 confirmatory-eligible (v3 added the semver
 *   third-repository run; v4 added cost-basis columns without changing the
 *   observation set; v5 added the three subscription-comparability
 *   executions, the first rows on the notional branch). These may not move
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

  it("holds the corpus pins: 18 observations, 16 confirmatory-eligible", () => {
    const { corpus } = buildCalibrationCorpus(records());
    expect(corpus.observationCount).toBe(18);
    expect(corpus.confirmatoryEligibleCount).toBe(16);
    // The fifteenth is semver r1, authorized under auth-7 and eligible.
    const semver = corpus.observations.find((row) => row.repositoryId === "semver");
    expect(semver?.confirmatoryEligible).toBe(true);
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

describe("cost-basis routing (agent E, GAP-2)", () => {
  it("keeps a subscription record's notional cost OUT of the invoiced column", () => {
    // E's exact scenario: a measured record whose costDetail says
    // subscription_notional. Its dollar figure must land in the notional
    // column, with the invoiced column null — not enter the corpus as money.
    const all = records();
    const victim = all.find((r) => r.outcome.status === "measured") as BenchmarkExecutionRecord;
    const tampered = JSON.parse(JSON.stringify(victim)) as BenchmarkExecutionRecord;
    const outcome = tampered.outcome as {
      actualAiCostUsd: number;
      costDetail?: Record<string, unknown>;
    };
    outcome.costDetail = {
      subscriptionAllocatedUsd: outcome.actualAiCostUsd,
      costBasis: "subscription_notional",
    };
    const rest = all.filter((r) => r.runId !== victim.runId);
    const { corpus } = buildCalibrationCorpus([...rest, tampered]);
    const row = corpus.observations.find((r) => r.runId === victim.runId);
    expect(row?.costBasis).toBe("subscription_notional");
    expect(row?.implementationCostUsd).toBeNull();
    expect(row?.implementationCostNotionalUsd).toBe(outcome.actualAiCostUsd);
  });

  it("routes every committed row by its basis: 15 invoiced, 3 notional", () => {
    // The three subscription-comparability executions are the first rows to
    // exercise the notional branch on committed data. The routing is the
    // whole point of GAP-2: a notional figure may never sit in the invoiced
    // column, where a cost analysis would read it as money that was spent.
    const { corpus } = buildCalibrationCorpus(records());
    const notional = corpus.observations.filter(
      (row) => row.costBasis === "subscription_notional",
    );
    expect(notional.map((row) => row.runId).sort()).toEqual([
      "express--express-utils-test-expansion--sub-c1-b",
      "express--express-utils-test-expansion--sub-c2",
      "express--express-utils-test-expansion--sub-c3",
    ]);
    for (const row of corpus.observations) {
      if (row.costBasis === "subscription_notional") {
        expect(row.implementationCostUsd, row.runId).toBeNull();
        expect(row.implementationCostNotionalUsd, row.runId).not.toBeNull();
      } else {
        expect(row.costBasis, row.runId).toBe("internal_compute_rate");
        expect(row.implementationCostUsd, row.runId).not.toBeNull();
        expect(row.implementationCostNotionalUsd, row.runId).toBeNull();
      }
    }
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
    // The five regimes measured so far (semver at 2.1.233 joined in v3; the
    // subscription-comparability reps joined in v5 as express @ 2.1.233,
    // distinct from the api-billed express reps at 2.1.232 — the version
    // axis of the pooling verdict's disclosed billing x version mixture). A
    // new regime appearing here means new measured records exist — which no
    // free work can produce.
    expect(diagnostics.regimeCoverage.length).toBe(5);
  });

  it("is itself reproducible from the corpus alone", () => {
    const { corpus, diagnostics } = buildCalibrationCorpus(records());
    expect(corpusDiagnostics(corpus)).toEqual(diagnostics);
  });
});
