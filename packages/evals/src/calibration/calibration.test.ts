/**
 * The offline calibration experiment.
 *
 * Two families of test here, and they are testing opposite things:
 *
 *   - against the REAL corpus, that nothing can be calibrated and the
 *     experiment says so;
 *   - against CONSTRUCTED observations, that the machinery is correct when
 *     evidence eventually exists.
 *
 * The constructed rows are built directly rather than through the benchmark
 * store, and they never pass through `buildCalibrationDataset` from a record —
 * so they cannot leak into a real corpus count, and no test in this file can
 * accidentally report a fitted factor as a property of this repository.
 */
import { describe, expect, it } from "vitest";

import {
  EXTERNAL_RUN_SCHEMA_VERSION,
  ExternalAgentRunRecordSchema,
  BenchmarkExecutionRecordSchema,
} from "@cba/contracts";

import { readBenchmarkRecords } from "../benchmark/store";
import { frozenRecordFixture } from "../benchmark/auto/test-fixtures";
import {
  CALIBRATION_DRIVERS,
  TIER_WEIGHTS,
  buildCalibrationDataset,
  isCorrectionObservation,
  observationsFromExternalRun,
  observationsFromRecord,
  type DriverObservation,
} from "./observations";
import {
  DEFAULT_MINIMUM_PARTITIONS,
  leakedGroups,
  splitIsClean,
  splitObservations,
} from "./holdout";
import {
  MIN_CORRECTION_OBSERVATIONS,
  evaluateOnHoldout,
  fitDriverCorrection,
  fitDriverLevel,
  runCalibrationExperiment,
  weightedMedian,
} from "./experiment";

// ---------------------------------------------------------------------------
// Constructed observations
// ---------------------------------------------------------------------------

function observation(overrides: Partial<DriverObservation> & { actual: number }): DriverObservation {
  return {
    observationId: `obs-${Math.abs(overrides.actual)}-${overrides.taskId ?? "t"}`,
    driver: "active_agent_hours",
    tier: "local_same_agent",
    groupId: `${overrides.repositoryId ?? "repo"}:${overrides.taskId ?? "t"}`,
    repositoryId: "repo",
    taskId: "t",
    observedOn: "2026-08-01",
    predicted: 4,
    weight: TIER_WEIGHTS.local_same_agent,
    provenance: "constructed for this test",
    ...overrides,
  };
}

/** n correction observations whose actual is `factor` times the prediction. */
function correctionRows(count: number, factor: number): DriverObservation[] {
  return Array.from({ length: count }, (_, index) =>
    observation({
      observationId: `obs-${index}`,
      repositoryId: `repo-${index}`,
      taskId: `task-${index}`,
      groupId: `repo-${index}:task-${index}`,
      predicted: 4,
      actual: 4 * factor,
      observedOn: `2026-08-${String(index + 1).padStart(2, "0")}`,
    }),
  );
}

// ---------------------------------------------------------------------------
// Weighted statistics
// ---------------------------------------------------------------------------

describe("weighted median", () => {
  it("returns the value at which half the weight is behind", () => {
    expect(
      weightedMedian([
        { value: 1, weight: 1 },
        { value: 2, weight: 1 },
        { value: 3, weight: 1 },
      ]),
    ).toBe(2);
  });

  it("lets weight move the answer", () => {
    expect(
      weightedMedian([
        { value: 1, weight: 10 },
        { value: 100, weight: 1 },
      ]),
    ).toBe(1);
  });

  it("ignores zero-weight rows and reports nothing when all are zero", () => {
    expect(weightedMedian([{ value: 5, weight: 0 }])).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Observations
// ---------------------------------------------------------------------------

describe("building observations", () => {
  const frozen = frozenRecordFixture();

  function measured(overrides: Record<string, unknown> = {}) {
    return BenchmarkExecutionRecordSchema.parse({
      ...frozen,
      evidenceTier: "local_same_agent",
      outcome: {
        status: "measured",
        actualTotalTokens: 3_000_000,
        actualAiCostUsd: 5,
        actualActiveAgentHours: 5,
        actualDurationHours: 5,
        completedScopeFraction: 1,
        source: "provider_usage_export",
        ...overrides,
      },
    });
  }

  it("produces a correction row for the two drivers a frozen forecast predicts", () => {
    const rows = observationsFromRecord(measured());
    const drivers = rows.map((row) => row.driver);
    expect(drivers).toContain("active_agent_hours");
    expect(drivers).toContain("tokens_per_active_agent_hour");
    expect(rows.every(isCorrectionObservation)).toBe(true);
  });

  it("groups a record by repository and task, not by run, so repetitions stay together", () => {
    const rows = observationsFromRecord(measured());
    expect(rows[0].groupId).toBe(
      `${frozen.preExecution.repository.id}:${frozen.preExecution.task.id}`,
    );
    expect(rows[0].groupId).not.toContain(frozen.runId);
  });

  it("refuses a record that does not say whose execution it was", () => {
    const untiered = BenchmarkExecutionRecordSchema.parse({
      ...frozen,
      outcome: {
        status: "measured",
        actualTotalTokens: 1,
        actualAiCostUsd: 1,
        actualActiveAgentHours: 1,
        actualDurationHours: 1,
        completedScopeFraction: 1,
        source: "agent_telemetry",
      },
    });
    expect(observationsFromRecord(untiered)).toEqual([]);
    const dataset = buildCalibrationDataset({ records: [untiered] });
    expect(dataset.excluded[0].reason).toContain("no evidenceTier");
  });

  it("refuses a record with no measured outcome", () => {
    expect(observationsFromRecord(frozen)).toEqual([]);
  });

  it("gives retry intensity as a level, because a frozen forecast has no retry term to correct", () => {
    const rows = observationsFromRecord(
      measured({ attempts: { totalAttempts: 4, retriedAttempts: 1 } }),
    );
    const retry = rows.find((row) => row.driver === "retry_intensity");
    expect(retry?.actual).toBeCloseTo(0.25, 6);
    expect(retry?.predicted).toBeNull();
    expect(isCorrectionObservation(retry as DriverObservation)).toBe(false);
  });

  it("makes every public observation a level, never a correction", () => {
    const external = ExternalAgentRunRecordSchema.parse({
      schemaVersion: EXTERNAL_RUN_SCHEMA_VERSION,
      recordId: "x-1",
      sourceId: "swe-bench-experiments",
      evidenceTier: "public_different_agent",
      taskId: "django__django-11099",
      repositoryName: "django/django",
      agentFramework: "swe-agent",
      modelId: "some-model",
      rawTrajectoryAvailable: true,
      outcome: {
        totalTokens: 1_200_000,
        activeAgentHours: 0.5,
        attemptCount: 3,
        resolved: true,
        absentFields: ["cost", "commit", "task_description", "token_categories"],
      },
      repetitionGroupId: "swe-bench-experiments:django__django-11099",
      importedAt: "2026-08-04T00:00:00Z",
      verification: "unverified_model_knowledge",
    });
    const rows = observationsFromExternalRun(external);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.predicted === null)).toBe(true);
    expect(rows.every((row) => row.weight === TIER_WEIGHTS.public_different_agent)).toBe(true);
  });

  it("weights a public run at a tenth of a local one, and a synthetic at nothing", () => {
    expect(TIER_WEIGHTS.local_same_agent).toBe(1);
    expect(TIER_WEIGHTS.public_different_agent).toBe(0.1);
    expect(TIER_WEIGHTS.synthetic_invariant).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Holdouts
// ---------------------------------------------------------------------------

describe("holdouts", () => {
  it("keeps every group whole under a repository split", () => {
    const split = splitObservations(correctionRows(6, 1.5), { strategy: "repository" });
    expect(split.unavailableReason).toBeNull();
    expect(splitIsClean(split)).toBe(true);
    expect(split.test.length).toBeGreaterThan(0);
    expect(split.train.length).toBeGreaterThan(0);
  });

  it("keeps every group whole under a task split", () => {
    const split = splitObservations(correctionRows(6, 1.5), { strategy: "task" });
    expect(splitIsClean(split)).toBe(true);
  });

  it("keeps repeated runs of ONE task together under a time split, even across the cutoff", () => {
    // Three tasks. Task A was run twice: once before the cutoff and once after.
    // A naive by-date split would put run 1 in training and run 2 in testing,
    // which is the leak the whole module exists to prevent.
    const rows: DriverObservation[] = [
      observation({ observationId: "a1", taskId: "A", groupId: "repo:A", observedOn: "2026-08-01", actual: 6 }),
      observation({ observationId: "a2", taskId: "A", groupId: "repo:A", observedOn: "2026-08-20", actual: 6.2 }),
      observation({ observationId: "b1", taskId: "B", groupId: "repo:B", observedOn: "2026-08-02", actual: 5 }),
      observation({ observationId: "c1", taskId: "C", groupId: "repo:C", observedOn: "2026-08-19", actual: 7 }),
    ];
    const split = splitObservations(rows, { strategy: "time", cutoffDay: "2026-08-15" });
    expect(split.unavailableReason).toBeNull();
    expect(splitIsClean(split)).toBe(true);
    // Group A started on the 1st, so both of its runs are in training.
    expect(split.trainGroups).toContain("repo:A");
    expect(split.testGroups).not.toContain("repo:A");
    expect(split.train.map((row) => row.observationId)).toContain("a2");
  });

  it("refuses a time split when any observation has no date", () => {
    const rows = [
      ...correctionRows(4, 1.2),
      observation({ observationId: "undated", taskId: "z", groupId: "repo:z", observedOn: null, actual: 3 }),
    ];
    const split = splitObservations(rows, { strategy: "time" });
    expect(split.unavailableReason).toContain("carry no date");
  });

  it("refuses a split from too few partitions rather than producing a flattering one", () => {
    const split = splitObservations(correctionRows(2, 1.2), { strategy: "repository" });
    expect(split.unavailableReason).toContain(String(DEFAULT_MINIMUM_PARTITIONS));
    expect(split.train).toEqual([]);
  });

  it("keeps a task's runs together ACROSS PROVIDERS, not just across repetitions", () => {
    // The same frozen task executed by Claude and by an OpenAI agent is still
    // ONE task. `groupId` is `repository:task` and deliberately carries no
    // provider, so a cross-provider comparison cannot become a leak: fitting on
    // the Claude run and testing on the OpenAI run of the same task would be
    // testing on a task the correction had already seen.
    const rows: DriverObservation[] = [
      observation({ observationId: "a-anthropic", taskId: "A", groupId: "repo:A", observedOn: "2026-08-01", actual: 6 }),
      observation({ observationId: "a-openai", taskId: "A", groupId: "repo:A", observedOn: "2026-08-20", actual: 9 }),
      observation({ observationId: "b-anthropic", taskId: "B", groupId: "repo:B", observedOn: "2026-08-02", actual: 5 }),
      observation({ observationId: "b-openai", taskId: "B", groupId: "repo:B", observedOn: "2026-08-21", actual: 8 }),
      observation({ observationId: "c-anthropic", taskId: "C", groupId: "repo:C", observedOn: "2026-08-18", actual: 7 }),
    ];
    for (const strategy of ["task", "repository"] as const) {
      const split = splitObservations(rows, { strategy });
      expect(splitIsClean(split), strategy).toBe(true);
      const sides = new Map<string, Set<string>>();
      for (const row of split.train) {
        sides.set(row.groupId, (sides.get(row.groupId) ?? new Set()).add("train"));
      }
      for (const row of split.test) {
        sides.set(row.groupId, (sides.get(row.groupId) ?? new Set()).add("test"));
      }
      // No group — and therefore no task — appears on both sides.
      for (const [group, where] of sides) expect(where.size, `${strategy}:${group}`).toBe(1);
    }
  });

  it("detects a leak rather than trusting the splitter", () => {
    const leaking = {
      strategy: "task" as const,
      train: [],
      test: [],
      trainGroups: ["repo:A", "repo:B"],
      testGroups: ["repo:B"],
      unavailableReason: null,
    };
    expect(leakedGroups(leaking)).toEqual(["repo:B"]);
    expect(splitIsClean(leaking)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Fitting
// ---------------------------------------------------------------------------

describe("fitting a driver correction", () => {
  it("refuses below the minimum rather than fitting one run's idiosyncrasy", () => {
    const fit = fitDriverCorrection(correctionRows(MIN_CORRECTION_OBSERVATIONS - 1, 1.5), "active_agent_hours");
    expect(fit.factor).toBeNull();
    expect(fit.unavailableReason).toContain(String(MIN_CORRECTION_OBSERVATIONS));
    expect(fit.statement).toContain("nothing was applied");
  });

  it("recovers the multiplicative offset the observations carry", () => {
    const fit = fitDriverCorrection(correctionRows(7, 1.5), "active_agent_hours");
    expect(fit.factor).toBeCloseTo(1.5, 5);
    expect(fit.observationCount).toBe(7);
    expect(fit.byTier.local_same_agent).toBe(7);
  });

  it("calls a large move large without clamping it", () => {
    const fit = fitDriverCorrection(correctionRows(7, 3), "active_agent_hours");
    expect(fit.factor).toBeCloseTo(3, 5);
    expect(fit.large).toBe(true);
    expect(fit.statement).toContain("LARGE move");
  });

  it("is unmoved by one wild run, because the median is not a mean", () => {
    const rows = correctionRows(7, 1.5);
    rows[0] = { ...rows[0], actual: 4 * 100 };
    const fit = fitDriverCorrection(rows, "active_agent_hours");
    expect(fit.factor).toBeCloseTo(1.5, 5);
  });

  it("excludes level-only rows, so a public run cannot vote on whether our forecast is wrong", () => {
    const rows = [
      ...correctionRows(7, 1.5),
      ...Array.from({ length: 50 }, (_, index) =>
        observation({
          observationId: `pub-${index}`,
          tier: "public_different_agent",
          weight: TIER_WEIGHTS.public_different_agent,
          taskId: `pub-${index}`,
          groupId: `pub:${index}`,
          predicted: null,
          actual: 999,
        }),
      ),
    ];
    const fit = fitDriverCorrection(rows, "active_agent_hours");
    expect(fit.observationCount).toBe(7);
    expect(fit.factor).toBeCloseTo(1.5, 5);
    expect(fit.byTier.public_different_agent).toBeUndefined();
  });

  it("reports a level from public runs, labelled as a weak prior", () => {
    const rows = Array.from({ length: 6 }, (_, index) =>
      observation({
        observationId: `pub-${index}`,
        tier: "public_different_agent",
        weight: TIER_WEIGHTS.public_different_agent,
        taskId: `pub-${index}`,
        groupId: `pub:${index}`,
        predicted: null,
        actual: 100 + index,
      }),
    );
    const level = fitDriverLevel(rows, "active_agent_hours");
    expect(level.median).toBeGreaterThan(99);
    expect(level.publicWeightShare).toBe(1);
    expect(level.statement).toContain("weak prior, not a correction");
  });
});

describe("scoring on an untouched holdout", () => {
  it("fits on training only and scores on data the fit never saw", () => {
    const evaluation = evaluateOnHoldout(correctionRows(10, 1.6), "active_agent_hours", "repository");
    expect(evaluation.unavailableReason).toBeNull();
    expect(evaluation.leaked).toEqual([]);
    expect(evaluation.factor).toBeCloseTo(1.6, 5);
    expect(evaluation.baselineMedianLogError).toBeGreaterThan(0);
    // A uniform offset is exactly what a single multiplicative factor fixes.
    expect(evaluation.calibratedMedianLogError).toBeCloseTo(0, 6);
    expect(evaluation.improvement).toBeGreaterThan(0);
    expect(evaluation.statement).toContain("OFFLINE ONLY");
  });

  it("reports an increase honestly when the correction does not generalise", () => {
    // Training tasks run 1.6x long; the held-out ones run 1.6x SHORT. A factor
    // fitted on the first half makes the second half worse, and the report has
    // to say so rather than reporting the training fit.
    const rows = [
      ...Array.from({ length: 7 }, (_, index) =>
        observation({
          observationId: `train-${index}`,
          repositoryId: `repo-a${index}`,
          taskId: `task-a${index}`,
          groupId: `repo-a${index}:task-a${index}`,
          predicted: 4,
          actual: 6.4,
        }),
      ),
      ...Array.from({ length: 3 }, (_, index) =>
        observation({
          observationId: `test-${index}`,
          repositoryId: `repo-z${index}`,
          taskId: `task-z${index}`,
          groupId: `repo-z${index}:task-z${index}`,
          predicted: 4,
          actual: 2.5,
        }),
      ),
    ];
    const evaluation = evaluateOnHoldout(rows, "active_agent_hours", "repository");
    expect(evaluation.improvement).toBeLessThan(0);
    expect(evaluation.statement).toContain("INCREASED");
  });
});

// ---------------------------------------------------------------------------
// The real corpus
// ---------------------------------------------------------------------------

describe("the experiment against this repository's actual corpus", () => {
  const dataset = buildCalibrationDataset({ records: readBenchmarkRecords() });

  it("the EXPLORATORY scope includes the unauthorized-but-sound measurements, labeled", () => {
    const exploratory = buildCalibrationDataset({
      records: readBenchmarkRecords(),
      scope: "exploratory",
    });
    expect(exploratory.scope).toBe("exploratory");
    // All eighteen measured records contribute (3 rows each) — express's
    // three api-billed repetitions, semver r1 (the third repository), and
    // the three subscription-comparability executions pooled per the
    // ratified verdict — and nothing is excluded for governance in this
    // scope, only for measurement reasons.
    expect(exploratory.observations).toHaveLength(54);
    expect(exploratory.excluded.some((entry) => entry.reason.includes("auth-5"))).toBe(false);
  });

  it("holds exactly the CONFIRMATORY observations: sixteen eligible executions of eighteen measured", () => {
    // Zero until 2026-08-09; then r4-r8 of the test-expansion task, then
    // experiment 2's r1-r3 of the feature task, then experiment 3's r1-r3 of
    // the 4h ignorerules task, then Experiment 4's complete express dataset
    // (r1-valid, r2-valid-b, r3-valid — the second-repository
    // measurements), then semver r1 (2026-08-17, the third repository,
    // authorized under auth-7), then the three subscription-comparability
    // executions (2026-08-17/18, pooled with billingMode as metadata per
    // the ratified POOL verdict and its three riders). Eighteen records are
    // sound measurements; the default scope is CONFIRMATORY, which excludes
    // the two whose execution was not authorization-compliant (governance
    // defect auth-5) — a pre-registered conclusion may not be determined by
    // an unauthorized run. Sixteen records × 3 driver rows each; the
    // subscription reps share the express test-expansion group, so the five
    // tasks remain five distinct groups.
    expect(dataset.scope).toBe("confirmatory");
    expect(dataset.observations).toHaveLength(48);
    expect(new Set(dataset.observations.map((row) => row.groupId)).size).toBe(5);
    const governance = dataset.excluded.filter((entry) => entry.reason.includes("auth-5"));
    expect(governance.map((entry) => entry.id).sort()).toEqual([
      "cba-ai-layer1--cba-ignorerules-match-feature--r2",
      "cba-ai-layer1--cba-ignorerules-match-feature--r3",
    ]);
    expect(dataset.observations.every((row) => row.tier === "local_same_agent")).toBe(true);
    expect(dataset.excluded.length).toBeGreaterThan(0);
    expect(dataset.excluded.every((entry) => entry.reason.length > 0)).toBe(true);
  });

  it("fits offline medians; the TASK, TIME and — with a third repository — REPOSITORY holdouts run and score", () => {
    // Five task groups in three repositories: semver r1 (2026-08-17) is the
    // third repository, so the repository holdout meets its minimum (a fit
    // set of two, a score set of one) and scores for the first time — the
    // exact repo-blindness measurement E3 was designed to unlock. The task
    // and time holdouts keep scoring as before. Everything remains OFFLINE —
    // a scored holdout is evidence about generalization across THESE tasks,
    // days and repositories, not permission to touch the product.
    const experiment = runCalibrationExperiment(dataset.observations);
    const fitted = experiment.corrections.filter((row) => row.factor !== null);
    expect(fitted.map((row) => row.driver).sort()).toEqual([
      "active_agent_hours",
      "tokens_per_active_agent_hour",
    ]);
    const scored = experiment.holdouts.filter((holdout) => holdout.unavailableReason === null);
    expect(scored.map((holdout) => `${holdout.driver}/${holdout.strategy}`).sort()).toEqual([
      "active_agent_hours/repository",
      "active_agent_hours/task",
      "active_agent_hours/time",
      "tokens_per_active_agent_hour/repository",
      "tokens_per_active_agent_hour/task",
      "tokens_per_active_agent_hour/time",
    ]);
    for (const holdout of scored) {
      // No group leaked between fit and score sets. Leakage is pinned for
      // every scored holdout; the improvement DIRECTION is pinned only for
      // the task holdouts below.
      expect(holdout.leaked).toEqual([]);
    }
    for (const holdout of scored.filter((h) => h.strategy === "task")) {
      // The fitted correction generalized to the untouched task group: the
      // holdout's median log error fell. Pinning the direction, not the
      // magnitudes, which move with every new record. The time holdouts are
      // NOT direction-pinned: their score day is whatever the newest records
      // measured, and express r1-valid ran 163x under the agent-hours
      // forecast — a correction fitted on cba-ai-layer1 days worsens it,
      // which is exactly the cross-repository signal Experiment 4 exists to
      // surface, not a defect to pin away.
      expect(holdout.calibratedMedianLogError!).toBeLessThan(holdout.baselineMedianLogError!);
    }
    // The repository holdout scores exactly for the two FITTABLE drivers;
    // the two unfittable ones (no correction observations) still refuse, and
    // say why, rather than reporting an empty success.
    const repoHoldouts = experiment.holdouts.filter((h) => h.strategy === "repository");
    expect(
      repoHoldouts
        .filter((h) => ["active_agent_hours", "tokens_per_active_agent_hour"].includes(h.driver))
        .every((h) => h.unavailableReason === null),
    ).toBe(true);
    expect(
      repoHoldouts
        .filter((h) => !["active_agent_hours", "tokens_per_active_agent_hour"].includes(h.driver))
        .every((h) => h.unavailableReason !== null),
    ).toBe(true);
    expect(experiment.appliedToProduct).toBe(false);
  });

  it("covers all four drivers even when none can be fitted", () => {
    const experiment = runCalibrationExperiment(dataset.observations);
    expect(experiment.corrections.map((row) => row.driver)).toEqual([...CALIBRATION_DRIVERS]);
    expect(experiment.levels.map((row) => row.driver)).toEqual([...CALIBRATION_DRIVERS]);
  });

  it("states on its own face that nothing was applied to the product", () => {
    const experiment = runCalibrationExperiment(dataset.observations);
    expect(experiment.appliedToProduct).toBe(false);
    expect(experiment.allSplitsClean).toBe(true);
  });
});
