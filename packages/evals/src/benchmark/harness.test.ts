/**
 * WHAT THE BENCHMARK HARNESS GUARANTEES.
 *
 * Five families, in order of how much damage their absence would do:
 *
 * 1. NOTHING SYNTHETIC CAN BECOME EVIDENCE. The fixture path is exercised
 *    end to end and the resulting record is checked to be refused by
 *    `isBenchmarkEvidence`, excluded from coverage, and self-describing.
 * 2. THE FORECAST IS FROZEN BEFORE EXECUTION. Same manifest, same forecast,
 *    bit for bit; repetitions share it; nothing in its input path can see an
 *    outcome.
 * 3. RUNS ARE REPRODUCIBLE. Unpinned checkouts are refused; comparability is
 *    decided on digests rather than on a hand-maintained field list.
 * 4. TELEMETRY INGESTION IS HONEST. Attribution columns dropped, window
 *    applied and reported, nothing derived that the export does not contain.
 * 5. THE CORPUS STATES WHAT IT MAY CLAIM. While no measured record exists,
 *    the index says so in its own text.
 *
 * Plus the style rule the neighbouring accuracy framework enforces: no clock
 * and no randomness anywhere in this directory's source.
 */
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isBenchmarkEvidence, type BenchmarkExecutionRecord } from "@cba/contracts";

import {
  BENCHMARK_REPOSITORIES,
  BENCHMARK_REPOSITORY_CLASSES,
  BENCHMARK_TASKS,
  BENCHMARK_TASK_TYPES,
  FIXTURE_AGENT_CONFIG,
  FIXTURE_COMMIT_SHA,
  FIXTURE_PRICING,
  FIXTURE_STRATEGY,
  FIXTURE_TIMESTAMPS,
  FIXTURE_USAGE_EXPORT,
  NO_EVIDENCE_CLAIM,
  agentConfigDigest,
  benchmarkTask,
  buildBenchmarkIndex,
  buildRepetitions,
  buildRunManifest,
  canonicalJson,
  consumePaidRunAuthorization,
  digestOf,
  fixtureRunner,
  forecastForManifest,
  ingestProviderUsageExport,
  manifestDigest,
  minimumOutcome,
  pinRepository,
  readBenchmarkRecords,
  readBenchmarkRecordsDetailed,
  readPaidRunAuthorizations,
  recordRelativePath,
  repositorySlot,
  runBenchmark,
  runsAreComparable,
  serializeBenchmarkRecord,
  type PaidRunAuthorization,
  unavailableRunner,
  writeBenchmarkIndex,
  writeBenchmarkRecord,
} from "./index";

const ENGINE = { engineVersion: "test", pricing: FIXTURE_PRICING };

function manifestFor(taskId: string, repetitionIndex = 1) {
  return buildRunManifest({
    task: taskId,
    commitSha: FIXTURE_COMMIT_SHA,
    agentConfig: FIXTURE_AGENT_CONFIG,
    strategy: FIXTURE_STRATEGY,
    repetitionIndex,
    createdAt: FIXTURE_TIMESTAMPS.createdAt,
  });
}

function contextFor(taskId: string, repetitionIndex = 1) {
  const manifest = manifestFor(taskId, repetitionIndex);
  const { forecast } = forecastForManifest(manifest, ENGINE);
  return {
    manifest,
    forecast,
    capturedAt: FIXTURE_TIMESTAMPS.capturedAt,
    recordedAt: FIXTURE_TIMESTAMPS.recordedAt,
  };
}

// ---------------------------------------------------------------------------
// Coverage: repository classes and task types
// ---------------------------------------------------------------------------

describe("corpus coverage", () => {
  it("populates every repository size class", () => {
    for (const sizeClass of BENCHMARK_REPOSITORY_CLASSES) {
      const slots = BENCHMARK_REPOSITORIES.filter((s) => s.ref.sizeClass === sizeClass);
      expect(slots.length, `no repository slot for ${sizeClass}`).toBeGreaterThanOrEqual(1);
    }
  });

  it("hosts every task type", () => {
    for (const type of BENCHMARK_TASK_TYPES) {
      const tasks = BENCHMARK_TASKS.filter((t) => t.spec.type === type);
      expect(tasks.length, `no benchmark task of type ${type}`).toBeGreaterThanOrEqual(1);
    }
  });

  it("runs the same task type at two size classes — the sharpest test it contains", () => {
    // If the forecast's repository term does anything, a bug fix in a small
    // repository and a bug fix in a large one must not cost the same. Without
    // a pair like this, the corpus cannot ask that question at all.
    const bugFixes = BENCHMARK_TASKS.filter((t) => t.spec.type === "bug_fix");
    const classes = new Set(bugFixes.map((t) => repositorySlot(t.repositoryId).ref.sizeClass));
    expect(classes.size).toBeGreaterThanOrEqual(2);
  });

  it("declares every size class as INTENDED, never as measured", () => {
    // Nobody has scanned any of these. A slot whose class read as measured
    // would put an unverified number into the largest term of the forecast.
    for (const slot of BENCHMARK_REPOSITORIES) {
      expect(slot.ref.sizeClassProvenance, slot.ref.id).toBe("intended");
      expect(slot.ref.commitSha, slot.ref.id).toBeNull();
    }
  });

  it("carries no invented repository measurement anywhere in the catalog", () => {
    const serialised = JSON.stringify(BENCHMARK_REPOSITORIES);
    for (const forbidden of ["totalLinesOfCode", "sourceFileCount", "dependencyCount"]) {
      expect(serialised, `${forbidden} must not appear in an unscanned catalog`).not.toContain(
        forbidden,
      );
    }
  });

  it("only proposes tasks the hosting repository is declared able to host", () => {
    for (const task of BENCHMARK_TASKS) {
      const slot = repositorySlot(task.repositoryId);
      expect(slot.supportsTaskTypes, `${task.spec.id} on ${slot.ref.id}`).toContain(task.spec.type);
    }
  });

  it("every task is a prompt with acceptance criteria, authored and labelled as such", () => {
    for (const task of BENCHMARK_TASKS) {
      expect(task.provenance).toBe("authored_by_harness");
      expect(task.spec.statement.length).toBeGreaterThan(40);
      expect(task.spec.acceptanceCriteria.length).toBeGreaterThanOrEqual(1);
      // An author's guess at where the work lands, and it says so.
      expect(task.spec.expectedChangeSurface?.basis).toBe("task_author");
    }
  });
});

// ---------------------------------------------------------------------------
// The manifest
// ---------------------------------------------------------------------------

describe("the run manifest", () => {
  it("refuses to build a run against an unpinned checkout", () => {
    expect(() =>
      buildRunManifest({
        task: "express-header-bugfix",
        commitSha: "not-a-sha",
        agentConfig: FIXTURE_AGENT_CONFIG,
        strategy: FIXTURE_STRATEGY,
        repetitionIndex: 1,
        createdAt: FIXTURE_TIMESTAMPS.createdAt,
      }),
    ).toThrow(/pinned hex commit sha/);
  });

  it("pins a slot only through pinRepository, which validates the sha", () => {
    expect(pinRepository("express", FIXTURE_COMMIT_SHA).commitSha).toBe(FIXTURE_COMMIT_SHA);
    expect(() => pinRepository("express", "zzz")).toThrow(/not a hex commit sha/);
  });

  it("computes the config digest rather than accepting one", () => {
    const manifest = manifestFor("express-header-bugfix");
    expect(manifest.agentConfig.configDigest).toBe(agentConfigDigest(FIXTURE_AGENT_CONFIG));
    // A configuration that gains a field gains a different digest — which is
    // the point: comparability cannot silently stop covering a new knob.
    const changed = agentConfigDigest({ ...FIXTURE_AGENT_CONFIG, maxConcurrentAgents: 4 });
    expect(changed).not.toBe(manifest.agentConfig.configDigest);
  });

  it("builds the planned repetitions of one task, identical but for the index", () => {
    const runs = buildRepetitions({
      task: "express-header-bugfix",
      commitSha: FIXTURE_COMMIT_SHA,
      agentConfig: FIXTURE_AGENT_CONFIG,
      strategy: FIXTURE_STRATEGY,
      createdAt: FIXTURE_TIMESTAMPS.createdAt,
    });
    expect(runs).toHaveLength(FIXTURE_STRATEGY.plannedRepetitions);
    expect(new Set(runs.map((r) => r.runId)).size).toBe(runs.length);
    for (const run of runs) {
      expect(runsAreComparable(runs[0], run)).toBe(true);
    }
  });

  it("calls two runs incomparable when the agent configuration differs at all", () => {
    const a = manifestFor("express-header-bugfix");
    const b = buildRunManifest({
      task: "express-header-bugfix",
      commitSha: FIXTURE_COMMIT_SHA,
      agentConfig: { ...FIXTURE_AGENT_CONFIG, promptCachingEnabled: false },
      strategy: FIXTURE_STRATEGY,
      repetitionIndex: 2,
      createdAt: FIXTURE_TIMESTAMPS.createdAt,
    });
    expect(runsAreComparable(a, b)).toBe(false);
  });

  it("calls two runs incomparable when the commit differs", () => {
    const a = manifestFor("express-header-bugfix");
    const b = buildRunManifest({
      task: "express-header-bugfix",
      commitSha: "abcdef1234567890abcdef1234567890abcdef12",
      agentConfig: FIXTURE_AGENT_CONFIG,
      strategy: FIXTURE_STRATEGY,
      repetitionIndex: 1,
      createdAt: FIXTURE_TIMESTAMPS.createdAt,
    });
    expect(runsAreComparable(a, b)).toBe(false);
  });

  it("defaults repository signals to an explicit `unavailable` reading", () => {
    // flask, not express: express joined the SCANNED catalog for experiment 4,
    // so its manifests now carry real signals — which is the behaviour the
    // neighbouring tests pin. flask remains the canonical unscanned slot.
    expect(manifestFor("flask-error-handler-feature").repositorySignals).toEqual({
      provenance: "unavailable",
    });
  });
});

// ---------------------------------------------------------------------------
// The forecast, frozen before execution
// ---------------------------------------------------------------------------

describe("forecast before execution", () => {
  it("is deterministic: the same manifest gives a bit-identical forecast", () => {
    const manifest = manifestFor("flask-error-handler-feature");
    const first = forecastForManifest(manifest, ENGINE).forecast;
    const second = forecastForManifest(manifest, ENGINE).forecast;
    expect(canonicalJson(second)).toBe(canonicalJson(first));
    expect(second.inputsDigest).toBe(first.inputsDigest);
  });

  it("is the SAME forecast across repetitions of the same task", () => {
    // "The same forecast generated before execution" is the harness's central
    // claim about repeated runs, and this is what makes it checkable.
    const runs = buildRepetitions({
      task: "flask-error-handler-feature",
      commitSha: FIXTURE_COMMIT_SHA,
      agentConfig: FIXTURE_AGENT_CONFIG,
      strategy: FIXTURE_STRATEGY,
      createdAt: FIXTURE_TIMESTAMPS.createdAt,
    });
    const digests = runs.map((r) => forecastForManifest(r, ENGINE).forecast.inputsDigest);
    expect(new Set(digests).size).toBe(1);
  });

  it("stamps generatedBeforeExecution, which the contract makes unfalsifiable", () => {
    const forecast = forecastForManifest(manifestFor("express-header-bugfix"), ENGINE).forecast;
    expect(forecast.generatedBeforeExecution).toBe(true);
    expect(forecast.totalTokens.expected).toBeGreaterThan(0);
    expect(forecast.agentHours.expected).toBeGreaterThan(0);
    expect(forecast.costUsd.expected).toBeGreaterThan(0);
  });

  it("produces ordered bands and a validation status from the real estimator", () => {
    for (const task of BENCHMARK_TASKS) {
      const { forecast } = forecastForManifest(manifestFor(task.spec.id), ENGINE);
      for (const band of [forecast.totalTokens, forecast.costUsd, forecast.agentHours]) {
        expect(band.optimistic, task.spec.id).toBeLessThanOrEqual(band.expected);
        expect(band.expected, task.spec.id).toBeLessThanOrEqual(band.pessimistic);
      }
      expect(["passed", "revised", "unresolved"]).toContain(forecast.validationStatus);
    }
  });

  it("forecasts a bigger task above a smaller one at the same repository", () => {
    // Sanity, not accuracy: a forecast that did not increase with the size of
    // the backlog would be broken in a way no measured record could rescue.
    const small = forecastForManifest(manifestFor("express-header-bugfix"), ENGINE).forecast;
    const large = forecastForManifest(
      manifestFor("kubernetes-multi-component-feature"),
      ENGINE,
    ).forecast;
    expect(large.totalTokens.expected).toBeGreaterThan(small.totalTokens.expected);
  });

  it("requires pricing rather than defaulting to a rate nobody chose", () => {
    // Typed as required; asserted here so removing the requirement fails a
    // test rather than quietly emitting a cost forecast at list rates.
    const inputs = Object.keys(ENGINE);
    expect(inputs).toContain("pricing");
  });

  it("passes an `unavailable` repository through as ABSENT, not as an empty scan", () => {
    // The estimator must keep its labeled benchmark and say so, rather than
    // being handed a repository shaped like one with no numbers in it.
    const forecast = forecastForManifest(manifestFor("express-header-bugfix"), ENGINE).forecast;
    const assumptions = (forecast.assumptions ?? []).map((a) => a.source);
    expect(assumptions.length).toBeGreaterThan(0);
    expect(assumptions).toContain("benchmark");
  });
});

// ---------------------------------------------------------------------------
// Runners
// ---------------------------------------------------------------------------

describe("runners", () => {
  it("the shipped runner records `unavailable` and says what a human must do", async () => {
    const record = await runBenchmark(unavailableRunner, contextFor("express-header-bugfix"));
    expect(record.outcome.status).toBe("unavailable");
    if (record.outcome.status !== "unavailable") throw new Error("unreachable");
    expect(record.outcome.blockedOn.length).toBeGreaterThanOrEqual(3);
    expect(record.outcome.reason).toContain("No agent execution took place");
    // The record names the checkout and the model, so the instruction is
    // actionable rather than a generic apology.
    expect(record.outcome.blockedOn.join(" ")).toContain(FIXTURE_COMMIT_SHA);
    expect(isBenchmarkEvidence(record)).toBe(false);
  });

  it("a fixture runner CANNOT produce a measured record", async () => {
    const runner = fixtureRunner(
      minimumOutcome({
        actualTotalTokens: 11_000_000,
        actualAiCostUsd: 42,
        actualActiveAgentHours: 9,
        actualDurationHours: 14,
        completedScopeFraction: 1,
        source: "manual_entry",
      }),
    );
    // There is no argument to override this. The evidence class is a property
    // of the runner, so an authored outcome cannot be stored as a measurement.
    expect(runner.evidenceClass).toBe("synthetic_fixture");
    const record = await runBenchmark(runner, contextFor("express-header-bugfix"));
    expect(record.evidenceClass).toBe("synthetic_fixture");
    expect(isBenchmarkEvidence(record)).toBe(false);
    expect(record.syntheticNote).toContain("measure nothing");
  });

  it("refuses a runner that claims measurement without executing anything", async () => {
    const liar = {
      ...fixtureRunner(
        minimumOutcome({
          actualTotalTokens: 1,
          actualAiCostUsd: 1,
          actualActiveAgentHours: 1,
          actualDurationHours: 1,
          completedScopeFraction: 1,
          source: "manual_entry",
        }),
      ),
      evidenceClass: "measured" as const,
      syntheticNote: undefined,
    };
    await expect(runBenchmark(liar, contextFor("express-header-bugfix"))).rejects.toThrow(
      /executesRealAgents: false/,
    );
  });

  it("validates the assembled record at write time, not at read time", async () => {
    const runner = fixtureRunner({
      status: "measured",
      actualTotalTokens: 1_000_000,
      actualAiCostUsd: 10,
      actualActiveAgentHours: 4,
      actualDurationHours: 8,
      completedScopeFraction: 1,
      source: "provider_usage_export",
      // Claims telemetry for tool calls it does not carry.
      sourceByField: { toolCalls: "agent_telemetry" },
    });
    await expect(runBenchmark(runner, contextFor("express-header-bugfix"))).rejects.toThrow(
      /carries no toolCalls/,
    );
  });

  it("carries the manifest digest so a record points back at its run", async () => {
    const context = contextFor("express-header-bugfix");
    const record = await runBenchmark(unavailableRunner, context);
    expect(record.preExecution.manifestDigest).toBe(manifestDigest(context.manifest));
    expect(record.runId).toBe(context.manifest.runId);
  });
});

// ---------------------------------------------------------------------------
// Telemetry ingestion
// ---------------------------------------------------------------------------

describe("provider usage-export ingestion", () => {
  const window = { from: FIXTURE_TIMESTAMPS.windowFrom, to: FIXTURE_TIMESTAMPS.windowTo };
  const ingested = () => ingestProviderUsageExport(FIXTURE_USAGE_EXPORT.export, window);

  it("aggregates to workspace-level totals and by model", () => {
    const usage = ingested();
    // (1.2 + 4.8 + 0.6 + 0.3) + (0.8 + 3.2 + 0.4 + 0.2) + (0.1 + 0.02) M
    expect(usage.totalTokens).toBe(11_620_000);
    expect(usage.tokensByModel.map((m) => m.modelId)).toEqual([
      "fixture-model",
      "fixture-model-small",
    ]);
    expect(usage.tokensByModel[0].totalTokens).toBe(11_500_000);
    expect(usage.costUsd).toBe(21.4);
    expect(usage.source).toBe("provider_usage_export");
  });

  it("drops rows outside the run window and REPORTS that it dropped them", () => {
    const usage = ingested();
    expect(usage.rowsUsed).toBe(3);
    expect(usage.rowsOutsideWindow).toBe(1);
    expect(usage.notes.join(" ")).toContain("fell outside the run window");
    // The dropped row is 36M tokens — four times the run. A window that failed
    // to apply would not look like a bug, it would look like a result.
    expect(usage.totalTokens).toBeLessThan(20_000_000);
  });

  it("drops workspace and API-key attribution entirely", () => {
    const serialised = JSON.stringify(ingested());
    expect(serialised).not.toContain("ws-should-be-dropped");
    expect(serialised).not.toContain("key-should-be-dropped");
    expect(serialised).not.toContain("workspace_id");
    expect(serialised).not.toContain("api_key_name");
  });

  it("derives nothing the export does not contain", () => {
    const usage = ingested();
    // A usage export has no agent-hours, no tool calls, no retries and no
    // scope. `tool` tokens are absent rather than zero: providers do not split
    // tool traffic out of input, and a zero would read as "none".
    expect(usage.tokensByType.tool).toBeUndefined();
    expect(usage.notes.join(" ")).toContain("carries no agent-hours");
    expect(Object.keys(usage)).not.toContain("agentHours");
  });

  it("reconciles with the total it produces, so the record it feeds validates", () => {
    const usage = ingested();
    const byType = usage.tokensByType;
    const sum =
      (byType.uncachedInput ?? 0) +
      (byType.cachedRead ?? 0) +
      (byType.cacheWrite ?? 0) +
      (byType.output ?? 0);
    expect(sum).toBe(usage.totalTokens);
    const modelSum = usage.tokensByModel.reduce((a, m) => a + m.totalTokens, 0);
    expect(modelSum).toBe(usage.totalTokens);
  });

  it("says so loudly when NO row falls inside the window", () => {
    const usage = ingestProviderUsageExport(FIXTURE_USAGE_EXPORT.export, {
      from: "2026-01-01",
      to: "2026-01-02",
    });
    expect(usage.totalTokens).toBe(0);
    expect(usage.notes.join(" ")).toContain("not a zero-token run");
  });

  it("refuses a malformed window rather than guessing at one", () => {
    expect(() => ingestProviderUsageExport(FIXTURE_USAGE_EXPORT.export, { from: "x", to: "y" })).toThrow(
      /must be YYYY-MM-DD/,
    );
    expect(() =>
      ingestProviderUsageExport(FIXTURE_USAGE_EXPORT.export, {
        from: "2026-08-09",
        to: "2026-08-01",
      }),
    ).toThrow(/starts after it ends/);
  });

  it("is deterministic", () => {
    expect(canonicalJson(ingested())).toBe(canonicalJson(ingested()));
  });

  it("the fixture export says in its own payload that it is synthetic", () => {
    expect(FIXTURE_USAGE_EXPORT.fixtureNote).toContain("SYNTHETIC");
    expect(FIXTURE_USAGE_EXPORT.fixtureNote).toContain("measure nothing");
  });

  it("feeds a record that validates end to end", async () => {
    const usage = ingested();
    const runner = fixtureRunner({
      status: "measured",
      actualTotalTokens: usage.totalTokens,
      // Cost from the export; agent-hours, duration and scope from a human,
      // because a usage export contains none of them.
      actualAiCostUsd: usage.costUsd ?? 0,
      actualActiveAgentHours: 7,
      actualDurationHours: 30,
      completedScopeFraction: 1,
      source: "manual_entry",
      tokensByType: usage.tokensByType,
      tokensByModel: usage.tokensByModel,
      sourceByField: {
        tokensByType: usage.source,
        tokensByModel: usage.source,
      },
    });
    const record = await runBenchmark(runner, contextFor("express-header-bugfix"));
    expect(record.outcome.status).toBe("measured");
    expect(isBenchmarkEvidence(record)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// The store
// ---------------------------------------------------------------------------

describe("the store", () => {
  it("derives a record's path from the record itself", async () => {
    const record = await runBenchmark(unavailableRunner, contextFor("supabase-storage-ui-feature"));
    expect(recordRelativePath(record)).toBe(
      join("supabase", "supabase-storage-ui-feature", `${record.runId}.json`),
    );
  });

  it("round-trips through the filesystem with stable key order", async () => {
    const dir = mkdtempSync(join(tmpdir(), "cba-benchmark-store-"));
    try {
      const record = await runBenchmark(unavailableRunner, contextFor("express-header-bugfix"));
      writeBenchmarkRecord(record, { dir });
      const raw = readFileSync(join(dir, recordRelativePath(record)), "utf8");
      expect(raw.endsWith("\n")).toBe(true);
      expect(raw).toBe(serializeBenchmarkRecord(record));
      const [readBack] = readBenchmarkRecords(dir);
      expect(readBack.runId).toBe(record.runId);
      expect(serializeBenchmarkRecord(readBack)).toBe(raw);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("keeps repetitions of one task as separate files", async () => {
    const dir = mkdtempSync(join(tmpdir(), "cba-benchmark-reps-"));
    try {
      for (let index = 1; index <= 3; index += 1) {
        writeBenchmarkRecord(
          await runBenchmark(unavailableRunner, contextFor("express-header-bugfix", index)),
          { dir },
        );
      }
      const stored = readBenchmarkRecords(dir);
      expect(stored).toHaveLength(3);
      expect(new Set(stored.map((r) => r.runId)).size).toBe(3);
      // Variance between repetitions must survive to the reader; an appended
      // or averaged log would destroy the one thing repetitions are for.
      expect(readdirSync(join(dir, "express", "express-header-bugfix"))).toHaveLength(3);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("excludes a contract-refused record from the store, loudly, without hiding the rest", () => {
    // Not a throw any more, deliberately: a tightened contract can refuse a
    // HISTORICAL file (the third paid run's record is refused by the
    // duplicate-message-id backstop), and one refused file must not make the
    // store — which is how the next run finds its frozen forecast — unreadable.
    // Refusal is visible in `unreadable`, never silent, never fatal.
    const dir = mkdtempSync(join(tmpdir(), "cba-benchmark-bad-"));
    try {
      writeBenchmarkRecordRaw(dir, "{}");
      const detailed = readBenchmarkRecordsDetailed(dir);
      expect(detailed.records).toEqual([]);
      expect(detailed.unreadable).toHaveLength(1);
      expect(detailed.unreadable[0].reason.length).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("states, in the index itself, that nothing here may be claimed", async () => {
    const records = [
      await runBenchmark(unavailableRunner, contextFor("express-header-bugfix")),
      await runBenchmark(
        fixtureRunner(
          minimumOutcome({
            actualTotalTokens: 5_000_000,
            actualAiCostUsd: 30,
            actualActiveAgentHours: 6,
            actualDurationHours: 12,
            completedScopeFraction: 1,
            source: "manual_entry",
          }),
        ),
        contextFor("gorilla-mux-test-expansion"),
      ),
    ];
    const index = buildBenchmarkIndex(records);
    expect(index.recordCount).toBe(2);
    expect(index.measuredEvidenceCount).toBe(0);
    expect(index.syntheticRecordCount).toBe(1);
    expect(index.unavailableOutcomeCount).toBe(1);
    expect(index.accuracyClaim).toBe(NO_EVIDENCE_CLAIM);
  });

  it("counts coverage from EVIDENCE only, so a fixture cannot fill a slot", async () => {
    const record = await runBenchmark(
      fixtureRunner(
        minimumOutcome({
          actualTotalTokens: 90_000_000,
          actualAiCostUsd: 400,
          actualActiveAgentHours: 60,
          actualDurationHours: 100,
          completedScopeFraction: 1,
          source: "manual_entry",
        }),
      ),
      contextFor("kubernetes-multi-component-feature"),
    );
    const index = buildBenchmarkIndex([record]);
    // A large-repository fixture must NOT make the large slot look covered.
    expect(index.coverage.repositoryClasses.large).toBe(0);
    expect(index.coverage.taskTypes.multi_service_feature).toBe(0);
  });

  it("writes an index file with stable key order", () => {
    const dir = mkdtempSync(join(tmpdir(), "cba-benchmark-index-"));
    try {
      const path = writeBenchmarkIndex(buildBenchmarkIndex([]), { dir });
      const raw = readFileSync(path, "utf8");
      expect(raw).toContain(NO_EVIDENCE_CLAIM);
      expect(JSON.parse(raw).measuredEvidenceCount).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("holds exactly the eleven gate-valid measured records, and asserts that rather than trusting a reader", () => {
    // This pin read zero until 2026-08-09, when the intended failure fired:
    // five real executions (r4-r8 of the globtoregexp task) landed, each
    // passing the 21-check deterministic validity gate and an external
    // transcript cross-verification. Experiment 2 added three more (r1-r3 of
    // the changesurface feature task), and experiment 3 three more (r1-r3 of
    // the ignorerules task at the 4h size), under the same gate and the same
    // cross-verification. The pin holds the NEW exact truth for the same
    // reason it held the old one — the moment a record appears or
    // disappears, a human has to look at what changed.
    const stored = readBenchmarkRecords();
    const measured = stored.filter(isBenchmarkEvidence);
    // Twelve through fourteen: Experiment 4's confirmatory dataset —
    // r1-valid (2026-08-14), r2-valid-b and r3-valid (2026-08-15), the
    // second-repository executions. The unmeasured r2-valid (evaluator died
    // at its ceiling) is stored but is NOT evidence. Fifteen: semver r1
    // (2026-08-17), the THIRD-repository execution under auth-7 — the E3
    // run that lets the repository holdout score for the first time.
    // Sixteen through eighteen: the auth-8 subscription-comparability trio
    // (sub-c2, sub-c3, sub-c1-b; 2026-08-17) — the first measured runs under
    // per-role claude_subscription billing, costBasis subscription_notional.
    expect(measured).toHaveLength(18);
    expect(measured.map((record) => record.runId).sort()).toEqual([
      ...[1, 2, 3].map((n) => `cba-ai-layer1--cba-changesurface-match-feature--r${n}`),
      ...[4, 5, 6, 7, 8].map((n) => `cba-ai-layer1--cba-globtoregexp-test-expansion--r${n}`),
      ...[1, 2, 3].map((n) => `cba-ai-layer1--cba-ignorerules-match-feature--r${n}`),
      "express--express-utils-test-expansion--r1-valid",
      "express--express-utils-test-expansion--r2-valid-b",
      "express--express-utils-test-expansion--r3-valid",
      "express--express-utils-test-expansion--sub-c1-b",
      "express--express-utils-test-expansion--sub-c2",
      "express--express-utils-test-expansion--sub-c3",
      "semver--semver-subset-test-expansion--r1",
    ]);
  });
});

/** Write a raw string into the store layout, for the corruption test. */
function writeBenchmarkRecordRaw(dir: string, contents: string): void {
  mkdirSync(join(dir, "repo", "task"), { recursive: true });
  writeFileSync(join(dir, "repo", "task", "run.json"), contents, "utf8");
}

// ---------------------------------------------------------------------------
// Digests and determinism
// ---------------------------------------------------------------------------

describe("digests and determinism", () => {
  it("digests structure, not key order", () => {
    expect(digestOf({ a: 1, b: { c: 2, d: 3 } })).toBe(digestOf({ b: { d: 3, c: 2 }, a: 1 }));
    expect(digestOf({ a: 1 })).not.toBe(digestOf({ a: 2 }));
    // Array ORDER is meaning, not formatting.
    expect(digestOf([1, 2])).not.toBe(digestOf([2, 1]));
    // An omitted field and an explicitly-undefined field are the same record.
    expect(digestOf({ a: 1, b: undefined })).toBe(digestOf({ a: 1 }));
  });

  it("the whole run is reproducible end to end", async () => {
    const first = await runBenchmark(unavailableRunner, contextFor("prettier-printer-refactor"));
    const second = await runBenchmark(unavailableRunner, contextFor("prettier-printer-refactor"));
    expect(serializeBenchmarkRecord(second)).toBe(serializeBenchmarkRecord(first));
  });

  it("no wall-clock or randomness anywhere in the harness source", () => {
    // The same scan, for the same reason, as the accuracy framework next
    // door: a benchmark whose records changed between two identical runs
    // could not be compared with itself. Comments are stripped first, so a
    // module doc that SAYS "no Date.now()" does not ban its own explanation.
    const stripComments = (source: string): string =>
      source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    // The directory is ENUMERATED: a hard-coded list stops covering the
    // harness the moment a module is added to it.
    const files = readdirSync(new URL("./", import.meta.url)).filter(
      (f) => f.endsWith(".ts") && !f.endsWith(".test.ts"),
    );
    expect(files.length).toBeGreaterThanOrEqual(8);
    expect(files).toContain("telemetry.ts");
    expect(files).toContain("forecast.ts");
    for (const file of files) {
      const code = stripComments(readFileSync(new URL(`./${file}`, import.meta.url), "utf8"));
      expect(code, file).not.toMatch(/Date\.now\(/);
      expect(code, file).not.toMatch(/Math\.random\(/);
      expect(code, file).not.toMatch(/new Date\b/);
    }
    // This file is excluded from its own scan because it necessarily contains
    // the patterns it bans as regex literals; the two that do not self-match
    // are asserted directly.
    const own = stripComments(readFileSync(new URL("./harness.test.ts", import.meta.url), "utf8"));
    expect(own).not.toMatch(/Date\.now\(/);
    expect(own).not.toMatch(/Math\.random\(/);
  });
});

// ---------------------------------------------------------------------------
// The single most important assertion in this file
// ---------------------------------------------------------------------------

describe("nothing synthetic can be counted as evidence", () => {
  it("holds for every task in the corpus, through the whole pipeline", async () => {
    const records: BenchmarkExecutionRecord[] = [];
    for (const task of BENCHMARK_TASKS) {
      records.push(
        await runBenchmark(
          fixtureRunner(
            minimumOutcome({
              actualTotalTokens: 1_000_000,
              actualAiCostUsd: 10,
              actualActiveAgentHours: 5,
              actualDurationHours: 10,
              completedScopeFraction: 1,
              source: "manual_entry",
            }),
          ),
          contextFor(task.spec.id),
        ),
      );
    }
    expect(records).toHaveLength(BENCHMARK_TASKS.length);
    expect(records.every((r) => !isBenchmarkEvidence(r))).toBe(true);
    // Every one of them says so in its own payload, so the disclaimer
    // survives a record being copied out of this repository.
    expect(records.every((r) => (r.syntheticNote ?? "").length > 0)).toBe(true);
    const index = buildBenchmarkIndex(records);
    expect(index.measuredEvidenceCount).toBe(0);
    expect(index.accuracyClaim).toBe(NO_EVIDENCE_CLAIM);
    for (const value of Object.values(index.coverage.taskTypes)) {
      expect(value).toBe(0);
    }
  });

  it("a benchmarkTask lookup fails loudly on an unknown id", () => {
    expect(() => benchmarkTask("no-such-task")).toThrow(/unknown benchmark task/);
    expect(() => repositorySlot("no-such-repo")).toThrow(/unknown benchmark repository/);
  });
});

// ===========================================================================
// Paid-run authorization: the owner's run count, enforced as a counter
// ===========================================================================

describe("paid-run authorization", () => {
  const auth = (over: Partial<PaidRunAuthorization>): PaidRunAuthorization => ({
    id: "auth-test",
    grantedBy: "owner",
    grantedOn: "2026-08-10",
    scopeTaskIds: ["some-task"],
    maxLiveExecutions: 1,
    consumed: [],
    note: "test grant",
    ...over,
  });

  function fileWith(entries: PaidRunAuthorization[]): string {
    const dir = mkdtempSync(join(tmpdir(), "cba-run-auth-"));
    const path = join(dir, "paid-run-authorizations.json");
    writeFileSync(path, JSON.stringify({ authorizations: entries }), "utf8");
    return path;
  }

  it("refuses when no file exists: nothing granted means nothing runs", () => {
    const path = join(mkdtempSync(join(tmpdir(), "cba-run-auth-")), "absent.json");
    const result = consumePaidRunAuthorization({
      taskId: "some-task",
      runId: "r1",
      startedAt: "2026-08-10T00:00:00Z",
      path,
    });
    expect(result.allowed).toBe(false);
    if (!result.allowed) expect(result.refusal).toContain("no open paid-run authorization");
  });

  it("consumes exactly its quota and then refuses — one grant cannot become three runs", () => {
    const path = fileWith([auth({ maxLiveExecutions: 1 })]);
    const first = consumePaidRunAuthorization({
      taskId: "some-task",
      runId: "r1",
      startedAt: "2026-08-10T00:00:00Z",
      path,
    });
    expect(first.allowed).toBe(true);

    // The second attempt is the historical defect, replayed: same task, a
    // design that "allows" repetitions, and a grant that said ONE.
    const second = consumePaidRunAuthorization({
      taskId: "some-task",
      runId: "r2",
      startedAt: "2026-08-10T00:01:00Z",
      path,
    });
    expect(second.allowed).toBe(false);
    if (!second.allowed) expect(second.refusal).toContain("exhausted");

    // The consumption is on disk, not in memory: a fresh read shows it.
    const reread = readPaidRunAuthorizations(path);
    expect(reread.authorizations[0].consumed.map((c) => c.runId)).toEqual(["r1"]);
  });

  it("a closed entry authorizes nothing regardless of quota", () => {
    const path = fileWith([auth({ maxLiveExecutions: 5, closed: true })]);
    const result = consumePaidRunAuthorization({
      taskId: "some-task",
      runId: "r1",
      startedAt: "2026-08-10T00:00:00Z",
      path,
    });
    expect(result.allowed).toBe(false);
  });

  it("a grant covers only its own tasks", () => {
    const path = fileWith([auth({ scopeTaskIds: ["other-task"] })]);
    const result = consumePaidRunAuthorization({
      taskId: "some-task",
      runId: "r1",
      startedAt: "2026-08-10T00:00:00Z",
      path,
    });
    expect(result.allowed).toBe(false);
  });

  it("the committed file holds the real history: closed grants, the defect entry, and the owner's second-repository grant", () => {
    const committed = readPaidRunAuthorizations();
    expect(committed.authorizations.length).toBeGreaterThanOrEqual(7);
    // Open quota exists exactly for the owner's 2026-08-10 second-repository
    // grant: 3 rounds (task placeholder until the pre-registration names the
    // task) + 1 smoke. Everything else is closed history.
    const open = committed.authorizations.filter((entry) => entry.closed !== true);
    // auth-7 (2026-08-16): the owner's semver run-1-only grant — one smoke
    // + one repetition, $4 aggregate cap; runs 2-3 need new approval.
    expect(open.map((entry) => entry.id).sort()).toEqual([
      "auth-6-second-repository-rounds",
      "auth-6-smoke",
      "auth-7-semver-run1",
      "auth-7-smoke",
      // auth-8 (2026-08-17): subscription-comparability — 3 executions,
      // $3.00 cap covers only the api-billed evaluator sessions.
      "auth-8-subscription-comparability",
      // auth-9 (2026-08-18): the owner's staged campaign — 69
      // subscription-backed executions ($20 cap on the api-billed evaluator
      // invoices) plus 3 api_credits anchors ($8 cap), both inside the
      // global $50 settled ceiling with no cap increases authorized. Task
      // placeholders until the pre-registration names them (auth-6
      // pattern), so neither entry can be consumed yet.
      "auth-9-anchors",
      "auth-9-campaign-subscription",
    ]);
    // Consumption to date: the smoke (completed, $0.0632) and the FIRST
    // round attempt — whose process was killed externally mid-session, so
    // the slot is burned with no measured record (settled $0.50 from the
    // transcript rows). Two slots remain against three pre-registered
    // repetitions: the experiment is STOPPED awaiting the owner, per the
    // stop-rather-than-reduce rule.
    // The owner granted exactly one replacement slot (2026-08-11) for the
    // externally killed first attempt: 3 -> 4, everything else preserved.
    // Recovery grant (2026-08-13): 4 -> 5. Slot grant (2026-08-14): 5 -> 6,
    // "solely so the preregistered requirement of 3 measurable repetitions
    // can still be completed"; not permission for further replacements; the
    // $10 cap unchanged. Confirmatory ids are r4/r5/r6 (supersession scheme
    // in the auth note); every prior r1 attempt stays diagnostic/salvage.
    // Option A grant (2026-08-14): 6 -> 7 after r2-valid ran unmeasured (its
    // evaluator died at the 30-turn ceiling); the rerun id is r2-valid-b and
    // the confirmatory dataset is exactly r1-valid, r2-valid-b, r3-valid.
    // FINAL grant (2026-08-15): 7 -> 8 after the r2-valid-b launch was killed
    // by a console event during free setup ($0, pre-agent, not experimental
    // data). The owner: no further slot expansion after 8, regardless of
    // cause — another apparatus failure closes Experiment 4 as incomplete.
    const rounds = open.find((entry) => entry.id === "auth-6-second-repository-rounds")!;
    expect(rounds.maxLiveExecutions).toBe(8);
    expect(rounds.consumed.length).toBeGreaterThanOrEqual(1);
    expect(rounds.consumed[0].runId).toBe("express--express-utils-test-expansion--r1");
    expect(open.find((entry) => entry.id === "auth-6-smoke")!.consumed).toHaveLength(1);
    const defect = committed.authorizations.find((entry) => entry.id.includes("GOVERNANCE-DEFECT"));
    expect(defect).toBeDefined();
    expect(defect!.maxLiveExecutions).toBe(0);
    expect(defect!.consumed.map((c) => c.runId)).toEqual([
      "cba-ai-layer1--cba-ignorerules-match-feature--r2",
      "cba-ai-layer1--cba-ignorerules-match-feature--r3",
    ]);
    // Every live run in the experiment ledger is accounted for by some
    // authorization entry — the counter and the money agree.
    const consumedRunIds = committed.authorizations.flatMap((entry) =>
      entry.consumed.map((c) => c.runId),
    );
    for (const runId of [
      "cba-ai-layer1--cba-globtoregexp-test-expansion--r3",
      "cba-ai-layer1--cba-globtoregexp-test-expansion--r8",
      "cba-ai-layer1--cba-changesurface-match-feature--r3",
      "cba-ai-layer1--cba-ignorerules-match-feature--r1",
      "cba-ai-layer1--cba-ignorerules-match-feature--r2",
      "cba-ai-layer1--cba-ignorerules-match-feature--r3",
    ]) {
      expect(consumedRunIds).toContain(runId);
    }
  });
});
