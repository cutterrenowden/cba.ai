/**
 * AI-cost forecast accuracy — REPORT step.
 *
 * Runs the accuracy framework over the committed completed-project fixtures
 * and writes a deterministic Markdown + JSON report.
 *
 * Deterministic by construction: no clock, no randomness, no network, no
 * database. Two runs on two machines produce byte-identical files, so the
 * output can be committed and reviewed as a diff.
 *
 * Usage:
 *   pnpm --filter @cba/evals run ai:accuracy
 *   pnpm --filter @cba/evals run ai:accuracy -- --out=results/ai-accuracy
 *   pnpm --filter @cba/evals run ai:accuracy -- --stdout
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import {
  COMPLETED_PROJECT_FIXTURES,
  computeAiAccuracyReport,
  renderAiAccuracyReport,
} from "../src/ai-accuracy/index";

const DEFAULT_OUT = "results/ai-accuracy";

function parseArgs(argv: string[]): { out: string; stdout: boolean } {
  let out = DEFAULT_OUT;
  let stdout = false;
  for (const arg of argv) {
    if (arg.startsWith("--out=")) out = arg.slice("--out=".length);
    else if (arg === "--stdout") stdout = true;
  }
  return { out, stdout };
}

function main(): void {
  const { out, stdout } = parseArgs(process.argv.slice(2));
  const report = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES);
  const markdown = renderAiAccuracyReport(report);

  if (stdout) {
    process.stdout.write(markdown);
    return;
  }

  mkdirSync(out, { recursive: true });
  const mdPath = path.join(out, "REPORT.md");
  const jsonPath = path.join(out, "report.json");
  writeFileSync(mdPath, markdown, "utf8");
  writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  // Console summary: the banner first, always.
  console.log(report.corpus.originStatement);
  console.log("");
  console.log(
    `${report.corpus.total} fixtures · reconciled ${report.arithmeticReconciliation.passed}/${report.arithmeticReconciliation.n} · ` +
      `scale checked against recorded history ${report.scaleCredibility.checkedAgainstRecordedHistory}/${report.corpus.total} · ` +
      `passed every runnable scale check while materially wrong ${report.scaleCredibility.scalePassedWhileForecastMateriallyWrong}`,
  );
  for (const family of ["tokens", "cost", "agentHours"] as const) {
    const summary = report.overall[family];
    const skew = summary.skew;
    console.log(
      `  ${family}: N=${summary.n} medianAbsError=${summary.medianAbsError} bias=${summary.medianSignedError} ` +
        `MdAPE=${skew.mdape.value} WAPE=${skew.wape.value} fold=${skew.foldError.value} ` +
        `coverage=${summary.coverage.inside}/${summary.coverage.n} headline=${summary.headline.emitted ? "emitted" : "WITHHELD"}`,
    );
  }
  console.log("");

  // The two readings a caller most needs to see without opening the file: is a
  // favourable median hiding bad large-project forecasts, and is there any
  // historical backtest behind any of this?
  for (const row of report.largeProjectGuard.byFamily) {
    if (row.materialDivergence) console.log(`  LARGE-PROJECT GUARD — ${row.statement}`);
  }
  console.log(
    `  Historical backtest records: ${report.datasetSeparation.marketAccuracyEvidence} ` +
      `(categories: ${report.corpus.byCategory.map((c) => `${c.category}=${c.count}`).join(", ")})`,
  );

  // WHICH LINK CARRIED THE ERROR. Printed here because it is the one reading a
  // caller most often wants without opening the file: a final error number
  // says how wrong, and this says which intermediate prediction made it so.
  const attribution = report.errorAttribution;
  console.log(
    `  ERROR ATTRIBUTION — link carrying the largest share of the token error: ` +
      (attribution.dominantFactorCounts.length > 0
        ? attribution.dominantFactorCounts.map((d) => `${d.factor}=${d.records}`).join(", ")
        : "none measurable"),
  );
  for (const row of attribution.bySource) {
    console.log(
      `    ${row.source}: compared ${row.comparedOn}/${row.n}` +
        (row.comparedAgainstInputOn > 0 ? ` (input-only ${row.comparedAgainstInputOn})` : "") +
        `, median fold ${row.foldError === null ? "unavailable" : `${row.foldError.toFixed(2)}x`}`,
    );
  }
  console.log(
    `  ERROR ATTRIBUTION — evidence-eligible records ${attribution.evidenceRecords}, claim ` +
      (attribution.claim.emitted ? "EMITTED" : "WITHHELD") +
      (attribution.chainsThatDoNotClose.length > 0
        ? `, CHAINS THAT DO NOT CLOSE: ${attribution.chainsThatDoNotClose.length}`
        : ", every chain closes"),
  );
  // One line per (defect, evidence world). Never one line per defect: the
  // status and the ledger belong to a single run, and collapsing the two
  // worlds into one line is exactly how this probe once reported a Layer 3
  // defect that did not exist.
  for (const probe of report.defectDetectability.probes) {
    for (const run of probe.runs) {
      console.log(
        `  DEFECT PROBE — ${probe.label} [${run.world}]: bare error ${(probe.maxAbsError * 100).toFixed(0)}%, ` +
          `status ${run.validationStatus}, ` +
          `caught by ${run.caughtBy.length > 0 ? run.caughtBy.join(", ") : "NOTHING"}, ` +
          `blocked publication: ${run.publicationBlocked ? "yes" : "NO"}`,
      );
    }
  }
  console.log("");
  console.log(`Wrote ${mdPath}`);
  console.log(`Wrote ${jsonPath}`);
}

main();
