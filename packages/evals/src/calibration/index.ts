/**
 * OFFLINE CALIBRATION.
 *
 *   observations.ts  one row per measured execution, per driver; tier weights
 *   holdout.ts       group-aware splits by repository, task and time
 *   experiment.ts    the interpretable fit, and scoring on an untouched holdout
 *
 * NOTHING HERE IS APPLIED. `CalibrationExperiment.appliedToProduct` is
 * `false` as a TYPE, not as a value somebody could set — applying a fitted
 * factor is a separate deliberate act, and no code in this repository performs
 * it.
 */
export * from "./observations";
export * from "./holdout";
export * from "./experiment";
