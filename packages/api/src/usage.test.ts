import type { PricingResult } from "@cba/pricing";
import { describe, expect, it } from "vitest";

import {
  computeCallCostUsd,
  DEFAULT_USAGE_POLICY,
  evaluateAllowance,
  FALLBACK_RATES_PER_1M,
  inputHashFor,
  matchPricingModel,
  UsageLimitExceededError,
  UsageRateLimitedError,
} from "./usage.js";

const pricing: PricingResult = {
  available: true,
  fetchedAt: "2026-07-10T00:00:00Z",
  source: "test",
  staleAfterDays: 14,
  isStale: false,
  models: [
    {
      id: "anthropic/claude-sonnet-4.5",
      name: "Claude Sonnet 4.5",
      provider: "Anthropic",
      inputPer1M: 3,
      outputPer1M: 15,
      contextLength: 1_000_000,
    },
  ],
};

describe("evaluateAllowance", () => {
  const policy = { ...DEFAULT_USAGE_POLICY };

  it("allows calls under all limits", () => {
    expect(() =>
      evaluateAllowance({ policy, monthToDateSuccessfulCostUsd: 10, callsInLastMinute: 2 }),
    ).not.toThrow();
  });

  it("blocks at the hard cap regardless of overages", () => {
    expect(() =>
      evaluateAllowance({
        policy: { ...policy, overagesEnabled: true },
        monthToDateSuccessfulCostUsd: policy.hardCapUsd,
        callsInLastMinute: 0,
      }),
    ).toThrow(UsageLimitExceededError);
  });

  it("blocks past the included limit when overages are disabled", () => {
    const error = captureError(() =>
      evaluateAllowance({
        policy,
        monthToDateSuccessfulCostUsd: policy.monthlyIncludedUsd,
        callsInLastMinute: 0,
      }),
    );
    expect(error).toBeInstanceOf(UsageLimitExceededError);
    expect((error as UsageLimitExceededError).kind).toBe("included_limit");
  });

  it("allows past the included limit when overages are enabled", () => {
    expect(() =>
      evaluateAllowance({
        policy: { ...policy, overagesEnabled: true },
        monthToDateSuccessfulCostUsd: policy.monthlyIncludedUsd + 5,
        callsInLastMinute: 0,
      }),
    ).not.toThrow();
  });

  it("rate-limits per minute before any spend check", () => {
    expect(() =>
      evaluateAllowance({
        policy,
        monthToDateSuccessfulCostUsd: 0,
        callsInLastMinute: policy.ratePerMinute,
      }),
    ).toThrow(UsageRateLimitedError);
  });
});

describe("computeCallCostUsd", () => {
  it("prices from the pricing table when the model matches", () => {
    const { costUsd, usedFallbackRates } = computeCallCostUsd(
      { inputTokens: 1_000_000, outputTokens: 1_000_000 },
      "anthropic/claude-sonnet-4.5",
      pricing,
    );
    expect(costUsd).toBe(18);
    expect(usedFallbackRates).toBe(false);
  });

  it("suffix-matches provider model ids against pricing ids", () => {
    const model = matchPricingModel(pricing, "claude-sonnet-4-5");
    expect(model?.id).toBe("anthropic/claude-sonnet-4.5");
  });

  it("falls back to conservative rates when pricing is unavailable", () => {
    const { costUsd, usedFallbackRates } = computeCallCostUsd(
      { inputTokens: 1_000_000, outputTokens: 0 },
      "claude-sonnet-4-5",
      { available: false, reason: "gone" },
    );
    expect(costUsd).toBe(FALLBACK_RATES_PER_1M.input);
    expect(usedFallbackRates).toBe(true);
  });
});

describe("inputHashFor", () => {
  it("is stable for identical inputs and differs across agents", () => {
    expect(inputHashFor("a", "s", "u")).toBe(inputHashFor("a", "s", "u"));
    expect(inputHashFor("a", "s", "u")).not.toBe(inputHashFor("b", "s", "u"));
  });
});

function captureError(fn: () => void): unknown {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}
