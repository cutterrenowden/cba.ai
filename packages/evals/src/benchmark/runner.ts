/**
 * THE RUNNER INTERFACE — and the two runners that ship.
 *
 * ===========================================================================
 * NO RUNNER IN THIS REPOSITORY EXECUTES AN AGENT
 * ===========================================================================
 *
 * Stated plainly because it is the most important fact about this file. What
 * exists is the INTERFACE a real runner implements, an honest runner that
 * records `unavailable` and says what it is blocked on, and a fixture runner
 * for testing arithmetic. Nothing here calls a provider, checks out a
 * repository, or produces a token count from anything but a fixture.
 *
 * ===========================================================================
 * WHY THE EVIDENCE CLASS BELONGS TO THE RUNNER
 * ===========================================================================
 *
 * `evidenceClass` is a property of the RUNNER, not an argument to
 * `runBenchmark`. That is the whole mechanism preventing an authored outcome
 * from being stored as a measurement: the fixture runner is declared
 * `synthetic_fixture` and carries the note that says so, and there is no
 * parameter through which a caller could ask for its output to be recorded as
 * measured. A caller who wants a measured record must supply a runner that
 * measures something.
 *
 * A real runner implementing this interface would:
 *   - check out `manifest.repository` at `manifest.repository.commitSha`
 *   - configure the agent from `manifest.agentConfig`
 *   - execute `manifest.task.statement` under `manifest.executionStrategy`
 *   - collect usage from its own telemetry and/or a provider export
 *   - return a `measured` outcome, or an `unavailable` one saying why not
 * and would declare `evidenceClass: "measured"`.
 */
import {
  BenchmarkExecutionRecordSchema,
  BENCHMARK_RECORD_SCHEMA_VERSION,
  type BenchmarkEvidenceClass,
  type BenchmarkExecutionRecord,
  type BenchmarkForecast,
  type BenchmarkMeasurementSource,
  type BenchmarkMeasuredOutcome,
  type BenchmarkOutcome,
  type BenchmarkRunManifest,
} from "@cba/contracts";

import { digestOf } from "./digest";
import { manifestDigest } from "./manifest";

export interface BenchmarkRunnerCapabilities {
  /** True only when the runner really executes an agent against a checkout. */
  executesRealAgents: boolean;
  /** Sources this runner can produce without a human transcribing anything. */
  automaticSources: BenchmarkMeasurementSource[];
}

export interface BenchmarkRunContext {
  manifest: BenchmarkRunManifest;
  /** The forecast, already frozen. Passed in so no runner can recompute it. */
  forecast: BenchmarkForecast;
  /** ISO timestamps, supplied by the caller. No runner reads a clock. */
  capturedAt: string;
  recordedAt: string;
  /**
   * Free-text notes stored on the record.
   *
   * For facts about the RUN that the schema has no field for and that a reader
   * of the file would otherwise have to reconstruct — the commonest being
   * where the pricing in the forecast came from. A cost forecast made at a
   * published list rate and a cost forecast made at an operator's contracted
   * rate are not comparable to the same invoice, and the record is the only
   * place that distinction can travel.
   */
  notes?: string[];
}

export interface BenchmarkRunner {
  id: string;
  /**
   * What a record built from this runner's output IS. Set by the runner, not
   * by its caller — see the module header.
   */
  evidenceClass: BenchmarkEvidenceClass;
  /** Required when `evidenceClass` is `synthetic_fixture`. */
  syntheticNote?: string;
  capabilities: BenchmarkRunnerCapabilities;
  execute(context: BenchmarkRunContext): Promise<BenchmarkOutcome>;
}

/**
 * Assemble a validated record from a manifest, its frozen forecast, and an
 * outcome. Parsed rather than trusted: everything the contract refuses (a
 * source claim with no data behind it, a token breakdown that contradicts its
 * total, a measured record resting on fixture repository signals) fails HERE,
 * at the point of writing, rather than at the point of being believed.
 */
export function assembleRecord(
  context: BenchmarkRunContext,
  outcome: BenchmarkOutcome,
  evidence: { evidenceClass: BenchmarkEvidenceClass; syntheticNote?: string },
): BenchmarkExecutionRecord {
  const { manifest, forecast } = context;
  const record = {
    schemaVersion: BENCHMARK_RECORD_SCHEMA_VERSION,
    recordId: `${manifest.runId}--${digestOf({ outcome, forecast }).slice(0, 8)}`,
    runId: manifest.runId,
    evidenceClass: evidence.evidenceClass,
    ...(evidence.syntheticNote ? { syntheticNote: evidence.syntheticNote } : {}),
    recordedAt: context.recordedAt,
    preExecution: {
      capturedAt: context.capturedAt,
      projectDescription: manifest.projectDescription,
      repository: manifest.repository,
      repositorySignals: manifest.repositorySignals,
      projectClass: manifest.repository.sizeClass,
      task: manifest.task,
      forecast,
      agentConfig: manifest.agentConfig,
      executionStrategy: manifest.executionStrategy,
      manifestDigest: manifestDigest(manifest),
    },
    outcome,
    ...(context.notes && context.notes.length > 0 ? { notes: context.notes } : {}),
  };
  return BenchmarkExecutionRecordSchema.parse(record);
}

/**
 * Run one benchmark. The runner decides the outcome AND the evidence class;
 * this function only assembles and validates.
 */
export async function runBenchmark(
  runner: BenchmarkRunner,
  context: BenchmarkRunContext,
): Promise<BenchmarkExecutionRecord> {
  if (runner.evidenceClass === "synthetic_fixture" && !runner.syntheticNote) {
    throw new Error(
      `runner "${runner.id}" is synthetic but carries no syntheticNote; a fixture must say so in every record it produces`,
    );
  }
  if (runner.evidenceClass === "measured" && !runner.capabilities.executesRealAgents) {
    throw new Error(
      `runner "${runner.id}" claims to produce measured records but declares executesRealAgents: false`,
    );
  }
  const outcome = await runner.execute(context);
  return assembleRecord(context, outcome, {
    evidenceClass: runner.evidenceClass,
    syntheticNote: runner.syntheticNote,
  });
}

// ---------------------------------------------------------------------------
// The runner that ships
// ---------------------------------------------------------------------------

/**
 * The default runner: it does not execute anything, and it says so in the
 * record, in the record's own words, with the list of what a human has to do.
 *
 * This is not a placeholder to be replaced by something that returns numbers.
 * It is the correct behaviour for a repository that cannot execute agents,
 * and it is what every unexecuted benchmark slot should contain — a stored
 * `unavailable` record is a tracked gap; an absent record is an oversight
 * nobody can see.
 */
/**
 * The `unavailable` runner, with run-specific steps appended to the standard
 * blocked-on list.
 *
 * Exists because "what a human must do next" is partly generic (check the
 * repository out, run the agent, export usage) and partly specific to the run
 * being frozen (verify THIS task's acceptance criteria with THIS command,
 * isolate THIS workspace). A generic list in a specific record is the kind of
 * instruction nobody follows, and appending is how the specific parts get in
 * without a second copy of the generic ones drifting away from this one.
 */
export function unavailableRunnerWith(
  options: { id?: string; reason?: string; blockedOn?: string[] } = {},
): BenchmarkRunner {
  return {
    id: options.id ?? "unavailable",
    evidenceClass: "measured",
    capabilities: { executesRealAgents: true, automaticSources: [] },
    execute: async (context) => ({
      status: "unavailable" as const,
      reason:
        options.reason ??
        "No agent execution took place. This repository contains no runner that executes agents, calls a provider, or observes a bill; a measured outcome can only come from a real run performed outside it.",
      blockedOn: [
        `check out ${context.manifest.repository.name} at ${context.manifest.repository.commitSha ?? "an unpinned commit"} in an isolated environment`,
        `run the agent configured as ${context.manifest.agentConfig.agentId}@${context.manifest.agentConfig.agentVersion} on model ${context.manifest.agentConfig.modelId} against the task statement`,
        "export provider usage for the run window and ingest it with ingestProviderUsageExport",
        "record active agent-hours, duration and completed scope, which no usage export contains",
        ...(options.blockedOn ?? []),
      ],
      attemptedSources: [],
    }),
  };
}

export const unavailableRunner: BenchmarkRunner = unavailableRunnerWith();

// ---------------------------------------------------------------------------
// The fixture runner
// ---------------------------------------------------------------------------

/**
 * A runner that returns an outcome it was handed.
 *
 * For testing arithmetic, invariants and validation — and for NOTHING else.
 * Its `evidenceClass` is fixed at `synthetic_fixture` and cannot be
 * overridden, so every record it produces is refused by `isBenchmarkEvidence`
 * and carries, in its own payload, a sentence saying its numbers were
 * authored.
 */
export function fixtureRunner(
  outcome: BenchmarkOutcome,
  options: { id?: string; note?: string } = {},
): BenchmarkRunner {
  return {
    id: options.id ?? "fixture",
    evidenceClass: "synthetic_fixture",
    syntheticNote:
      options.note ??
      "Authored outcome. These numbers were chosen by a fixture author to exercise the harness; they measure nothing and are not evidence about forecast accuracy at any sample size.",
    capabilities: { executesRealAgents: false, automaticSources: [] },
    execute: async () => outcome,
  };
}

/**
 * Build the MINIMUM measured outcome — the six required fields and nothing
 * else. Exported because it is the shape a human transcribing a first real
 * record actually produces, and having it in one place means the minimum is
 * demonstrated rather than described.
 */
export function minimumOutcome(values: {
  actualTotalTokens: number;
  actualAiCostUsd: number;
  actualActiveAgentHours: number;
  actualDurationHours: number;
  completedScopeFraction: number;
  source: BenchmarkMeasurementSource;
}): BenchmarkMeasuredOutcome {
  return { status: "measured", ...values };
}
