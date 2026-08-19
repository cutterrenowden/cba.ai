/**
 * THE OPENAI ADAPTER — direct per-response measurement for a second provider.
 *
 * ===========================================================================
 * WHY A SECOND PROVIDER AT ALL
 * ===========================================================================
 *
 * One provider's numbers tell you what that provider did. They do not tell you
 * whether an ARCHITECT forecast describes agentic coding work, because a
 * forecast that happens to match Claude Code's token profile and nothing else
 * is fitted to a scaffold rather than to a task. Running the SAME frozen task
 * — same repository, same commit, same statement, same acceptance criteria,
 * same scoring — through a second provider is the cheapest available test of
 * that, and it is why every shape here is provider-neutral rather than
 * OpenAI-specific.
 *
 * ===========================================================================
 * THE SAME DISCIPLINE AS `direct-usage.ts`, BY A DIFFERENT MECHANISM
 * ===========================================================================
 *
 * Anthropic's CLI emits a stream whose assistant events carry `usage`, and a
 * session id ties them to the run. The OpenAI Responses API answers one request
 * at a time, so the association has to be carried on the request itself:
 * `metadata.cba_benchmark_run_id` goes out on EVERY controlled request and is
 * echoed back on the response. A response whose metadata does not name this run
 * is excluded from the ledger and named in a refusal — the same rule, and the
 * same refusal-rather-than-a-smaller-number outcome.
 *
 * ===========================================================================
 * NOTHING HERE OPENS A SOCKET
 * ===========================================================================
 *
 * The transport is an INJECTED function. This module builds requests, parses
 * responses and prices them; it cannot make a call, so every path through it —
 * including the failure paths — is exercised in the suite against fixtures,
 * with no key and no network. The real transport is one function in
 * `node-host.ts`, the only file in this directory allowed an effect.
 *
 * ===========================================================================
 * COST IS COMPUTED FROM A PINNED SNAPSHOT, OR NOT AT ALL
 * ===========================================================================
 *
 * The Responses API returns tokens, not money. Pricing them needs a rate card,
 * and a rate card changes without notice, so every priced figure names the
 * snapshot it came from. A model the snapshot does not cover is `unpriced` with
 * `amountUsd: null` — never a guess, and never today's rate applied to last
 * year's run.
 */
import {
  ProviderCostSchema,
  ProviderTokenUsageSchema,
  type ProviderCost,
  type ProviderTokenUsage,
} from "@cba/contracts";

import { openAiTokenUsage, type OpenAiUsageInput } from "./provider-mapping";

/** The metadata key every controlled request carries. */
export const OPENAI_RUN_ID_METADATA_KEY = "cba_benchmark_run_id";

/** The credential this adapter needs. The NAME is public; the value is not. */
export const OPENAI_API_KEY_ENV_VAR = "OPENAI_API_KEY";

export const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export interface OpenAiRequestOptions {
  /** The run every call is charged to. Required; see the module header. */
  runId: string;
  /** Which controlled session this is, so roles stay separable. */
  role: "implementer" | "evaluator";
  model: string;
  /** The instruction, verbatim from the frozen record. */
  input: string;
  maxOutputTokens?: number;
  /** Passed straight through. Never a credential — see `OpenAiTransport`. */
  extra?: Record<string, unknown>;
}

export interface OpenAiRequest {
  url: string;
  /** The JSON body. Contains no credential; the key goes in a header. */
  body: Record<string, unknown>;
}

/**
 * Build one controlled request.
 *
 * The run id goes in `metadata` rather than in the prompt: a prompt is
 * something the model can ignore, rewrite or summarise, and `metadata` comes
 * back on the response untouched. It is the only mechanism here that can tie a
 * billed response to the run that asked for it.
 */
export function buildOpenAiRequest(options: OpenAiRequestOptions): OpenAiRequest {
  if (options.runId.trim().length === 0) {
    throw new Error(
      "an OpenAI benchmark request was built with no run id. Every controlled call is charged to a run; a call nobody can associate is one the ledger has to refuse, so it is refused here instead of after it has been paid for.",
    );
  }
  return {
    url: OPENAI_RESPONSES_URL,
    body: {
      model: options.model,
      input: options.input,
      ...(options.maxOutputTokens !== undefined
        ? { max_output_tokens: options.maxOutputTokens }
        : {}),
      ...options.extra,
      metadata: {
        [OPENAI_RUN_ID_METADATA_KEY]: options.runId,
        cba_benchmark_role: options.role,
      },
    },
  };
}

/**
 * The injected transport.
 *
 * Takes a built request and returns the parsed JSON body plus the status. The
 * credential is read by the IMPLEMENTATION, at the call site, straight into a
 * header — it is not a parameter here and there is no field on this type it
 * could occupy.
 */
export type OpenAiTransport = (request: OpenAiRequest) => Promise<{
  status: number;
  /** The response body, already JSON-parsed. */
  body: unknown;
  /** The provider's request id header, when it sent one. */
  requestId: string | null;
}>;

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

/** One OpenAI response, reduced to what a ledger needs. */
export interface ParsedOpenAiResponse {
  /** The provider's id for this response. Null when absent. */
  responseId: string | null;
  requestId: string | null;
  /** The model the request asked for. */
  requestedModel: string | null;
  /** The model the provider says it served. Often a dated snapshot id. */
  resolvedModel: string | null;
  /** The run id echoed back in metadata. Null when the response carried none. */
  echoedRunId: string | null;
  echoedRole: string | null;
  usage: ProviderTokenUsage | null;
  /** Anything wrong with the response, named. Never a value. */
  problems: string[];
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readUsageBlock(value: unknown): OpenAiUsageInput | null {
  if (!value || typeof value !== "object") return null;
  const block = value as Record<string, unknown>;
  const input = block.input_tokens;
  const output = block.output_tokens;
  if (typeof input !== "number" || typeof output !== "number") return null;

  const inputDetails = block.input_tokens_details as Record<string, unknown> | undefined;
  const outputDetails = block.output_tokens_details as Record<string, unknown> | undefined;
  const cached = inputDetails?.cached_tokens;
  const reasoning = outputDetails?.reasoning_tokens;

  return {
    input_tokens: input,
    output_tokens: output,
    ...(typeof block.total_tokens === "number" ? { total_tokens: block.total_tokens } : {}),
    ...(typeof cached === "number" ? { input_tokens_details: { cached_tokens: cached } } : {}),
    ...(typeof reasoning === "number"
      ? { output_tokens_details: { reasoning_tokens: reasoning } }
      : {}),
  };
}

/**
 * Parse one response body.
 *
 * Tolerant about shape, strict about absence — the same rule the Anthropic
 * parser follows. A response with no usage block yields `usage: null` and a
 * problem, never a row of zeroes: a zero here reads as a call that consumed
 * nothing, and the whole point of a per-response ledger is that such a call
 * would be a hole in it.
 */
export function parseOpenAiResponse(
  body: unknown,
  options: { requestId?: string | null; requestedModel?: string | null } = {},
): ParsedOpenAiResponse {
  const problems: string[] = [];
  const payload = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const metadata = (payload.metadata ?? {}) as Record<string, unknown>;

  const usageInput = readUsageBlock(payload.usage);
  let usage: ProviderTokenUsage | null = null;
  if (usageInput === null) {
    problems.push(
      "the response carried no usable usage block. Recorded as absent rather than as zero, because a zero would read as a call that consumed nothing.",
    );
  } else {
    const mapped = openAiTokenUsage(usageInput);
    problems.push(...mapped.problems);
    try {
      usage = ProviderTokenUsageSchema.parse(mapped.usage);
    } catch (error) {
      problems.push(`the mapped usage did not satisfy the contract: ${(error as Error).message}`);
    }
  }

  return {
    responseId: str(payload.id),
    requestId: options.requestId ?? null,
    requestedModel: options.requestedModel ?? null,
    resolvedModel: str(payload.model),
    echoedRunId: str(metadata[OPENAI_RUN_ID_METADATA_KEY]),
    echoedRole: str(metadata.cba_benchmark_role),
    usage,
    problems,
  };
}

// ---------------------------------------------------------------------------
// Pricing
// ---------------------------------------------------------------------------

export interface ModelRate {
  modelId: string;
  inputPer1MUsd: number;
  /** Null when the snapshot's source does not publish a cached-input rate. */
  cachedInputPer1MUsd: number | null;
  outputPer1MUsd: number;
}

/**
 * A pinned rate card.
 *
 * `snapshotId` and `capturedAt` travel onto every priced record. A cost figure
 * whose rate card is unknown cannot be reproduced, and re-deriving it later
 * would silently apply today's prices to last year's run.
 */
export interface PricingSnapshot {
  snapshotId: string;
  capturedAt: string;
  source: string;
  rates: ModelRate[];
}

/**
 * The snapshot used when nobody supplied one.
 *
 * EMPTY on purpose. Shipping plausible numbers here would put invented prices
 * on measured records, and an invented price is indistinguishable from a real
 * one three files downstream. An empty rate card prices nothing and says so.
 */
export const EMPTY_PRICING_SNAPSHOT: PricingSnapshot = {
  snapshotId: "unpopulated",
  capturedAt: "1970-01-01",
  source:
    "No rate card has been supplied. Pass a snapshot built from a source you trust; nothing here invents a price.",
  rates: [],
};

/** Normalise `openai/gpt-x` and `gpt-x` to the same lookup key. */
function rateKey(modelId: string): string {
  return modelId.trim().toLowerCase().replace(/^[a-z0-9-]+\//, "");
}

export function findRate(snapshot: PricingSnapshot, modelId: string): ModelRate | null {
  const wanted = rateKey(modelId);
  return snapshot.rates.find((rate) => rateKey(rate.modelId) === wanted) ?? null;
}

/**
 * Price a usage block against a snapshot.
 *
 * Two honesty rules are enforced rather than documented:
 *
 *   A model the snapshot does not cover is `unpriced` with a null amount. It is
 *   not priced at a neighbouring model's rate.
 *
 *   Cached input tokens billed at the FULL input rate — which is what happens
 *   when the snapshot's source publishes no cached rate — produce an UPPER
 *   BOUND, and the note says so. Silently applying the full rate would report
 *   a number higher than the invoice and call it measured.
 */
export function priceUsage(usage: ProviderTokenUsage, snapshot: PricingSnapshot, modelId: string): ProviderCost {
  const rate = findRate(snapshot, modelId);
  if (rate === null) {
    return ProviderCostSchema.parse({
      amountUsd: null,
      basis: "unpriced",
      snapshotId: null,
      snapshotCapturedAt: null,
      notes: [
        `Snapshot "${snapshot.snapshotId}" carries no rate for "${modelId}", so this execution has no cost figure. Nothing was substituted; a neighbouring model's rate is a different model's price.`,
      ],
    });
  }

  const notes: string[] = [];
  const cached = usage.cachedInputReadTokens ?? 0;
  const uncached = usage.billedInputTokens - cached;

  let inputCost: number;
  if (rate.cachedInputPer1MUsd === null && cached > 0) {
    inputCost = (usage.billedInputTokens / 1_000_000) * rate.inputPer1MUsd;
    notes.push(
      `UPPER BOUND: ${cached.toLocaleString("en-US")} cached input token(s) were billed at the full input rate, because snapshot "${snapshot.snapshotId}" publishes no cached-input rate. Providers discount cache reads heavily, so the real cost is lower than this figure.`,
    );
  } else {
    inputCost =
      (uncached / 1_000_000) * rate.inputPer1MUsd +
      (cached / 1_000_000) * (rate.cachedInputPer1MUsd ?? rate.inputPer1MUsd);
  }

  const outputCost = (usage.billedOutputTokens / 1_000_000) * rate.outputPer1MUsd;
  notes.push(
    `Computed from snapshot "${snapshot.snapshotId}" captured ${snapshot.capturedAt} (${snapshot.source}). A rate multiplication, not an invoice.`,
  );

  return ProviderCostSchema.parse({
    amountUsd: round6(inputCost + outputCost),
    basis: "rate_snapshot",
    snapshotId: snapshot.snapshotId,
    snapshotCapturedAt: snapshot.capturedAt,
    notes,
  });
}

// ---------------------------------------------------------------------------
// The ledger
// ---------------------------------------------------------------------------

export interface OpenAiLedger {
  runId: string;
  /** One entry per response that could be associated with this run. */
  responses: Array<{
    responseId: string | null;
    requestId: string | null;
    resolvedModel: string | null;
    usage: ProviderTokenUsage;
  }>;
  /** Summed across the associated responses. */
  totals: ProviderTokenUsage | null;
  cost: ProviderCost;
  requestCount: number;
  completeness: "complete" | "incomplete" | "unknown";
  contamination: "clean" | "contaminated" | "unknown";
  refusals: string[];
  notes: string[];
}

/**
 * Fold parsed responses into one ledger for the run.
 *
 * The association check is the point. A response that echoed a different run
 * id, or none at all, is EXCLUDED from the totals and named in a refusal —
 * exactly as a foreign session id is on the Anthropic side. Two adapters, two
 * mechanisms, one rule: a call this harness cannot place does not get counted.
 */
export function collectOpenAiUsage(options: {
  runId: string;
  modelId: string;
  parsed: ParsedOpenAiResponse[];
  /** Responses the caller issued but could not parse at all. */
  unparsedResponseCount?: number;
  snapshot?: PricingSnapshot;
}): OpenAiLedger {
  const snapshot = options.snapshot ?? EMPTY_PRICING_SNAPSHOT;
  const refusals: string[] = [];
  const notes: string[] = [];
  const kept: OpenAiLedger["responses"] = [];

  let foreign = 0;
  let unassociated = 0;
  let withoutUsage = 0;

  for (const response of options.parsed) {
    if (response.usage === null) {
      withoutUsage += 1;
      continue;
    }
    if (response.echoedRunId === null) {
      unassociated += 1;
      continue;
    }
    if (response.echoedRunId !== options.runId) {
      foreign += 1;
      continue;
    }
    kept.push({
      responseId: response.responseId,
      requestId: response.requestId,
      resolvedModel: response.resolvedModel,
      usage: response.usage,
    });
  }

  let completeness: OpenAiLedger["completeness"] = "complete";
  let contamination: OpenAiLedger["contamination"] = "clean";

  if (foreign > 0) {
    contamination = "contaminated";
    refusals.push(
      `${foreign} response(s) echoed a benchmark run id other than "${options.runId}". They were not counted, and they were not dropped quietly: a billed response this harness cannot place is the thing a per-response ledger exists to notice.`,
    );
  }
  if (unassociated > 0) {
    contamination = contamination === "contaminated" ? "contaminated" : "unknown";
    refusals.push(
      `${unassociated} response(s) carried no ${OPENAI_RUN_ID_METADATA_KEY} in their metadata, so they cannot be associated with this run. They were not counted.`,
    );
  }
  if (withoutUsage > 0) {
    completeness = "incomplete";
    refusals.push(
      `${withoutUsage} response(s) reported no usage. Whatever they cost is missing from this ledger, so its total is a floor rather than a measurement.`,
    );
  }
  const unparsed = options.unparsedResponseCount ?? 0;
  if (unparsed > 0) {
    completeness = "incomplete";
    refusals.push(
      `${unparsed} response(s) could not be parsed at all. A request that was issued and billed but never read is a hole in the ledger, counted here rather than assumed empty.`,
    );
  }
  if (kept.length === 0 && refusals.length === 0) {
    completeness = "unknown";
    refusals.push(
      "no response carried usage that could be associated with this run. Recorded as unmeasured rather than as zero.",
    );
  }

  const totals = kept.length > 0 ? sumUsage(kept.map((row) => row.usage)) : null;
  const cost =
    totals === null
      ? ProviderCostSchema.parse({
          amountUsd: null,
          basis: "unpriced",
          snapshotId: null,
          snapshotCapturedAt: null,
          notes: ["No associated usage, so there is nothing to price."],
        })
      : priceUsage(totals, snapshot, options.modelId);

  notes.push(
    `Counted from the usage block of each individual OpenAI response, associated by ${OPENAI_RUN_ID_METADATA_KEY} in request metadata rather than by a time window.`,
  );

  return {
    runId: options.runId,
    responses: kept,
    totals,
    cost,
    requestCount: kept.length,
    completeness,
    contamination,
    refusals: refusals.slice(0, 20),
    notes,
  };
}

/** Add usage blocks under their shared composition rule. */
export function sumUsage(blocks: ProviderTokenUsage[]): ProviderTokenUsage {
  const first = blocks[0];
  const sum = (pick: (u: ProviderTokenUsage) => number | undefined): number | undefined => {
    // A detail present on some responses and absent on others cannot be summed
    // into a figure describing all of them, so it is dropped rather than
    // silently treated as zero where it was missing.
    if (blocks.some((block) => pick(block) === undefined)) return undefined;
    return blocks.reduce((total, block) => total + (pick(block) ?? 0), 0);
  };

  return ProviderTokenUsageSchema.parse({
    provider: first.provider,
    composition: first.composition,
    billedInputTokens: blocks.reduce((a, b) => a + b.billedInputTokens, 0),
    billedOutputTokens: blocks.reduce((a, b) => a + b.billedOutputTokens, 0),
    totalTokens: blocks.reduce((a, b) => a + b.totalTokens, 0),
    ...(sum((u) => u.uncachedInputTokens) !== undefined
      ? { uncachedInputTokens: sum((u) => u.uncachedInputTokens) }
      : {}),
    ...(sum((u) => u.cachedInputReadTokens) !== undefined
      ? { cachedInputReadTokens: sum((u) => u.cachedInputReadTokens) }
      : {}),
    ...(sum((u) => u.cacheWriteTokens) !== undefined
      ? { cacheWriteTokens: sum((u) => u.cacheWriteTokens) }
      : {}),
    ...(sum((u) => u.reasoningTokens) !== undefined
      ? { reasoningTokens: sum((u) => u.reasoningTokens) }
      : {}),
    rawCategories: [],
    comparabilityNotes: first.comparabilityNotes,
  });
}

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
