/**
 * TWO PROVIDERS, ONE COMPARABLE SHAPE, NO INVENTED EQUIVALENCE.
 *
 * The claim to earn here is narrow and easy to get wrong: that the same frozen
 * task can be measured through two providers and the numbers laid side by side
 * WITHOUT flattening categories that are not the same thing.
 *
 * The load-bearing fact is arithmetic. Anthropic's categories are disjoint and
 * sum to the total; OpenAI's details are subsets of input and output and do
 * not. Treating OpenAI's the way Anthropic's work inflates its total by its
 * cache hits and its reasoning tokens, silently, in the direction that makes
 * one provider look more expensive. Most of this file is that one mistake,
 * approached from several angles.
 *
 * NOTHING HERE CALLS OPENAI. The transport is injected, every response is a
 * fixture, and no credential is read.
 */
import { describe, expect, it, vi } from "vitest";

import {
  PROVIDER_TOKEN_COMPOSITION,
  ProviderTokenUsageSchema,
  executionsAreComparable,
  type ProviderExecution,
} from "@cba/contracts";

import {
  EMPTY_PRICING_SNAPSHOT,
  OPENAI_RUN_ID_METADATA_KEY,
  buildOpenAiRequest,
  collectOpenAiUsage,
  parseOpenAiResponse,
  priceUsage,
  sumUsage,
  type OpenAiTransport,
  type PricingSnapshot,
} from "./openai-usage";
import { anthropicTokenUsage, openAiTokenUsage, scaffoldDifferences } from "./provider-mapping";

const RUN_ID = "cba-ai-layer1--fixture-task--r1";
const MODEL = "gpt-5-codex";

/** A response as the Responses API returns one. Nested details on purpose. */
function openAiResponseFixture(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "resp_abc123",
    model: "gpt-5-codex-2026-05-01",
    metadata: { [OPENAI_RUN_ID_METADATA_KEY]: RUN_ID, cba_benchmark_role: "implementer" },
    usage: {
      input_tokens: 100_000,
      output_tokens: 12_000,
      total_tokens: 112_000,
      input_tokens_details: { cached_tokens: 80_000 },
      output_tokens_details: { reasoning_tokens: 9_000 },
    },
    ...overrides,
  };
}

const SNAPSHOT: PricingSnapshot = {
  snapshotId: "test-rates-2026-08",
  capturedAt: "2026-08-01",
  source: "fixture rates, invented for this test and used nowhere else",
  rates: [{ modelId: MODEL, inputPer1MUsd: 2, cachedInputPer1MUsd: 0.2, outputPer1MUsd: 10 }],
};

// ===========================================================================
// The arithmetic that must not be got wrong
// ===========================================================================

describe("token composition differs by provider, and the difference is arithmetic", () => {
  it("adds Anthropic's four disjoint categories into the total", () => {
    const usage = anthropicTokenUsage({
      uncachedInputTokens: 1_000,
      cacheCreationInputTokens: 50_000,
      cacheReadInputTokens: 900_000,
      outputTokens: 20_000,
    });
    expect(usage.composition).toBe("disjoint");
    expect(usage.billedInputTokens).toBe(951_000);
    expect(usage.totalTokens).toBe(971_000);
    expect(usage.cacheWriteTokens).toBe(50_000);
    // No reasoning figure exists on this side, and absent is not zero.
    expect(usage.reasoningTokens).toBeUndefined();
  });

  it("does NOT add OpenAI's nested details, because they are already inside the total", () => {
    const { usage } = openAiTokenUsage({
      input_tokens: 100_000,
      output_tokens: 12_000,
      input_tokens_details: { cached_tokens: 80_000 },
      output_tokens_details: { reasoning_tokens: 9_000 },
    });
    // The naive flattening would give 100k + 80k + 12k + 9k = 201,000.
    expect(usage.totalTokens).toBe(112_000);
    expect(usage.billedInputTokens).toBe(100_000);
    expect(usage.cachedInputReadTokens).toBe(80_000);
    expect(usage.uncachedInputTokens).toBe(20_000);
    expect(usage.reasoningTokens).toBe(9_000);
    // And no cache-write concept is invented for a provider that has none.
    expect(usage.cacheWriteTokens).toBeUndefined();
  });

  it("marks the nested categories as subsets so nothing downstream re-adds them", () => {
    const { usage } = openAiTokenUsage({
      input_tokens: 100_000,
      output_tokens: 12_000,
      input_tokens_details: { cached_tokens: 80_000 },
      output_tokens_details: { reasoning_tokens: 9_000 },
    });
    const byKey = Object.fromEntries(usage.rawCategories.map((row) => [row.providerKey, row]));
    expect(byKey["input_tokens_details.cached_tokens"].isSubsetOfAnother).toBe(true);
    expect(byKey["output_tokens_details.reasoning_tokens"].isSubsetOfAnother).toBe(true);
    expect(byKey.input_tokens.isSubsetOfAnother).toBe(false);
  });

  it("keeps every provider category verbatim, under the provider's own key", () => {
    const anthropic = anthropicTokenUsage({
      uncachedInputTokens: 1,
      cacheCreationInputTokens: 2,
      cacheReadInputTokens: 3,
      outputTokens: 4,
    });
    expect(anthropic.rawCategories.map((row) => row.providerKey)).toEqual([
      "input_tokens",
      "cache_creation_input_tokens",
      "cache_read_input_tokens",
      "output_tokens",
    ]);
  });

  it("states the asymmetries on every record rather than leaving them to be rediscovered", () => {
    const anthropic = anthropicTokenUsage({
      uncachedInputTokens: 1,
      cacheCreationInputTokens: 0,
      cacheReadInputTokens: 0,
      outputTokens: 1,
    });
    const { usage: openai } = openAiTokenUsage({ input_tokens: 1, output_tokens: 1 });
    expect(anthropic.comparabilityNotes.join(" ")).toContain("DISJOINT");
    expect(anthropic.comparabilityNotes.join(" ")).toContain("Anthropic-only");
    expect(openai.comparabilityNotes.join(" ")).toContain("NESTED");
    expect(openai.comparabilityNotes.join(" ")).toContain("OpenAI-only");
  });
});

describe("the contract refuses a conflated usage block", () => {
  const base = () =>
    JSON.parse(
      JSON.stringify(
        anthropicTokenUsage({
          uncachedInputTokens: 1_000,
          cacheCreationInputTokens: 50_000,
          cacheReadInputTokens: 900_000,
          outputTokens: 20_000,
        }),
      ),
    );

  it("rejects a composition rule that is not the provider's own", () => {
    expect(() =>
      ProviderTokenUsageSchema.parse({ ...base(), composition: "nested_details" }),
    ).toThrow(/property of the provider/);
  });

  it("rejects a reasoning figure on a provider that publishes none", () => {
    expect(() => ProviderTokenUsageSchema.parse({ ...base(), reasoningTokens: 5_000 })).toThrow(
      /billed inside output_tokens/,
    );
  });

  it("rejects a cache-write figure on a provider that does not bill one", () => {
    const { usage } = openAiTokenUsage({ input_tokens: 10, output_tokens: 10 });
    expect(() =>
      ProviderTokenUsageSchema.parse({ ...usage, cacheWriteTokens: 0 }),
    ).toThrow(/absent is the honest value/);
  });

  it("rejects a total that does not equal input plus output", () => {
    expect(() => ProviderTokenUsageSchema.parse({ ...base(), totalTokens: 1_000_000 })).toThrow(
      /does not equal totalTokens/,
    );
  });

  it("rejects a record that asserts equivalence by carrying no comparability notes", () => {
    expect(() => ProviderTokenUsageSchema.parse({ ...base(), comparabilityNotes: [] })).toThrow(
      /asserting an equivalence it has not checked/,
    );
  });

  it("pins each provider's composition rule in one place", () => {
    expect(PROVIDER_TOKEN_COMPOSITION.anthropic).toBe("disjoint");
    expect(PROVIDER_TOKEN_COMPOSITION.openai).toBe("nested_details");
  });
});

// ===========================================================================
// Requests, parsing, association
// ===========================================================================

describe("every controlled OpenAI request carries the run id", () => {
  it("puts it in metadata, where the model cannot rewrite it", () => {
    const request = buildOpenAiRequest({
      runId: RUN_ID,
      role: "implementer",
      model: MODEL,
      input: "do the task",
    });
    expect(request.body.metadata).toEqual({
      [OPENAI_RUN_ID_METADATA_KEY]: RUN_ID,
      cba_benchmark_role: "implementer",
    });
    expect(request.url).toBe("https://api.openai.com/v1/responses");
  });

  it("refuses to build a request that could not be associated", () => {
    expect(() =>
      buildOpenAiRequest({ runId: "  ", role: "implementer", model: MODEL, input: "x" }),
    ).toThrow(/charged to a run/);
  });

  it("carries no credential anywhere in the body", () => {
    const request = buildOpenAiRequest({
      runId: RUN_ID,
      role: "evaluator",
      model: MODEL,
      input: "judge it",
    });
    const body = JSON.stringify(request.body);
    expect(body.toLowerCase()).not.toContain("authorization");
    // The key SHAPE, not the two characters "sk-" — a run id like
    // `…-test-expansion--r1` contains those and is not a secret.
    expect(body).not.toMatch(/sk-[A-Za-z0-9_-]{8,}/);
  });
});

describe("parsing a response", () => {
  it("reads usage, ids and the echoed run id", () => {
    const parsed = parseOpenAiResponse(openAiResponseFixture(), {
      requestId: "req_1",
      requestedModel: MODEL,
    });
    expect(parsed.responseId).toBe("resp_abc123");
    expect(parsed.requestId).toBe("req_1");
    expect(parsed.resolvedModel).toBe("gpt-5-codex-2026-05-01");
    expect(parsed.echoedRunId).toBe(RUN_ID);
    expect(parsed.usage?.totalTokens).toBe(112_000);
    expect(parsed.problems).toEqual([]);
  });

  it("records a provider total that disagrees with its own parts rather than smoothing it", () => {
    const parsed = parseOpenAiResponse(
      openAiResponseFixture({
        usage: { input_tokens: 100, output_tokens: 10, total_tokens: 999 },
      }),
    );
    expect(parsed.problems.join(" ")).toContain("total_tokens 999");
    expect(parsed.usage?.totalTokens).toBe(110);
  });

  it("reports a missing usage block as absent, never as zero", () => {
    const parsed = parseOpenAiResponse(openAiResponseFixture({ usage: undefined }));
    expect(parsed.usage).toBeNull();
    expect(parsed.problems.join(" ")).toContain("consumed nothing");
  });
});

describe("the OpenAI ledger refuses what it cannot place", () => {
  const parse = (body: Record<string, unknown>) => parseOpenAiResponse(body);

  it("counts responses that echo this run", () => {
    const ledger = collectOpenAiUsage({
      runId: RUN_ID,
      modelId: MODEL,
      parsed: [parse(openAiResponseFixture()), parse(openAiResponseFixture())],
      snapshot: SNAPSHOT,
    });
    expect(ledger.completeness).toBe("complete");
    expect(ledger.contamination).toBe("clean");
    expect(ledger.requestCount).toBe(2);
    expect(ledger.totals?.totalTokens).toBe(224_000);
    expect(ledger.refusals).toEqual([]);
  });

  it("REFUSES a response echoing a different run", () => {
    const foreign = openAiResponseFixture({
      metadata: { [OPENAI_RUN_ID_METADATA_KEY]: "some-other-run" },
    });
    const ledger = collectOpenAiUsage({
      runId: RUN_ID,
      modelId: MODEL,
      parsed: [parse(openAiResponseFixture()), parse(foreign)],
      snapshot: SNAPSHOT,
    });
    expect(ledger.contamination).toBe("contaminated");
    expect(ledger.refusals.join(" ")).toContain("other than");
    expect(ledger.requestCount).toBe(1);
  });

  it("REFUSES a response carrying no run id at all", () => {
    const ledger = collectOpenAiUsage({
      runId: RUN_ID,
      modelId: MODEL,
      parsed: [parse(openAiResponseFixture({ metadata: {} }))],
      snapshot: SNAPSHOT,
    });
    expect(ledger.contamination).toBe("unknown");
    expect(ledger.refusals.join(" ")).toContain(OPENAI_RUN_ID_METADATA_KEY);
  });

  it("REFUSES when a request was issued and never read", () => {
    const ledger = collectOpenAiUsage({
      runId: RUN_ID,
      modelId: MODEL,
      parsed: [parse(openAiResponseFixture())],
      unparsedResponseCount: 2,
      snapshot: SNAPSHOT,
    });
    expect(ledger.completeness).toBe("incomplete");
    expect(ledger.refusals.join(" ")).toContain("issued and billed but never read");
  });

  it("REFUSES an empty ledger rather than reporting zero tokens", () => {
    const ledger = collectOpenAiUsage({ runId: RUN_ID, modelId: MODEL, parsed: [] });
    expect(ledger.completeness).toBe("unknown");
    expect(ledger.totals).toBeNull();
    expect(ledger.cost.amountUsd).toBeNull();
  });

  it("sums nested usage without ever re-adding the subsets", () => {
    const one = openAiTokenUsage({
      input_tokens: 100,
      output_tokens: 10,
      input_tokens_details: { cached_tokens: 60 },
    }).usage;
    const summed = sumUsage([one, one, one]);
    expect(summed.totalTokens).toBe(330);
    expect(summed.cachedInputReadTokens).toBe(180);
    expect(summed.billedInputTokens).toBe(300);
  });
});

// ===========================================================================
// Pricing
// ===========================================================================

describe("cost comes from a pinned snapshot or not at all", () => {
  const usage = openAiTokenUsage({
    input_tokens: 1_000_000,
    output_tokens: 100_000,
    input_tokens_details: { cached_tokens: 900_000 },
  }).usage;

  it("prices from the snapshot and names it on the record", () => {
    const cost = priceUsage(usage, SNAPSHOT, MODEL);
    // 100k uncached @ $2/M + 900k cached @ $0.20/M + 100k output @ $10/M
    expect(cost.amountUsd).toBeCloseTo(0.2 + 0.18 + 1, 6);
    expect(cost.basis).toBe("rate_snapshot");
    expect(cost.snapshotId).toBe("test-rates-2026-08");
    expect(cost.snapshotCapturedAt).toBe("2026-08-01");
  });

  it("refuses to price a model the snapshot does not cover", () => {
    const cost = priceUsage(usage, SNAPSHOT, "some-unlisted-model");
    expect(cost.amountUsd).toBeNull();
    expect(cost.basis).toBe("unpriced");
    expect(cost.notes?.join(" ")).toContain("a different model's price");
  });

  it("ships unpopulated rather than shipping invented prices", () => {
    expect(EMPTY_PRICING_SNAPSHOT.rates).toEqual([]);
    const cost = priceUsage(usage, EMPTY_PRICING_SNAPSHOT, MODEL);
    expect(cost.amountUsd).toBeNull();
    expect(cost.basis).toBe("unpriced");
  });

  it("labels a full-rate cache charge an UPPER BOUND instead of calling it measured", () => {
    const noCachedRate: PricingSnapshot = {
      ...SNAPSHOT,
      rates: [{ modelId: MODEL, inputPer1MUsd: 2, cachedInputPer1MUsd: null, outputPer1MUsd: 10 }],
    };
    const cost = priceUsage(usage, noCachedRate, MODEL);
    expect(cost.amountUsd).toBeCloseTo(2 + 1, 6);
    expect(cost.notes?.join(" ")).toContain("UPPER BOUND");
    expect(cost.notes?.join(" ")).toContain("real cost is lower");
  });
});

// ===========================================================================
// Dependency injection: the transport is never real in a test
// ===========================================================================

describe("the transport is injected, so no test can reach OpenAI", () => {
  it("parses a fixture handed back by a stub transport", async () => {
    const transport: OpenAiTransport = vi.fn(async (_request) => ({
      status: 200,
      body: openAiResponseFixture(),
      requestId: "req_stub",
    }));

    const request = buildOpenAiRequest({
      runId: RUN_ID,
      role: "implementer",
      model: MODEL,
      input: "do the task",
    });
    const response = await transport(request);
    const parsed = parseOpenAiResponse(response.body, { requestId: response.requestId });

    expect(transport).toHaveBeenCalledOnce();
    expect(parsed.echoedRunId).toBe(RUN_ID);
    expect(parsed.usage?.billedOutputTokens).toBe(12_000);
  });

  it("has no code path from this module to a socket", async () => {
    // The adapter cannot call anything: it takes a transport or it does
    // nothing. Asserted by there being no export that performs a request.
    const module = await import("./openai-usage");
    for (const [name, value] of Object.entries(module)) {
      if (typeof value !== "function") continue;
      expect(value.toString(), name).not.toMatch(/\bfetch\s*\(/);
    }
  });
});

// ===========================================================================
// Comparability
// ===========================================================================

describe("two executions may only be compared when they are of the same thing", () => {
  const execution = (overrides: Partial<ProviderExecution>): ProviderExecution =>
    ({
      runId: "r1",
      taskId: "task-a",
      repositoryId: "repo-a",
      startingCommitSha: "55b3ef16189c",
      repetitionIndex: 1,
      identity: {
        provider: "anthropic",
        modelId: "claude-sonnet-5",
        resolvedModelId: null,
        modelVersion: null,
        agentFramework: "claude-code",
        agentFrameworkVersion: "2.1.222",
      },
      usage: anthropicTokenUsage({
        uncachedInputTokens: 1,
        cacheCreationInputTokens: 0,
        cacheReadInputTokens: 0,
        outputTokens: 1,
      }),
      cost: { amountUsd: 1, basis: "provider_reported", snapshotId: null, snapshotCapturedAt: null },
      elapsedHours: 0.4,
      activeAgentHours: 0.4,
      acceptancePassed: true,
      completedScopeFraction: 1,
      evaluatorTaskCompleted: true,
      measuredRequestCount: 3,
      measurementSource: "direct_api_response",
      configurationDifferences: [],
      ...overrides,
    }) as ProviderExecution;

  it("accepts the same task at the same commit", () => {
    const verdict = executionsAreComparable(execution({}), execution({ runId: "r2" }));
    expect(verdict.comparable).toBe(true);
  });

  it("REFUSES two runs of the same task at different commits", () => {
    const verdict = executionsAreComparable(
      execution({}),
      execution({ startingCommitSha: "aaaaaaaaaaaa" }),
    );
    expect(verdict.comparable).toBe(false);
    expect(verdict.reasons.join(" ")).toContain("not a model difference");
  });

  it("names the tooling differences rather than claiming equivalence", () => {
    expect(scaffoldDifferences("anthropic")).toEqual([]);
    const openai = scaffoldDifferences("openai");
    expect(openai.join(" ")).toContain("Tooling is not identical");
    expect(openai.join(" ")).toContain("acceptance commands and scoring are identical");
  });
});
