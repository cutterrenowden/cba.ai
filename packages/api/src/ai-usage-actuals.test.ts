/**
 * Pure tests: provider-export FIXTURE parsing (aggregation, privacy
 * dropping, partial-column honesty), write-side validation of AI-usage
 * actuals, and the tolerant read view with derived tokensPerAgentHour.
 */
import {
  AiUsageActualsRecordSchema,
  loadFixture,
  OutcomeInputSchema,
  type ProviderUsageExportFixture,
} from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { parseProviderUsageExport, toAiUsageActualsView } from "./ai-usage-actuals";

describe("parseProviderUsageExport", () => {
  it("aggregates the full anthropic fixture to exact workspace-level totals", () => {
    const fixture = loadFixture<ProviderUsageExportFixture>("provider-usage-export-anthropic");
    const actuals = parseProviderUsageExport(fixture);

    expect(actuals.source).toBe("provider_export_fixture");
    expect(actuals.periodCovered).toEqual({ from: "2026-07-06", to: "2026-07-17" });
    expect(actuals.tokensByType).toEqual({
      uncachedInput: 9_300_000,
      cachedRead: 62_400_000,
      cacheWrite: 7_690_000,
      output: 3_580_000,
    });
    expect(actuals.totalTokens).toBe(82_970_000);
    expect(actuals.providerSpendUsd).toBe(127);
    // An export cannot know these; they must stay absent, not zero.
    expect(actuals.agentHours).toBeUndefined();
    expect(actuals.loops).toBeUndefined();
    expect(actuals.retriesObserved).toBeUndefined();
    expect(actuals.notes).toMatch(/SYNTHETIC/);
    expect(actuals.notes).toMatch(/No live provider ingestion/);
  });

  it("drops attribution columns — nothing key- or workspace-shaped survives", () => {
    const fixture = loadFixture<ProviderUsageExportFixture>("provider-usage-export-anthropic");
    // The fixture really does carry attribution columns (that is the point).
    expect(JSON.stringify(fixture)).toContain("delivery-agents");
    const serialized = JSON.stringify(parseProviderUsageExport(fixture));
    expect(serialized).not.toContain("delivery-agents");
    expect(serialized).not.toContain("ci-agents");
    expect(serialized).not.toContain("wrkspc_fixture_delivery");
    expect(serialized).not.toContain("api_key");
  });

  it("degrades honestly on the partial fixture: lower-bound tokens, no invented spend", () => {
    const fixture = loadFixture<ProviderUsageExportFixture>(
      "provider-usage-export-anthropic-partial",
    );
    const actuals = parseProviderUsageExport(fixture);
    expect(actuals.totalTokens).toBe(17_190_000);
    expect(actuals.tokensByType).toEqual({
      uncachedInput: 2_460_000,
      cachedRead: 12_300_000,
      cacheWrite: 1_520_000,
      output: 910_000,
    });
    // 3 of 5 rows carried a cost: summing would understate while looking exact.
    expect(actuals.providerSpendUsd).toBeUndefined();
    expect(actuals.notes).toMatch(/lower bound/);
    expect(actuals.notes).toMatch(/only 3 of 5 rows carried a cost/);
  });

  it("accepts a bare export object as well as the fixture envelope", () => {
    const fixture = loadFixture<ProviderUsageExportFixture>("provider-usage-export-anthropic");
    expect(parseProviderUsageExport(fixture.export).totalTokens).toBe(82_970_000);
  });

  it("parses into the write-side contract (round-trips through OutcomeInput)", () => {
    const fixture = loadFixture<ProviderUsageExportFixture>("provider-usage-export-anthropic");
    const parsed = OutcomeInputSchema.parse({
      actualTimeHours: 320,
      aiUsageActuals: parseProviderUsageExport(fixture),
    });
    expect(parsed.aiUsageActuals?.totalTokens).toBe(82_970_000);
  });
});

describe("AiUsageActuals write-side validation (via OutcomeInput)", () => {
  const base = { actualTimeHours: 100 };

  it("rejects negative values everywhere", () => {
    for (const bad of [
      { source: "manual", totalTokens: -1 },
      { source: "manual", agentHours: -5 },
      { source: "manual", loops: -2 },
      { source: "manual", retriesObserved: -1 },
      { source: "manual", providerSpendUsd: -0.01 },
      { source: "manual", tokensByType: { output: -100 } },
    ]) {
      expect(
        OutcomeInputSchema.safeParse({ ...base, aiUsageActuals: bad }).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  it("rejects contradictory totals and inverted periods; strict on typos", () => {
    const contradictory = {
      source: "manual",
      totalTokens: 100,
      tokensByType: { uncachedInput: 50, cachedRead: 100, cacheWrite: 20, tool: 10, output: 20 },
    };
    expect(OutcomeInputSchema.safeParse({ ...base, aiUsageActuals: contradictory }).success).toBe(
      false,
    );
    const inverted = {
      source: "manual",
      periodCovered: { from: "2026-07-17", to: "2026-07-06" },
    };
    expect(OutcomeInputSchema.safeParse({ ...base, aiUsageActuals: inverted }).success).toBe(false);
    const typo = { source: "manual", totalTokens: 5, tokensPerPerson: 1 };
    expect(OutcomeInputSchema.safeParse({ ...base, aiUsageActuals: typo }).success).toBe(false);
    // Unknown sources (e.g. a live-sounding one) are rejected: the contract
    // admits only manual entry and the synthetic export fixture.
    const liveSounding = { source: "provider_api", totalTokens: 5 };
    expect(OutcomeInputSchema.safeParse({ ...base, aiUsageActuals: liveSounding }).success).toBe(
      false,
    );
  });

  it("accepts partial actuals: a spend-only manual record is valid", () => {
    const parsed = OutcomeInputSchema.parse({
      ...base,
      aiUsageActuals: { source: "manual", providerSpendUsd: 84.5 },
    });
    expect(parsed.aiUsageActuals?.providerSpendUsd).toBe(84.5);
    expect(parsed.aiUsageActuals?.totalTokens).toBeUndefined();
  });
});

describe("toAiUsageActualsView", () => {
  it("returns null for NULL columns and malformed legacy blobs", () => {
    expect(toAiUsageActualsView(null)).toBeNull();
    expect(toAiUsageActualsView(undefined)).toBeNull();
    expect(toAiUsageActualsView({})).toBeNull(); // DbNull-bug legacy shape
    expect(toAiUsageActualsView("garbage")).toBeNull();
  });

  it("derives tokensPerAgentHour when tokens and agent-hours are both recorded", () => {
    const view = toAiUsageActualsView({
      source: "manual",
      totalTokens: 82_970_000,
      agentHours: 160,
    });
    expect(view?.tokensPerAgentHour).toBe(518_563);
    expect(AiUsageActualsRecordSchema.parse(view)).toBeTruthy();
  });

  it("uses the byType sum when the explicit total is absent, else stays null", () => {
    const fromByType = toAiUsageActualsView({
      source: "manual",
      tokensByType: { uncachedInput: 4_000_000, cachedRead: 11_000_000, output: 1_000_000 },
      agentHours: 40,
    });
    expect(fromByType?.tokensPerAgentHour).toBe(400_000);

    const noHours = toAiUsageActualsView({ source: "manual", totalTokens: 1_000_000 });
    expect(noHours?.tokensPerAgentHour).toBeNull();
    const noTokens = toAiUsageActualsView({ source: "manual", agentHours: 40 });
    expect(noTokens?.tokensPerAgentHour).toBeNull();
  });
});
