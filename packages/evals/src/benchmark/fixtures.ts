/**
 * SYNTHETIC FIXTURES FOR THE BENCHMARK HARNESS.
 *
 * ===========================================================================
 * EVERY NUMBER IN THIS FILE WAS CHOSEN BY HAND.
 * ===========================================================================
 *
 * Nothing here was measured. Nothing here may be presented as evidence about
 * how accurate ARCHITECT's AI-cost forecasts are, at any sample size, in any
 * report, however many of these records accumulate.
 *
 * That is not merely stated — it is STRUCTURAL. Every record built from these
 * fixtures goes through `fixtureRunner`, whose `evidenceClass` is fixed at
 * `synthetic_fixture`; `isBenchmarkEvidence` returns false for all of them;
 * and the store's coverage counts ignore them entirely. A reader who never
 * opens this file still cannot mistake its output for a measurement.
 *
 * What these fixtures are FOR: exercising arithmetic (does the token
 * breakdown reconcile), invariants (does a repeated run stay comparable),
 * and validation (does the record refuse a source claim with no data behind
 * it). Those are properties of the code, and synthetic data tests them
 * perfectly well.
 */
import type { ProviderUsageExportFixture } from "@cba/contracts";
import type { AiModelPricing } from "@cba/core";

import type { BenchmarkAgentConfigInput } from "./manifest";

/**
 * A commit sha that is valid hex and obviously not real. Fixtures need a
 * pinned sha (the manifest builder refuses an unpinned one) and must not
 * carry something that looks like a genuine commit.
 */
export const FIXTURE_COMMIT_SHA = "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef";

/** Fixed timestamps. Nothing in this directory reads a clock. */
export const FIXTURE_TIMESTAMPS = {
  capturedAt: "2026-08-04T09:00:00Z",
  recordedAt: "2026-08-04T18:00:00Z",
  createdAt: "2026-08-04T08:00:00Z",
  windowFrom: "2026-08-04",
  windowTo: "2026-08-05",
} as const;

/**
 * Public list rates, not negotiated rates, and used ONLY by fixtures. A real
 * forecast must be given the rates its operator is actually billed at —
 * `forecastForManifest` requires pricing and has no default for exactly this
 * reason.
 */
export const FIXTURE_PRICING: AiModelPricing = { inputPer1M: 3, outputPer1M: 15 };

export const FIXTURE_AGENT_CONFIG: BenchmarkAgentConfigInput = {
  agentId: "fixture-agent",
  agentVersion: "0.0.0-fixture",
  modelId: "fixture-model",
  maxConcurrentAgents: 2,
  toolsEnabled: ["read", "edit", "bash", "grep"],
  promptCachingEnabled: true,
  extendedThinking: false,
};

export const FIXTURE_STRATEGY = {
  templateId: "ai_heavy",
  plannedAgents: 2,
  plannedDurationDays: 2,
  plannedRepetitions: 3,
  humanInLoop: false,
  reviewPolicy: "tests_only" as const,
  environment: "local_container" as const,
};

/**
 * A provider usage export in the shape a billing console produces.
 *
 * It carries the attribution columns real exports carry (`workspace_id`,
 * `api_key_name`) precisely so a test can prove the ingester DROPS them, and
 * it deliberately includes a row OUTSIDE the run window so a test can prove
 * the window is applied — attributing a whole month's workspace usage to one
 * benchmark task is the easiest way to manufacture a spectacular and entirely
 * false accuracy result.
 */
export const FIXTURE_USAGE_EXPORT: ProviderUsageExportFixture = {
  schemaVersion: "1.0.0",
  fixtureNote:
    "SYNTHETIC provider usage export. Hand-authored to exercise ingestion. No live provider integration exists in this repository and these figures measure nothing.",
  export: {
    provider: "anthropic",
    kind: "usage_report_daily",
    generated_at: "2026-08-06T00:00:00Z",
    days: [
      {
        date: "2026-08-04",
        model: "fixture-model",
        workspace_id: "ws-should-be-dropped",
        api_key_name: "key-should-be-dropped",
        uncached_input_tokens: 1_200_000,
        cache_read_input_tokens: 4_800_000,
        cache_creation_input_tokens: 600_000,
        output_tokens: 300_000,
        estimated_cost_usd: 12.5,
      },
      {
        date: "2026-08-05",
        model: "fixture-model",
        workspace_id: "ws-should-be-dropped",
        api_key_name: "key-should-be-dropped",
        uncached_input_tokens: 800_000,
        cache_read_input_tokens: 3_200_000,
        cache_creation_input_tokens: 400_000,
        output_tokens: 200_000,
        estimated_cost_usd: 8.3,
      },
      {
        date: "2026-08-05",
        model: "fixture-model-small",
        uncached_input_tokens: 100_000,
        cache_read_input_tokens: 0,
        cache_creation_input_tokens: 0,
        output_tokens: 20_000,
        estimated_cost_usd: 0.6,
      },
      {
        // OUTSIDE the run window. Must be dropped, and must be REPORTED as
        // dropped, so a mis-set window is visible rather than silent.
        date: "2026-08-11",
        model: "fixture-model",
        uncached_input_tokens: 9_000_000,
        cache_read_input_tokens: 9_000_000,
        cache_creation_input_tokens: 9_000_000,
        output_tokens: 9_000_000,
        estimated_cost_usd: 999,
      },
    ],
  },
};
