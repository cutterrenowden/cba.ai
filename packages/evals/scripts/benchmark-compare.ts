/**
 * PREDICTED AGAINST ACTUAL, ACROSS THE BENCHMARK STORE.
 *
 *   pnpm --filter @cba/evals run benchmark:compare
 *
 * Closes the gap the previous pass left open: `ai-accuracy/attribution.ts`
 * decomposes error over the completed-project FIXTURE corpus and has no way to
 * read a benchmark record. This reads the records.
 *
 * Reports, per record: active agent-hours, tokens per active agent-hour, total
 * tokens, cost and duration, each predicted against actual, with the token and
 * cost errors decomposed in log space into the links that caused them. Then it
 * rolls up — over MEASURED EVIDENCE ONLY, because a rollup that included a
 * synthetic fixture would be reporting a fixture author's arithmetic as
 * forecast accuracy.
 */
import {
  BENCHMARK_RESULTS_DIR,
  compareBenchmarkRecord,
  readBenchmarkRecords,
  summarizeComparisons,
} from "../src/benchmark/index";

function main(): void {
  const dirArg = process.argv.find((arg) => arg.startsWith("--dir="));
  const dir = dirArg ? dirArg.slice("--dir=".length) : BENCHMARK_RESULTS_DIR;

  const records = readBenchmarkRecords(dir);
  if (records.length === 0) {
    process.stdout.write(`no benchmark records under ${dir}\n`);
    return;
  }

  const comparisons = records.map(compareBenchmarkRecord);

  for (const comparison of comparisons) {
    process.stdout.write(`\n${"=".repeat(78)}\n${comparison.runId}\n${"=".repeat(78)}\n`);
    for (const statement of comparison.statements) {
      process.stdout.write(`  ${statement}\n`);
    }
  }

  const summary = summarizeComparisons(comparisons);
  process.stdout.write(`\n${"=".repeat(78)}\nSUMMARY\n${"=".repeat(78)}\n`);
  process.stdout.write(
    `  measured evidence: ${summary.evidenceCount}    not evidence: ${summary.nonEvidenceCount}\n\n`,
  );
  for (const row of summary.byMetric) {
    process.stdout.write(
      `  ${row.label.padEnd(32)} comparable ${String(row.comparableCount).padStart(3)}` +
        `   median fold ${row.medianFold === null ? "  n/a" : row.medianFold.toFixed(2).padStart(5)}` +
        `   inside band ${row.insideBandCount}/${row.bandedCount}\n`,
    );
  }
  process.stdout.write(`\n  ${summary.claim}\n\n`);
}

main();
