# @cba/evals — planning-engine evaluation system

Versioned evaluation of the deterministic planning engine (`@cba/core`).
Runs with the workspace test suite: `pnpm --filter @cba/evals test`.

## What is evaluated, and how

| Suite | File | What it proves |
|---|---|---|
| Invariants | `src/invariants.test.ts` | Determinism (value-identical rerun), packet-order invariance, triplet ordering on every reported number, cost buckets summing to the total, schedule/DAG consistency, critical-path slack, policy gates re-derived from raw facts, Pareto dominance recomputed from scratch, named-pick argmins — over 12 hand-written dev cases and a 60-seed generated corpus. |
| Monotonicity | `src/monotonicity.test.ts` | Directional properties per surviving plan id: more effort/rates never cheaper or faster, more reviewer capacity never slower, AI price scales exactly the AI bucket, reduced scope never costs more, widening uncertainty moves no expected value. |
| Sensitivity | `src/sensitivity-flips.test.ts` | Every reported flip multiplier actually flips the recommendation when applied; every "no flip" is probe-complete; absorption-ceiling arithmetic (ratio + linearity in reviewer hours — the arithmetic the client's what-if clause displays). |
| Calibration (holdout) | `src/calibration-holdout.test.ts` | Estimator behavior on synthetic worlds with a train/holdout split: correction direction, clamping, abstention below the sample minimum, robustness margin, material improvement on biased worlds. |
| Golden regression | `src/golden.test.ts` + `src/datasets/golden/` | Pinned per-case summaries; any number an engine change moves shows up as a reviewable JSON diff. |
| Benchmark | `src/benchmark.test.ts` + `results/` | One headline-metrics JSON per run (`current.json`) gated against the committed `baseline.json`. |

## Dataset roles

- **Development cases** (`src/datasets/dev-cases.ts`) — 12 named synthetic
  scenarios, one per regime (deadline-bound, budget-bound, no-AI org,
  intern pod, security-heavy, contention, no-viable, degenerate inputs).
  Openly inspectable while developing.
- **Property corpus** (`src/generators.ts`) — seeded (seeds 1–60),
  reproducible generated inputs for coverage beyond the hand-written cases.
- **Calibration training vs holdout** (`src/calibration-holdout.test.ts`) —
  simulated outcome worlds; the calibrator sees only the training split
  and is scored on projects it never saw.
- **Regression cases** (`src/datasets/golden/`) — current pinned outputs
  of every dev case. To update: delete the JSON, re-run, review the diff,
  commit deliberately. Never edit a golden file by hand to make a test pass.

## Honest labeling

**Every dataset in this package is synthetic.** The repository contains no
real historical delivery outcomes, so:

- The calibration evaluation validates the *estimator* (direction,
  clamping, robustness on simulated worlds). It is **not** evidence of
  real-world forecasting accuracy — that claim requires real logged
  outcomes via the product's Log-actuals flow, which do not yet exist.
- The invariant/monotonicity suites prove internal mathematical
  consistency, not that the cost model's constants match any real
  organization.
- The AI input-processing layer (`@cba/ai`) is exercised elsewhere with a
  mock provider; judging real LLM interpretation quality needs labeled
  real backlogs and is out of scope here. The architectural boundary the
  evals do protect: all decision-critical numbers are recomputed
  deterministically from structured inputs — nothing in these suites ever
  consults a model.

## Versioning

`DEV_CASES_VERSION` (datasets) and `evalVersion` (benchmark output) gate
comparability: bump them whenever a case is added or changed, and
regenerate goldens + baseline in the same commit.
