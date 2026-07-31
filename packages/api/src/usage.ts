/**
 * Per-organization LLM usage metering, limits, and analysis caching.
 *
 * Guarantees (tested):
 * - Limits are checked BEFORE any provider call.
 * - Actual usage is recorded AFTER the call completes.
 * - Failed provider calls never consume the included quota (quota sums
 *   success=true events only).
 * - Cache hits are never billed as new LLM calls (no usage event, no
 *   provider call).
 */
import { createHash } from "node:crypto";

import { PROMPT_VERSION, type CompleteRequest, type CompleteResult, type LlmClient } from "@cba/ai";
import { isUniqueConstraintViolation, prisma } from "@cba/db";
import { findModel, loadPricingTable, type PricingResult } from "@cba/pricing";
import type { ZodTypeAny } from "zod";

export interface UsagePolicyView {
  monthlyIncludedUsd: number;
  hardCapUsd: number;
  ratePerMinute: number;
  overagesEnabled: boolean;
}

export const DEFAULT_USAGE_POLICY: UsagePolicyView = {
  monthlyIncludedUsd: 50,
  hardCapUsd: 100,
  // One pasted backlog costs 1 normalizer + 1 profiler call per item inside
  // a single request; at 10/min any >=10-item backlog failed wholesale after
  // paying for the calls already made. 30/min still stops runaway loops
  // (spend is separately capped) without failing ordinary pilot backlogs.
  // 120/min: profiling now runs ~5 concurrent calls (rescue RC3); at 30 a
  // 40-item backlog tripped the org limit mid-analysis and died half-paid.
  ratePerMinute: 120,
  overagesEnabled: false,
};

/**
 * Fallback per-1M-token rates when the pricing snapshot has no entry for
 * the active model. Conservative (over-estimates cost, under-consumes cap
 * headroom slowly) and surfaced as an assumption, never silent.
 */
export const FALLBACK_RATES_PER_1M = { input: 5, output: 25 };

export class UsageLimitExceededError extends Error {
  constructor(
    message: string,
    readonly kind: "hard_cap" | "included_limit",
    readonly overagesEnabled: boolean,
  ) {
    super(message);
    this.name = "UsageLimitExceededError";
  }
}

export class UsageRateLimitedError extends Error {
  constructor(message: string, readonly retryAfterSeconds: number) {
    super(message);
    this.name = "UsageRateLimitedError";
  }
}

/** Pure allowance decision, unit-testable without a database. */
export function evaluateAllowance(input: {
  policy: UsagePolicyView;
  monthToDateSuccessfulCostUsd: number;
  callsInLastMinute: number;
}): void {
  const { policy, monthToDateSuccessfulCostUsd, callsInLastMinute } = input;

  if (callsInLastMinute >= policy.ratePerMinute) {
    throw new UsageRateLimitedError(
      `Organization rate limit of ${policy.ratePerMinute} LLM calls/minute reached.`,
      30,
    );
  }
  if (monthToDateSuccessfulCostUsd >= policy.hardCapUsd) {
    throw new UsageLimitExceededError(
      `Hard spending cap of $${policy.hardCapUsd} reached for this month.`,
      "hard_cap",
      policy.overagesEnabled,
    );
  }
  if (
    monthToDateSuccessfulCostUsd >= policy.monthlyIncludedUsd &&
    !policy.overagesEnabled
  ) {
    throw new UsageLimitExceededError(
      `Monthly included AI usage of $${policy.monthlyIncludedUsd} is exhausted and overages are not enabled.`,
      "included_limit",
      false,
    );
  }
}

/** Pure cost computation from token usage and the pricing table. */
export function computeCallCostUsd(
  usage: { inputTokens: number; outputTokens: number },
  modelId: string,
  pricing: PricingResult,
): { costUsd: number; usedFallbackRates: boolean } {
  const model = matchPricingModel(pricing, modelId);
  const inputRate = model?.inputPer1M ?? FALLBACK_RATES_PER_1M.input;
  const outputRate = model?.outputPer1M ?? FALLBACK_RATES_PER_1M.output;
  const costUsd =
    (usage.inputTokens / 1_000_000) * inputRate +
    (usage.outputTokens / 1_000_000) * outputRate;
  return {
    costUsd: Math.round(costUsd * 1e6) / 1e6,
    usedFallbackRates: model === null,
  };
}

/**
 * Provider model ids (e.g. "claude-sonnet-4-5") differ from pricing-table
 * ids (e.g. "anthropic/claude-sonnet-4.5"). Match exact id first, then a
 * normalized suffix match.
 */
export function matchPricingModel(pricing: PricingResult, modelId: string) {
  const exact = findModel(pricing, modelId);
  if (exact) return exact;
  if (!pricing.available) return null;
  const normalized = normalizeModelId(modelId);
  return (
    pricing.models.find((m) => normalizeModelId(m.id.split("/").pop() ?? m.id) === normalized) ?? null
  );
}

function normalizeModelId(id: string): string {
  return id.toLowerCase().replace(/[.\-_]/g, "");
}

export interface CacheKeyInput {
  agentName: string;
  system: string;
  user: string;
  /** Active model id: a model change must never serve another model's cached output. */
  model: string;
  provider: string;
  promptVersion: string;
}

export function inputHashFor(input: CacheKeyInput): string {
  return createHash("sha256")
    .update(
      JSON.stringify([
        input.agentName,
        input.system,
        input.user,
        input.model,
        input.provider,
        input.promptVersion,
      ]),
    )
    .digest("hex");
}

function monthStart(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

async function loadPolicy(companyId: string): Promise<UsagePolicyView> {
  const row = await prisma.usagePolicy.findUnique({ where: { companyId } });
  return row ?? DEFAULT_USAGE_POLICY;
}

async function monthToDateSuccessfulCostUsd(companyId: string, now: Date): Promise<number> {
  const aggregate = await prisma.llmUsageEvent.aggregate({
    where: { companyId, success: true, createdAt: { gte: monthStart(now) } },
    _sum: { costUsd: true },
  });
  return aggregate._sum.costUsd ?? 0;
}

async function callsInLastMinute(companyId: string, now: Date): Promise<number> {
  return prisma.llmUsageEvent.count({
    where: { companyId, createdAt: { gte: new Date(now.getTime() - 60_000) } },
  });
}

/** DB-backed pre-call check. Throws typed errors mapped to 429 upstream. */
export async function checkUsageAllowance(companyId: string, now = new Date()): Promise<void> {
  const [policy, spent, recentCalls] = await Promise.all([
    loadPolicy(companyId),
    monthToDateSuccessfulCostUsd(companyId, now),
    callsInLastMinute(companyId, now),
  ]);
  evaluateAllowance({
    policy,
    monthToDateSuccessfulCostUsd: spent,
    callsInLastMinute: recentCalls,
  });
}

export interface MeteredCompleteInput<S extends ZodTypeAny> {
  companyId: string;
  agentName: string;
  client: LlmClient;
  request: CompleteRequest<S>;
  analysisId?: string;
  /** Prompt-template version for cache keying; defaults to the planning prompt version. */
  promptVersion?: string;
  /** Injected in tests; defaults to the repo snapshot. */
  pricing?: PricingResult;
  now?: Date;
}

export interface MeteredCompleteResult<S extends ZodTypeAny> {
  result: CompleteResult<S>;
  cached: boolean;
  costUsd: number;
}

/**
 * The only sanctioned path from services to the LLM client: cache lookup →
 * pre-call limit check → provider call → usage recording (+ cache store).
 */
export async function meteredComplete<S extends ZodTypeAny>(
  input: MeteredCompleteInput<S>,
): Promise<MeteredCompleteResult<S>> {
  const { companyId, agentName, client, request } = input;
  const now = input.now ?? new Date();
  const hash = inputHashFor({
    agentName,
    system: request.system,
    user: request.user,
    model: client.config.model,
    provider: client.config.provider,
    promptVersion: input.promptVersion ?? PROMPT_VERSION,
  });

  const cachedRow = await prisma.llmAnalysisCache.findUnique({
    where: { companyId_agentName_inputHash: { companyId, agentName, inputHash: hash } },
  });
  if (cachedRow) {
    const parsed = request.schema.parse(cachedRow.outputJson);
    return {
      cached: true,
      costUsd: 0,
      result: {
        parsed,
        raw: JSON.stringify(cachedRow.outputJson),
        usage: { inputTokens: 0, outputTokens: 0 },
        model: cachedRow.model,
        provider: cachedRow.provider,
      },
    };
  }

  await checkUsageAllowance(companyId, now);

  const pricing = input.pricing ?? loadPricingTable();

  let result: CompleteResult<S>;
  try {
    result = await client.complete(request);
  } catch (err) {
    // Record the failure for observability. success=false rows are excluded
    // from quota sums, so failed calls never consume included quota.
    await prisma.llmUsageEvent.create({
      data: {
        companyId,
        analysisId: input.analysisId,
        agentName,
        model: client.config.model,
        provider: client.config.provider,
        inputTokens: 0,
        outputTokens: 0,
        costUsd: 0,
        success: false,
      },
    });
    throw err;
  }

  const { costUsd } = computeCallCostUsd(result.usage, result.model, pricing);

  await prisma.llmUsageEvent.create({
    data: {
      companyId,
      analysisId: input.analysisId,
      agentName,
      model: result.model,
      provider: result.provider,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      costUsd,
      success: true,
    },
  });

  try {
    await prisma.llmAnalysisCache.upsert({
      where: { companyId_agentName_inputHash: { companyId, agentName, inputHash: hash } },
      create: {
        companyId,
        agentName,
        inputHash: hash,
        model: result.model,
        provider: result.provider,
        outputJson: result.parsed as object,
      },
      update: {},
    });
  } catch (err) {
    // Two identical concurrent calls can both miss the cache and race this
    // upsert; the loser's P2002 means an identical row already landed. The
    // caller still has a valid provider result — surfacing a 500 for a
    // successful call was the defect, not the race itself.
    if (!isUniqueConstraintViolation(err)) throw err;
  }

  return { cached: false, costUsd, result };
}

export interface UsageSummary {
  policy: UsagePolicyView;
  monthToDateSuccessfulCostUsd: number;
  remainingIncludedUsd: number;
  successfulCalls: number;
  failedCalls: number;
}

export async function getUsageSummary(companyId: string, now = new Date()): Promise<UsageSummary> {
  const [policy, spent, successfulCalls, failedCalls] = await Promise.all([
    loadPolicy(companyId),
    monthToDateSuccessfulCostUsd(companyId, now),
    prisma.llmUsageEvent.count({
      where: { companyId, success: true, createdAt: { gte: monthStart(now) } },
    }),
    prisma.llmUsageEvent.count({
      where: { companyId, success: false, createdAt: { gte: monthStart(now) } },
    }),
  ]);
  return {
    policy,
    monthToDateSuccessfulCostUsd: spent,
    remainingIncludedUsd: Math.max(0, policy.monthlyIncludedUsd - spent),
    successfulCalls,
    failedCalls,
  };
}
