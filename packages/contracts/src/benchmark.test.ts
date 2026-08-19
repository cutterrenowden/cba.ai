/**
 * What the benchmark execution record ACCEPTS and what it REFUSES.
 *
 * The three guarantees in `benchmark.ts` are only worth the words if they are
 * tested as behaviour rather than documented as intent:
 *
 * 1. a synthetic record is distinguishable from a measured one by a FIELD;
 * 2. a forecast cannot be recorded as anything other than pre-execution;
 * 3. a record cannot claim a source it has no data for.
 *
 * Plus the one that decides whether this schema is usable at all: the
 * MINIMUM record — six fields, nothing else — must parse.
 */
import { describe, expect, it } from "vitest";

import {
  BENCHMARK_DETAIL_GROUPS,
  BENCHMARK_MINIMUM_MEASURED_FIELDS,
  BENCHMARK_RECORD_SCHEMA_VERSION,
  BenchmarkExecutionRecordSchema,
  BenchmarkMeasuredOutcomeSchema,
  BenchmarkRepositorySignalsSchema,
  BenchmarkRunManifestSchema,
  isBenchmarkEvidence,
  type BenchmarkExecutionRecord,
} from "./benchmark";

// ---------------------------------------------------------------------------
// Builders. Every value below is a SHAPE, not a measurement — these exist to
// exercise validation, and the records they build are `synthetic_fixture`
// except where a test is specifically about the measured branch.
// ---------------------------------------------------------------------------

const triplet = (expected: number) => ({
  optimistic: expected * 0.7,
  expected,
  pessimistic: expected * 1.5,
});

function preExecution(overrides: Record<string, unknown> = {}) {
  return {
    capturedAt: "2026-08-04T00:00:00Z",
    projectDescription: "Add a rate limiter to the public API of a small Node service.",
    repository: {
      id: "example-small",
      name: "example/small-service",
      url: "https://github.com/example/small-service",
      commitSha: "0123456789abcdef0123456789abcdef01234567",
      sizeClass: "small" as const,
      sizeClassProvenance: "intended" as const,
    },
    repositorySignals: { provenance: "unavailable" as const },
    projectClass: "small" as const,
    task: {
      id: "rate-limit-bug",
      type: "bug_fix" as const,
      complexity: "simple" as const,
      title: "Rate limiter counts requests twice",
      statement: "Fix the double-count in the rate limiter and add a regression test.",
      acceptanceCriteria: ["the regression test fails before the fix and passes after"],
      backlog: [{ id: "item-1", summary: "Fix double-count", estimatedEffortHours: 3 }],
    },
    forecast: {
      engineId: "cba-ai-usage",
      engineVersion: "test",
      generatedBeforeExecution: true as const,
      totalTokens: triplet(1_000_000),
      costUsd: triplet(12),
      agentHours: triplet(6),
      loops: triplet(30),
      aiItemCount: 1,
      validationStatus: "passed" as const,
      inputsDigest: "digest-inputs-0001",
    },
    agentConfig: {
      agentId: "fixture-agent",
      agentVersion: "0.0.0",
      modelId: "model-under-test",
      maxConcurrentAgents: 1,
      toolsEnabled: ["read", "edit", "bash"],
      promptCachingEnabled: true,
      configDigest: "digest-config-0001",
    },
    executionStrategy: {
      templateId: "ai_heavy",
      plannedAgents: 1,
      plannedDurationDays: 1,
      plannedRepetitions: 3,
      repetitionIndex: 1,
      humanInLoop: false,
      reviewPolicy: "tests_only" as const,
      environment: "local_container" as const,
    },
    manifestDigest: "digest-manifest-0001",
    ...overrides,
  };
}

/** The MINIMUM measured outcome: exactly the six required fields. */
const minimumOutcome = {
  status: "measured" as const,
  actualTotalTokens: 1_450_000,
  actualAiCostUsd: 17.4,
  actualActiveAgentHours: 5.5,
  actualDurationHours: 9,
  completedScopeFraction: 1,
  source: "manual_entry" as const,
};

function record(overrides: Record<string, unknown> = {}): unknown {
  return {
    schemaVersion: BENCHMARK_RECORD_SCHEMA_VERSION,
    recordId: "rec-0001",
    runId: "run-0001",
    evidenceClass: "synthetic_fixture" as const,
    syntheticNote: "Authored to exercise validation. Not a measurement of anything.",
    recordedAt: "2026-08-04T01:00:00Z",
    preExecution: preExecution(),
    outcome: minimumOutcome,
    ...overrides,
  };
}

const parse = (value: unknown) => BenchmarkExecutionRecordSchema.safeParse(value);
const issues = (value: unknown): string =>
  JSON.stringify(BenchmarkExecutionRecordSchema.safeParse(value));

// ---------------------------------------------------------------------------
// The minimum record
// ---------------------------------------------------------------------------

describe("the minimum useful record", () => {
  it("is accepted with only the six required measurements", () => {
    const result = parse(record());
    expect(result.success, issues(record())).toBe(true);
    // The minimum is what the constant says it is — the test and the schema
    // read the same list, so a field added to one and not the other fails here
    // rather than silently widening what "minimum" means.
    expect(Object.keys(minimumOutcome).filter((k) => k !== "status").sort()).toEqual(
      [...BENCHMARK_MINIMUM_MEASURED_FIELDS].sort(),
    );
  });

  it("rejects a record missing any one of the six", () => {
    for (const field of BENCHMARK_MINIMUM_MEASURED_FIELDS) {
      const outcome: Record<string, unknown> = { ...minimumOutcome };
      delete outcome[field];
      const result = parse(record({ outcome }));
      expect(result.success, `omitting ${field} should be rejected`).toBe(false);
    }
  });

  it("accepts a fully detailed record too — detail is optional, not forbidden", () => {
    const outcome = {
      ...minimumOutcome,
      tokensByType: {
        uncachedInput: 300_000,
        cachedRead: 800_000,
        cacheWrite: 150_000,
        tool: 100_000,
        output: 100_000,
      },
      tokensByModel: [{ modelId: "model-under-test", totalTokens: 1_450_000, costUsd: 17.4 }],
      concurrency: { peakConcurrentAgents: 2, meanConcurrentAgents: 1.4 },
      attempts: { totalAttempts: 4, retriedAttempts: 2, failedAttempts: 1 },
      toolCalls: { total: 210, byTool: { read: 120, edit: 60, bash: 30 } },
      testActivity: {
        testRunsExecuted: 12,
        testsAdded: 3,
        testsPassingAtEnd: 480,
        testsFailingAtEnd: 0,
        testOutputTokensIngested: 42_000,
      },
      cache: { cacheReadTokens: 800_000, cacheWriteTokens: 150_000, cacheHitRate: 0.72 },
      costDetail: { providerInvoiceUsd: 17.4, costBasis: "provider_billed" as const },
      durationDetail: { wallClockHours: 9, activeWorkingDays: 1.2 },
      reviewDetail: { humanReviewHours: 1.5, reworkHours: 0.5, reviewCycles: 2 },
      scopeDetail: {
        itemsPlanned: 1,
        itemsCompleted: 1,
        acceptanceCriteriaMet: 1,
        acceptanceCriteriaTotal: 1,
      },
      success: { taskCompleted: true, verifiedBy: "tests_passing" as const },
      sourceByField: {
        tokensByType: "provider_usage_export" as const,
        toolCalls: "agent_telemetry" as const,
        reviewDetail: "github_derived" as const,
        scopeDetail: "jira_derived" as const,
      },
    };
    expect(parse(record({ outcome })).success, issues(record({ outcome }))).toBe(true);
  });

  it("never coerces a missing detail to zero", () => {
    const parsed = BenchmarkExecutionRecordSchema.parse(record()) as BenchmarkExecutionRecord;
    const outcome = parsed.outcome as Record<string, unknown>;
    for (const group of BENCHMARK_DETAIL_GROUPS) {
      expect(outcome[group], `${group} should be absent, not defaulted`).toBeUndefined();
    }
  });
});

// ---------------------------------------------------------------------------
// Guarantee 3 — a record cannot claim a source it has no data for
// ---------------------------------------------------------------------------

describe("source honesty", () => {
  it("rejects a per-group source claim for a group the record does not carry", () => {
    const outcome = {
      ...minimumOutcome,
      sourceByField: { toolCalls: "agent_telemetry" as const },
    };
    const result = parse(record({ outcome }));
    expect(result.success).toBe(false);
    expect(issues(record({ outcome }))).toContain("carries no toolCalls");
  });

  it("rejects a source claim naming a group that does not exist", () => {
    const outcome = {
      ...minimumOutcome,
      sourceByField: { tokenzByType: "provider_usage_export" as const },
    };
    expect(parse(record({ outcome })).success).toBe(false);
    expect(issues(record({ outcome }))).toContain("is not a measurement group");
  });

  it("accepts a claim once the data it names is present", () => {
    const outcome = {
      ...minimumOutcome,
      toolCalls: { total: 12 },
      sourceByField: { toolCalls: "agent_telemetry" as const },
    };
    expect(parse(record({ outcome })).success, issues(record({ outcome }))).toBe(true);
  });

  it("treats an empty array as no data — a claim over it is still refused", () => {
    const outcome = {
      ...minimumOutcome,
      // `.min(1)` on tokensByModel already refuses this, so the claim can
      // never sit next to an empty list.
      tokensByModel: [] as unknown[],
      sourceByField: { tokensByModel: "provider_usage_export" as const },
    };
    expect(parse(record({ outcome })).success).toBe(false);
  });

  it("requires the core source on every measured outcome", () => {
    const outcome: Record<string, unknown> = { ...minimumOutcome };
    delete outcome.source;
    expect(parse(record({ outcome })).success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Guarantee 1 — synthetic is a field
// ---------------------------------------------------------------------------

describe("a superseded record is invalid for execution, structurally", () => {
  // A frozen record proves the forecast predates the outcome, so it may never
  // be edited to fix a mistake IN it. The repair is a new record plus a pointer
  // from the old one, and this is what stops the old one being run anyway.
  const unavailable = {
    status: "unavailable" as const,
    reason: "superseded before it ever ran",
    blockedOn: ["run the record that replaced it"],
  };

  it("accepts a supersession that names the replacement and the reason", () => {
    const value = record({
      outcome: unavailable,
      supersededBy: "repo--task--r2",
      supersededReason: "frozen with a model id the CLI cannot resolve",
    });
    expect(parse(value).success).toBe(true);
  });

  it("refuses a supersession with no reason", () => {
    const value = record({ outcome: unavailable, supersededBy: "repo--task--r2" });
    expect(parse(value).success).toBe(false);
    expect(issues(value)).toContain("must say why, in its own payload");
  });

  it("refuses a reason with no replacement named", () => {
    const value = record({ outcome: unavailable, supersededReason: "something was wrong" });
    expect(parse(value).success).toBe(false);
    expect(issues(value)).toContain("no superseding run is named");
  });

  it("refuses a record that supersedes itself", () => {
    const value = record({
      outcome: unavailable,
      runId: "repo--task--r1",
      supersededBy: "repo--task--r1",
      supersededReason: "x",
    });
    expect(parse(value).success).toBe(false);
    expect(issues(value)).toContain("cannot supersede itself");
  });

  it("REFUSES a measured outcome on a superseded record", () => {
    // The measurement belongs on the record that replaced it. Without this a
    // superseded record could still be handed an outcome by a caller who never
    // read the field, and it would then count as evidence.
    const value = record({
      supersededBy: "repo--task--r2",
      supersededReason: "frozen with a model id the CLI cannot resolve",
    });
    expect(parse(value).success).toBe(false);
    expect(issues(value)).toContain("invalid for execution");
  });
});

describe("synthetic and measured are told apart by a field", () => {
  it("refuses a synthetic record that does not say so in its own payload", () => {
    const value = record({ syntheticNote: undefined });
    expect(parse(value).success).toBe(false);
    expect(issues(value)).toContain("must state, in its own payload");
  });

  it("refuses a measured record carrying a synthetic note", () => {
    const value = record({
      evidenceClass: "measured",
      syntheticNote: "authored",
      preExecution: preExecution({ repositorySignals: { provenance: "scanned" } }),
    });
    expect(parse(value).success).toBe(false);
  });

  it("refuses a measured record resting on fixture repository signals", () => {
    const value = record({
      evidenceClass: "measured",
      syntheticNote: undefined,
      preExecution: preExecution({
        repositorySignals: { provenance: "fixture", totalLinesOfCode: 12_000 },
      }),
    });
    expect(parse(value).success).toBe(false);
    expect(issues(value)).toContain("cannot rest on fixture repository signals");
  });

  it("refuses a measured outcome against an unpinned commit", () => {
    const value = record({
      evidenceClass: "measured",
      syntheticNote: undefined,
      preExecution: preExecution({
        repositorySignals: { provenance: "scanned" },
        repository: {
          id: "example-small",
          name: "example/small-service",
          url: "https://github.com/example/small-service",
          commitSha: null,
          sizeClass: "small",
          sizeClassProvenance: "intended",
        },
      }),
    });
    expect(parse(value).success).toBe(false);
    expect(issues(value)).toContain("requires a pinned commitSha");
  });

  it("isBenchmarkEvidence is one field comparison, and a fixture never passes it", () => {
    const fixture = BenchmarkExecutionRecordSchema.parse(record()) as BenchmarkExecutionRecord;
    expect(isBenchmarkEvidence(fixture)).toBe(false);

    const measured = BenchmarkExecutionRecordSchema.parse(
      record({
        evidenceClass: "measured",
        syntheticNote: undefined,
        preExecution: preExecution({ repositorySignals: { provenance: "scanned" } }),
      }),
    ) as BenchmarkExecutionRecord;
    expect(isBenchmarkEvidence(measured)).toBe(true);
  });

  it("a real run with no telemetry is honest and is still not evidence", () => {
    const value = record({
      evidenceClass: "measured",
      syntheticNote: undefined,
      preExecution: preExecution({ repositorySignals: { provenance: "scanned" } }),
      outcome: {
        status: "unavailable",
        reason: "No provider usage export was available for the run window.",
        blockedOn: ["export usage for the run window from the provider console"],
        attemptedSources: ["provider_usage_export"],
      },
    });
    const parsed = parse(value);
    expect(parsed.success, issues(value)).toBe(true);
    expect(isBenchmarkEvidence(parsed.success ? parsed.data : ({} as never))).toBe(false);
  });

  it("an unavailable outcome must say what it is blocked on", () => {
    const value = record({
      outcome: { status: "unavailable", reason: "no run happened", blockedOn: [] },
    });
    expect(parse(value).success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Guarantee 2 — the forecast is pre-execution by construction
// ---------------------------------------------------------------------------

describe("the forecast cannot be recorded post-hoc", () => {
  it("refuses generatedBeforeExecution: false", () => {
    const pre = preExecution();
    const value = record({
      preExecution: {
        ...pre,
        forecast: { ...pre.forecast, generatedBeforeExecution: false },
      },
    });
    expect(parse(value).success).toBe(false);
  });

  it("carries a digest of the forecast inputs so a repeat run can be checked", () => {
    const parsed = BenchmarkExecutionRecordSchema.parse(record()) as BenchmarkExecutionRecord;
    expect(parsed.preExecution.forecast.inputsDigest.length).toBeGreaterThanOrEqual(8);
    expect(parsed.preExecution.manifestDigest.length).toBeGreaterThanOrEqual(8);
  });
});

// ---------------------------------------------------------------------------
// Arithmetic that a first real record most often gets wrong
// ---------------------------------------------------------------------------

describe("cross-field arithmetic", () => {
  it("rejects a complete token breakdown that contradicts the total", () => {
    const outcome = {
      ...minimumOutcome,
      tokensByType: {
        uncachedInput: 1,
        cachedRead: 1,
        cacheWrite: 1,
        tool: 1,
        output: 1,
      },
    };
    expect(parse(record({ outcome })).success).toBe(false);
  });

  it("accepts a PARTIAL breakdown that falls short of the total", () => {
    const outcome = { ...minimumOutcome, tokensByType: { output: 100_000 } };
    expect(parse(record({ outcome })).success, issues(record({ outcome }))).toBe(true);
  });

  it("rejects a partial breakdown that exceeds the total", () => {
    const outcome = { ...minimumOutcome, tokensByType: { output: 99_000_000 } };
    expect(parse(record({ outcome })).success).toBe(false);
  });

  it("rejects per-model tokens that exceed the total (the classic unit error)", () => {
    const outcome = {
      ...minimumOutcome,
      tokensByModel: [{ modelId: "a", totalTokens: 1_450_000_000 }],
    };
    expect(parse(record({ outcome })).success).toBe(false);
    expect(issues(record({ outcome }))).toContain("exceeds actualTotalTokens");
  });

  it("rejects cache figures that contradict the token breakdown", () => {
    const outcome = {
      ...minimumOutcome,
      tokensByType: { cachedRead: 800_000 },
      cache: { cacheReadTokens: 12 },
    };
    expect(parse(record({ outcome })).success).toBe(false);
  });

  it("rejects cost components that exceed the recorded cost", () => {
    const outcome = {
      ...minimumOutcome,
      costDetail: { providerInvoiceUsd: 17.4, internalComputeUsd: 40 },
    };
    expect(parse(record({ outcome })).success).toBe(false);
  });

  it("rejects a completed-scope fraction that contradicts the item counts", () => {
    const outcome = {
      ...minimumOutcome,
      completedScopeFraction: 1,
      scopeDetail: { itemsPlanned: 4, itemsCompleted: 2 },
    };
    expect(parse(record({ outcome })).success).toBe(false);
    expect(issues(record({ outcome }))).toContain("contradicts scopeDetail");
  });

  it("rejects more retries than attempts and more tool calls than the total", () => {
    expect(
      parse(record({ outcome: { ...minimumOutcome, attempts: { totalAttempts: 2, retriedAttempts: 9 } } }))
        .success,
    ).toBe(false);
    expect(
      parse(record({ outcome: { ...minimumOutcome, toolCalls: { total: 3, byTool: { read: 9 } } } }))
        .success,
    ).toBe(false);
  });

  it("applies the same checks to the standalone outcome schema", () => {
    // One implementation, two entry points — a check that only fired inside
    // the record would let a harness validate an outcome and store garbage.
    expect(BenchmarkMeasuredOutcomeSchema.safeParse(minimumOutcome).success).toBe(true);
    expect(
      BenchmarkMeasuredOutcomeSchema.safeParse({
        ...minimumOutcome,
        sourceByField: { cache: "agent_telemetry" },
      }).success,
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Repository signals and the manifest
// ---------------------------------------------------------------------------

describe("repository signals", () => {
  it("refuses counts on an `unavailable` reading", () => {
    const result = BenchmarkRepositorySignalsSchema.safeParse({
      provenance: "unavailable",
      totalLinesOfCode: 42_000,
    });
    expect(result.success).toBe(false);
  });

  it("has no field for a path, an identifier or a line of source", () => {
    // The policy guarantee is the TYPE, so the test is that the type refuses
    // to carry one — not that a producer remembered to strip it.
    const rejected = ["filePaths", "paths", "dependencyNames", "sourceSample", "authors"];
    for (const key of rejected) {
      const result = BenchmarkRepositorySignalsSchema.safeParse({
        provenance: "scanned",
        [key]: ["anything"],
      });
      expect(result.success, `${key} must not be accepted`).toBe(false);
    }
  });

  it("accepts a scanned reading with the counts the benchmark needs", () => {
    const result = BenchmarkRepositorySignalsSchema.safeParse({
      provenance: "scanned",
      capturedAt: "2026-08-04",
      sourceFileCount: 812,
      totalLinesOfCode: 96_420,
      linesOfCodeByLanguage: { typescript: 90_000, shell: 6_420 },
      packageCount: 4,
      deployableServiceCount: 2,
      dependencyCount: 61,
      dependencyDepth: 3,
      testFileCount: 140,
      buildSystems: ["pnpm"],
      changeSurfaceFileCount: 18,
      notes: ["counts exclude dependency trees"],
    });
    expect(result.success, JSON.stringify(result)).toBe(true);
  });
});

describe("the run manifest", () => {
  it("parses and keeps an unpinned repository representable", () => {
    const pre = preExecution();
    const manifest = {
      manifestVersion: "1.0.0",
      runId: "run-0001",
      projectDescription: pre.projectDescription,
      repository: { ...pre.repository, commitSha: null },
      repositorySignals: { provenance: "unavailable" as const },
      task: pre.task,
      agentConfig: pre.agentConfig,
      executionStrategy: pre.executionStrategy,
      createdAt: "2026-08-04T00:00:00Z",
    };
    // A manifest may be unpinned; only a MEASURED record may not be. That
    // asymmetry is the point: the catalog exists before anyone has pinned it.
    expect(BenchmarkRunManifestSchema.safeParse(manifest).success).toBe(true);
  });

  it("rejects a repetition index beyond the planned repetitions", () => {
    const pre = preExecution();
    const value = record({
      preExecution: {
        ...pre,
        executionStrategy: { ...pre.executionStrategy, repetitionIndex: 9 },
      },
    });
    expect(parse(value).success).toBe(false);
  });

  it("rejects a project class that contradicts the repository size class", () => {
    const value = record({ preExecution: preExecution({ projectClass: "large" }) });
    expect(parse(value).success).toBe(false);
    expect(issues(value)).toContain("contradicts repository.sizeClass");
  });
});
