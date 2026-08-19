/**
 * THE OFFLINE CALIBRATION EXPERIMENT.
 *
 *   pnpm --filter @cba/evals run calibrate:offline
 *
 * Builds a driver-level dataset from the benchmark store (and from imported
 * public runs, of which there are none while the registry gate is shut), fits
 * one interpretable multiplicative factor per driver, and scores each fit on
 * a holdout the fit never saw — by repository, by task, and by time.
 *
 * NOTHING THIS PRINTS IS APPLIED. There is no code path from this script to a
 * forecasting constant, a config value, or a customer-visible range. Applying
 * a factor is a separate deliberate act, and on today's corpus there is no
 * factor to apply: no execution has been measured, so no driver has a
 * predicted/actual pair.
 */
import {
  buildCalibrationDataset,
  runCalibrationExperiment,
} from "../src/calibration/index";
import { readBenchmarkRecords, BENCHMARK_RESULTS_DIR } from "../src/benchmark/index";
import { importableSources } from "../src/public-data/index";

function main(): void {
  const dirArg = process.argv.find((arg) => arg.startsWith("--dir="));
  const dir = dirArg ? dirArg.slice("--dir=".length) : BENCHMARK_RESULTS_DIR;

  const records = readBenchmarkRecords(dir);
  const importable = importableSources();

  const dataset = buildCalibrationDataset({ records, externalRuns: [] });
  const experiment = runCalibrationExperiment(dataset.observations);

  process.stdout.write(
    [
      "",
      "=".repeat(78),
      "OFFLINE CALIBRATION EXPERIMENT",
      "=".repeat(78),
      `  benchmark records read:      ${records.length}`,
      `  importable public sources:   ${importable.length}`,
      `  driver observations:         ${dataset.observations.length}`,
      "",
      "  observations by tier:",
      ...Object.entries(dataset.byTier).map(([tier, count]) => `    ${tier.padEnd(26)} ${count}`),
      "",
      "  observations by driver (correction / level):",
      ...Object.entries(dataset.byDriver).map(
        ([driver, counts]) => `    ${driver.padEnd(38)} ${counts.correction} / ${counts.level}`,
      ),
      "",
    ].join("\n"),
  );

  if (dataset.excluded.length > 0) {
    process.stdout.write("  excluded, and why:\n");
    for (const entry of dataset.excluded) {
      process.stdout.write(`    ${entry.id}: ${entry.reason}\n`);
    }
    process.stdout.write("\n");
  }

  process.stdout.write(`${"-".repeat(78)}\nCORRECTIONS\n${"-".repeat(78)}\n`);
  for (const correction of experiment.corrections) {
    process.stdout.write(`  ${correction.statement}\n`);
  }

  process.stdout.write(`\n${"-".repeat(78)}\nLEVELS (weak priors)\n${"-".repeat(78)}\n`);
  for (const level of experiment.levels) {
    process.stdout.write(`  ${level.statement}\n`);
  }

  process.stdout.write(`\n${"-".repeat(78)}\nHOLDOUTS\n${"-".repeat(78)}\n`);
  for (const holdout of experiment.holdouts) {
    process.stdout.write(`  ${holdout.statement}\n`);
    if (holdout.leaked.length > 0) {
      process.stdout.write(`    LEAK: ${holdout.leaked.join(", ")}\n`);
    }
  }

  process.stdout.write(
    [
      "",
      "=".repeat(78),
      `  ${experiment.claim}`,
      `  every split group-clean: ${experiment.allSplitsClean}`,
      `  applied to the product:  ${experiment.appliedToProduct}`,
      "",
    ].join("\n"),
  );
}

main();
