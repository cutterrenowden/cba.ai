/**
 * WHAT THREE REAL SCANNED REPOSITORIES LET THE HARNESS CHECK.
 *
 * Four families:
 *
 * 1. THE MEASUREMENTS ARE MEASUREMENTS. Pinned, scanned, counts-only, and
 *    kept apart from the unscanned slot catalog so neither can be mistaken
 *    for the other.
 * 2. CLASSIFICATION. What the engine's shipped thresholds actually say about
 *    a real 1,740-line application and a real 112,738-line monorepo —
 *    recomputed here, never trusted from the case file.
 * 3. SENSITIVITY AND INVARIANTS. One backlog, several real repositories:
 *    tokens must move with the codebase, agent-hours and loops must not.
 * 4. A REPOSITORY CASE IS NOT ACCURACY EVIDENCE. Pushed through the whole
 *    pipeline, refused by `isBenchmarkEvidence`, counted nowhere.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isBenchmarkEvidence } from "@cba/contracts";
import { effectiveLinesOfCode, repositoryScaleClass, type RepositorySignals } from "@cba/core";

import {
  BENCHMARK_RESULTS_DIR,
  BENCHMARK_MEASURED_CHANGE_SURFACES,
  BENCHMARK_MEASURED_REPOSITORIES,
  BENCHMARK_REPOSITORIES,
  BENCHMARK_TASKS,
  FIXTURE_AGENT_CONFIG,
  FIXTURE_PRICING,
  FIXTURE_STRATEGY,
  FIXTURE_TIMESTAMPS,
  REPOSITORY_CLASSIFICATION_CASES,
  REPOSITORY_INVARIANTS,
  REPOSITORY_SENSITIVITY_CASES,
  REPOSITORY_SIGNALS_ONLY_REASON,
  buildBenchmarkIndex,
  buildRunManifest,
  canonicalJson,
  measuredRepositoriesBySize,
  measuredRepositorySlot,
  measuredSignalsFor,
  readBenchmarkRecords,
  repositoryProbeForecast,
  repositoryProbeManifest,
  repositorySignalsFor,
  repositorySignalsOnlyRunner,
  repositorySlot,
  runBenchmark,
} from "./index";

const ENGINE = { engineVersion: "test", pricing: FIXTURE_PRICING };
const PROBE = { agentConfig: FIXTURE_AGENT_CONFIG, strategy: FIXTURE_STRATEGY };

/** The measured signals in the shape the engine's classifier reads. */
function asEngineSignals(repositoryId: string): RepositorySignals {
  const slot = measuredRepositorySlot(repositoryId);
  return {
    provenance: "connected_repository",
    capturedAt: slot.signals.capturedAt,
    sourceFileCount: slot.signals.sourceFileCount,
    totalLinesOfCode: slot.signals.totalLinesOfCode,
    linesOfCodeByLanguage: slot.signals.linesOfCodeByLanguage,
    packageCount: slot.signals.packageCount,
    deployableServiceCount: slot.signals.deployableServiceCount,
    monorepo: slot.signals.monorepo,
    dependencyCount: slot.signals.dependencyCount,
    dependencyDepth: slot.signals.dependencyDepth,
    testFileCount: slot.signals.testFileCount,
    buildSystems: slot.signals.buildSystems,
  };
}

// ---------------------------------------------------------------------------
// 1. The measurements are measurements
// ---------------------------------------------------------------------------

describe("the scanned repository catalog", () => {
  it("is pinned and scanned on every entry, which the slot catalog is not", () => {
    expect(BENCHMARK_MEASURED_REPOSITORIES.length).toBeGreaterThanOrEqual(2);
    for (const slot of BENCHMARK_MEASURED_REPOSITORIES) {
      expect(slot.ref.sizeClassProvenance, slot.ref.id).toBe("scanned");
      expect(slot.ref.commitSha, slot.ref.id).toMatch(/^[0-9a-f]{40}$/);
      expect(slot.signals.provenance, slot.ref.id).toBe("scanned");
      expect(slot.measurement.method, slot.ref.id).toBe("git_archive_extract");
      // The bar, on every entry, as a field rather than as a convention.
      expect(slot.evidenceUse, slot.ref.id).toBe("repository_signals_only");
    }
    // And the unscanned catalog is still unscanned. Adding measured
    // repositories must not have quietly promoted the nine open-source slots.
    for (const slot of BENCHMARK_REPOSITORIES) {
      expect(slot.ref.sizeClassProvenance, slot.ref.id).toBe("intended");
      expect(slot.ref.commitSha, slot.ref.id).toBeNull();
    }
  });

  it("carries real counts, which is exactly what the slot catalog must not", () => {
    // The mirror image of the assertion next door: the slot catalog is checked
    // for the ABSENCE of these keys, and this one for their presence. Both
    // failing modes are silent without a test.
    for (const slot of BENCHMARK_MEASURED_REPOSITORIES) {
      expect(slot.signals.totalLinesOfCode, slot.ref.id).toBeGreaterThan(0);
      expect(slot.signals.sourceFileCount, slot.ref.id).toBeGreaterThan(0);
      expect(typeof slot.signals.dependencyCount, slot.ref.id).toBe("number");
    }
  });

  it("carries no path, no identifier and no line of source", () => {
    // The extractor's policy guarantee, checked at the point the numbers are
    // committed rather than only at the point they are produced.
    const serialised = JSON.stringify(BENCHMARK_MEASURED_REPOSITORIES);
    for (const forbidden of ["C:\\\\", "/Users/", "/home/", "rootPath", "filePath"]) {
      expect(serialised, forbidden).not.toContain(forbidden);
    }
  });

  it("resolves scanned repositories through the same lookup as the slots", () => {
    for (const slot of BENCHMARK_MEASURED_REPOSITORIES) {
      expect(repositorySlot(slot.ref.id).ref.name).toBe(slot.ref.name);
    }
    expect(() => measuredRepositorySlot("nope")).toThrow(/unknown measured benchmark repository/);
  });

  it("gives an unscanned repository `unavailable`, and never a borrowed number", () => {
    expect(repositorySignalsFor("flask")).toEqual({ provenance: "unavailable" });
    expect(measuredSignalsFor("flask")).toBeUndefined();
  });

  it("folds a task's MEASURED change surface into that task's signals only", () => {
    const surface = BENCHMARK_MEASURED_CHANGE_SURFACES[0];
    const withTask = repositorySignalsFor(surface.repositoryId, surface.taskId);
    expect(withTask.changeSurfaceFileCount).toBe(surface.fileCount);
    // Another task in the same repository must not inherit it: the count is a
    // property of one task's globs, not of the repository.
    expect(repositorySignalsFor(surface.repositoryId, "some-other-task").changeSurfaceFileCount)
      .toBeUndefined();
    // ...and the note that says nobody asked for a change surface is replaced
    // rather than left contradicting the number beside it.
    expect(withTask.notes?.join(" ")).not.toContain("was not requested and was not counted");
    expect(withTask.notes?.join(" ")).toContain("wider extension policy");
    expect(
      repositorySignalsFor(surface.repositoryId).notes?.join(" "),
    ).toContain("was not requested and was not counted");
    // Measuring the count does not promote the globs from a guess.
    const task = BENCHMARK_TASKS.find((t) => t.spec.id === surface.taskId)!;
    expect(task.spec.expectedChangeSurface?.basis).toBe("task_author");
    expect(surface.commitSha).toBe(measuredRepositorySlot(surface.repositoryId).ref.commitSha);
  });
});

// ---------------------------------------------------------------------------
// 2. Classification
// ---------------------------------------------------------------------------

describe("what the engine calls a real codebase", () => {
  it("classifies each scanned repository the way the case file says", () => {
    for (const testCase of REPOSITORY_CLASSIFICATION_CASES) {
      const signals = asEngineSignals(testCase.repositoryId);
      // The lines in the case file must be the lines in the catalog: a case
      // that drifted from its own measurement would assert about nothing.
      expect(signals.totalLinesOfCode, testCase.repositoryId).toBe(testCase.measuredLinesOfCode);
      expect(effectiveLinesOfCode(signals), testCase.repositoryId).toBe(
        testCase.measuredLinesOfCode,
      );
      expect(repositoryScaleClass(signals), testCase.significance).toBe(
        testCase.expectedScaleClass,
      );
      expect(
        measuredRepositorySlot(testCase.repositoryId).ref.sizeClass,
        testCase.repositoryId,
      ).toBe(testCase.expectedCorpusClass);
    }
  });

  it("has measured NOTHING in the engine's top two scale bands", () => {
    // Deliberately asserted rather than left as an absence. The `large`
    // (>250k lines) and `very_large` (>1.5M lines) bands drive the largest
    // per-loop context values the estimator produces, and no repository
    // anywhere in this corpus has been measured into either of them. The day
    // somebody scans one, this fails and a human decides what may now be
    // claimed about big codebases.
    const classes = REPOSITORY_CLASSIFICATION_CASES.map((c) =>
      repositoryScaleClass(asEngineSignals(c.repositoryId)),
    );
    expect(classes).not.toContain("large");
    expect(classes).not.toContain("very_large");
  });
});

// ---------------------------------------------------------------------------
// 3. Sensitivity and invariants
// ---------------------------------------------------------------------------

describe("one backlog, several real repositories", () => {
  it("forecasts more tokens against the larger repository, on every pair", () => {
    for (const pair of REPOSITORY_SENSITIVITY_CASES) {
      const smaller = repositoryProbeForecast(pair.smallerRepositoryId, PROBE, ENGINE).forecast;
      const larger = repositoryProbeForecast(pair.largerRepositoryId, PROBE, ENGINE).forecast;
      expect(larger.totalTokens.expected, pair.claim).toBeGreaterThan(
        smaller.totalTokens.expected,
      );
    }
  });

  it("keeps total tokens non-decreasing across every scanned repository by size", () => {
    const bySize = measuredRepositoriesBySize();
    expect(bySize.length).toBeGreaterThanOrEqual(3);
    const totals = bySize.map(
      (id) => repositoryProbeForecast(id, PROBE, ENGINE).forecast.totalTokens.expected,
    );
    for (let i = 1; i < totals.length; i += 1) {
      expect(totals[i], `${bySize[i]} vs ${bySize[i - 1]}`).toBeGreaterThanOrEqual(totals[i - 1]);
    }
    // Non-decreasing is the invariant; a corpus where nothing moved would
    // satisfy it and prove nothing, so the spread is asserted separately.
    expect(totals[totals.length - 1]).toBeGreaterThan(totals[0]);
  });

  it("holds agent-hours and loops FIXED while the repository changes", () => {
    const [invariantAgentHours, , invariantLoops] = REPOSITORY_INVARIANTS;
    const forecasts = measuredRepositoriesBySize().map(
      (id) => repositoryProbeForecast(id, PROBE, ENGINE).forecast,
    );
    const agentHours = new Set(forecasts.map((f) => canonicalJson(f.agentHours)));
    const loops = new Set(forecasts.map((f) => canonicalJson(f.loops)));
    expect(agentHours.size, invariantAgentHours.claim).toBe(1);
    expect(loops.size, invariantLoops.claim).toBe(1);
    // ...while the thing that is supposed to move, moved.
    expect(new Set(forecasts.map((f) => f.totalTokens.expected)).size).toBe(forecasts.length);
  });

  it("holds every input but the repository identical across a probe pair", () => {
    // The claim the sensitivity cases rest on. If the two manifests differed
    // anywhere else, the difference in their forecasts would be attributable
    // to that instead, and the case would be measuring the harness.
    const a = repositoryProbeManifest("careflow-mvp", PROBE);
    const b = repositoryProbeManifest("cba-ai-layer1", PROBE);
    expect(canonicalJson(a.task)).toBe(canonicalJson(b.task));
    expect(a.agentConfig.configDigest).toBe(b.agentConfig.configDigest);
    expect(canonicalJson(a.executionStrategy)).toBe(canonicalJson(b.executionStrategy));
    expect(canonicalJson(a.repositorySignals)).not.toBe(canonicalJson(b.repositorySignals));
  });

  it("refuses a sensitivity probe against a repository nobody scanned", () => {
    // Two `unavailable` readings would compare equal and report, truthfully
    // and uselessly, that the repository makes no difference.
    expect(() => repositoryProbeManifest("flask", PROBE)).toThrow(
      /unknown measured benchmark repository/,
    );
  });

  it("is deterministic: the same probe gives a bit-identical forecast", () => {
    const first = repositoryProbeForecast("cba-ai-layer1", PROBE, ENGINE).forecast;
    const second = repositoryProbeForecast("cba-ai-layer1", PROBE, ENGINE).forecast;
    expect(canonicalJson(second)).toBe(canonicalJson(first));
  });
});

// ---------------------------------------------------------------------------
// 4. A repository case is not accuracy evidence
// ---------------------------------------------------------------------------

describe("a scanned repository is a measured INPUT, never a measured outcome", () => {
  it("produces records that isBenchmarkEvidence refuses, for every repository", async () => {
    const records = [];
    for (const slot of BENCHMARK_MEASURED_REPOSITORIES) {
      const manifest = repositoryProbeManifest(slot.ref.id, PROBE);
      const { forecast } = repositoryProbeForecast(slot.ref.id, PROBE, ENGINE);
      const record = await runBenchmark(repositorySignalsOnlyRunner, {
        manifest,
        forecast,
        capturedAt: FIXTURE_TIMESTAMPS.capturedAt,
        recordedAt: FIXTURE_TIMESTAMPS.recordedAt,
      });
      // The signals really are scanned — this is not a fixture record...
      expect(record.evidenceClass).toBe("measured");
      expect(record.preExecution.repositorySignals.provenance).toBe("scanned");
      expect(record.syntheticNote).toBeUndefined();
      // ...and it is still refused, because there is no outcome.
      expect(record.outcome.status).toBe("unavailable");
      expect(isBenchmarkEvidence(record)).toBe(false);
      records.push(record);
    }

    const index = buildBenchmarkIndex(records);
    expect(index.recordCount).toBe(BENCHMARK_MEASURED_REPOSITORIES.length);
    expect(index.measuredEvidenceCount).toBe(0);
    expect(index.unavailableOutcomeCount).toBe(records.length);
    // A real medium-sized repository must not make the medium slot look
    // covered. Coverage counts evidence, and this is not evidence.
    for (const value of Object.values(index.coverage.repositoryClasses)) {
      expect(value).toBe(0);
    }
  });

  it("says why, in the record's own payload", async () => {
    const record = await runBenchmark(repositorySignalsOnlyRunner, {
      manifest: repositoryProbeManifest("cba-ai-layer1", PROBE),
      forecast: repositoryProbeForecast("cba-ai-layer1", PROBE, ENGINE).forecast,
      capturedAt: FIXTURE_TIMESTAMPS.capturedAt,
      recordedAt: FIXTURE_TIMESTAMPS.recordedAt,
    });
    if (record.outcome.status !== "unavailable") throw new Error("unreachable");
    expect(record.outcome.reason).toBe(REPOSITORY_SIGNALS_ONLY_REASON);
    expect(record.outcome.reason).toContain("not evidence about forecast accuracy");
    expect(record.outcome.blockedOn.join(" ")).toContain("no agent was run");
  });

  it("has no parameter through which an outcome could reach it", () => {
    // The mechanism, asserted rather than described: the runner's execute
    // takes a context and nothing else, and its evidence class is fixed on the
    // object. Turning a repository case into evidence means writing a
    // different runner and executing an agent.
    expect(repositorySignalsOnlyRunner.execute.length).toBe(1);
    expect(repositorySignalsOnlyRunner.capabilities.automaticSources).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The first executable task
// ---------------------------------------------------------------------------

describe("the one benchmark task that can be run today", () => {
  const TASK_ID = "cba-globtoregexp-test-expansion";

  it("runs against a repository that has actually been scanned and pinned", () => {
    const task = BENCHMARK_TASKS.find((t) => t.spec.id === TASK_ID)!;
    expect(task).toBeDefined();
    const slot = measuredRepositorySlot(task.repositoryId);
    expect(slot.ref.commitSha).toMatch(/^[0-9a-f]{40}$/);
    expect(slot.supportsTaskTypes).toContain(task.spec.type);
  });

  it("states acceptance criteria a command can answer, not a reviewer", () => {
    const task = BENCHMARK_TASKS.find((t) => t.spec.id === TASK_ID)!;
    expect(task.spec.acceptanceCriteria.length).toBeGreaterThanOrEqual(4);
    const criteria = task.spec.acceptanceCriteria.join("\n");
    expect(criteria).toContain("pnpm --filter @cba/integrations test");
    expect(criteria).toContain("git diff --name-only");
    // The pinned sha appears in the criteria, so "what changed" is answerable
    // against a fixed baseline rather than against whatever HEAD is.
    expect(criteria).toContain(measuredRepositorySlot(task.repositoryId).ref.commitSha!);
  });

  it("has a frozen forecast committed on disk, and it is not evidence", () => {
    // The artifact `pnpm --filter @cba/evals run benchmark:freeze` wrote. This
    // is the whole point of the exercise: the inputs and the forecast are on
    // disk BEFORE any agent runs, so a later outcome cannot be forecast into.
    const stored = readBenchmarkRecords();
    const frozen = stored.find((r) => r.preExecution.task.id === TASK_ID);
    expect(frozen, "no frozen record for the first executable task").toBeDefined();
    if (!frozen) return;

    expect(frozen.preExecution.forecast.generatedBeforeExecution).toBe(true);
    expect(frozen.preExecution.forecast.inputsDigest.length).toBeGreaterThanOrEqual(8);
    expect(frozen.preExecution.manifestDigest.length).toBeGreaterThanOrEqual(8);
    expect(frozen.preExecution.repository.commitSha).toBe(
      measuredRepositorySlot("cba-ai-layer1").ref.commitSha,
    );
    expect(frozen.preExecution.repositorySignals.provenance).toBe("scanned");
    // No outcome was fabricated to fill the record.
    //
    // DELIBERATE TRIPWIRE: the day a real run attaches a measured outcome to
    // this record, this assertion fails. That failure is the signal for a
    // human to decide what the corpus may claim now that it holds evidence —
    // the same mechanism, and the same intent, as harness.test.ts's
    // "holds no measured record today".
    expect(frozen.outcome.status).toBe("unavailable");
    expect(isBenchmarkEvidence(frozen)).toBe(false);
    if (frozen.outcome.status !== "unavailable") return;
    // The blocked-on list names which measurements a person has to supply.
    const blocked = frozen.outcome.blockedOn.join("\n");
    expect(blocked).toContain("actualActiveAgentHours");
    expect(blocked).toContain("MANUAL");
    expect(blocked).toContain("AUTOMATIC");
    // The pricing basis travels with the record, because a forecast at list
    // rates is not comparable to an invoice at contracted ones.
    expect((frozen.notes ?? []).join("\n")).toContain("pricing-models.json");
  });

  it("keeps the committed index in step with the committed records", () => {
    // A stale index is how a corpus starts claiming something its files do not
    // support. Recomputing it here means the two cannot drift silently.
    const onDisk = JSON.parse(
      readFileSync(join(BENCHMARK_RESULTS_DIR, "index.json"), "utf8"),
    ) as Record<string, unknown>;
    const recomputed = buildBenchmarkIndex(readBenchmarkRecords());
    expect(canonicalJson(onDisk)).toBe(canonicalJson(recomputed));
    // Five gate-valid measured executions landed on 2026-08-09 (r4-r8), then
    // experiment 2's three (feature task r1-r3), then experiment 3's three
    // (the 4h ignorerules task), then Experiment 4's three express
    // repetitions (r1-valid, r2-valid-b, r3-valid), then semver r1
    // (2026-08-17, the third repository); the pin moved with the corpus,
    // deliberately and visibly.
    expect(recomputed.measuredEvidenceCount).toBe(15);
  });

  it("forecasts on REAL repository signals, not on the engine's flat benchmark", () => {
    const manifest = buildRunManifest({
      task: TASK_ID,
      commitSha: measuredRepositorySlot("cba-ai-layer1").ref.commitSha!,
      agentConfig: FIXTURE_AGENT_CONFIG,
      strategy: FIXTURE_STRATEGY,
      repetitionIndex: 1,
      createdAt: FIXTURE_TIMESTAMPS.createdAt,
    });
    expect(manifest.repositorySignals.provenance).toBe("scanned");
    expect(manifest.repositorySignals.totalLinesOfCode).toBe(112_738);
    // The task's own measured change surface travelled with it.
    expect(manifest.repositorySignals.changeSurfaceFileCount).toBe(2);
  });
});
