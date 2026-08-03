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
    console.log(
      `  ${family}: N=${summary.n} medianAbsError=${summary.medianAbsError} bias=${summary.medianSignedError} ` +
        `coverage=${summary.coverage.inside}/${summary.coverage.n} headline=${summary.headline.emitted ? "emitted" : "WITHHELD"}`,
    );
  }
  console.log("");
  console.log(`Wrote ${mdPath}`);
  console.log(`Wrote ${jsonPath}`);
}

main();
