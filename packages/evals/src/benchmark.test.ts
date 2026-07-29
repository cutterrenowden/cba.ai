/**
 * Benchmark snapshot: one JSON of headline metrics per run, written to
 * results/current.json. Committed baselines live in results/baseline.json;
 * the improvement loop compares the two files — this test only refuses
 * hard regressions against the committed baseline when one exists.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { generateScenarios } from "@cba/core";

import { evaluateWorld } from "./calibration-holdout.test";
import { devCases } from "./datasets/dev-cases";
import { generateScenarioInputs, PROPERTY_CORPUS_SEEDS } from "./generators";
import { checkScenarioSet } from "./support/checks";

const RESULTS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "results");

interface Benchmark {
  evalVersion: string;
  devCases: Record<
    string,
    { candidates: number; rejected: number; recommended: string | null }
  >;
  corpus: { seeds: number; invariantFailures: number };
  calibration: Record<string, { factor: number; uncalibratedMape: number; calibratedMape: number }>;
}

function runBenchmark(): Benchmark {
  const cases: Benchmark["devCases"] = {};
  for (const devCase of devCases()) {
    const set = generateScenarios(devCase.inputs);
    cases[devCase.name] = {
      candidates: set.candidates.length,
      rejected: set.rejected.length,
      recommended: set.recommendedPlanId,
    };
  }

  let invariantFailures = 0;
  for (const seed of PROPERTY_CORPUS_SEEDS) {
    const inputs = generateScenarioInputs(seed);
    invariantFailures += checkScenarioSet(inputs, generateScenarios(inputs)).length;
  }

  const calibration: Benchmark["calibration"] = {};
  const worlds: Array<[string, number, number]> = [
    ["bias_1.35", 1.35, 0.15],
    ["bias_0.75", 0.75, 0.15],
    ["bias_1.0", 1.0, 0.2],
    ["bias_3.0_clamped", 3.0, 0.1],
  ];
  for (const [name, bias, noiseSigma] of worlds) {
    const result = evaluateWorld({ name, bias, noiseSigma }, 101);
    calibration[name] = {
      factor: result.factor,
      uncalibratedMape: Math.round(result.uncalibratedMape * 1000) / 1000,
      calibratedMape: Math.round(result.calibratedMape * 1000) / 1000,
    };
  }

  return { evalVersion: "1.0.0", devCases: cases, corpus: { seeds: PROPERTY_CORPUS_SEEDS.length, invariantFailures }, calibration };
}

describe("benchmark snapshot", () => {
  it("writes results/current.json and does not regress the committed baseline", () => {
    const current = runBenchmark();
    mkdirSync(RESULTS_DIR, { recursive: true });
    writeFileSync(join(RESULTS_DIR, "current.json"), JSON.stringify(current, null, 2) + "\n");

    expect(current.corpus.invariantFailures).toBe(0);

    const baselineFile = join(RESULTS_DIR, "baseline.json");
    if (existsSync(baselineFile)) {
      const baseline: Benchmark = JSON.parse(readFileSync(baselineFile, "utf8"));
      for (const [world, metrics] of Object.entries(baseline.calibration)) {
        const now = current.calibration[world];
        expect(now, `world ${world} missing`).toBeDefined();
        // Hard gate: holdout error must not regress vs baseline by more
        // than 1 MAPE point on any world.
        expect(now.calibratedMape, `world ${world} calibrated MAPE`).toBeLessThanOrEqual(
          metrics.calibratedMape + 0.01,
        );
      }
    } else {
      writeFileSync(baselineFile, JSON.stringify(current, null, 2) + "\n");
      console.warn("benchmark: captured new baseline.json");
    }
  });
});
