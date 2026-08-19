/**
 * CAMPAIGN QUOTA GOVERNANCE — the design's §6 rules, exercised on fixture
 * ledgers with no paid call and no clock read (every timestamp is the test's
 * own).
 *
 * The claims under test are the E-fix ones: the 45M/day budget is ENFORCED
 * (a fixture ledger near the budget refuses; a same-day settle moves the
 * re-check), a throttle in the batch STOPS it in a way a retry loop cannot
 * clear, and a clean batch flows through all six launches.
 */
import { describe, expect, it } from "vitest";

import {
  CAMPAIGN_DAILY_TOKEN_BUDGET,
  CAMPAIGN_MAX_BATCH_SIZE,
  authorizeCampaignLaunch,
  campaignSignalsFromRecord,
  cumulativeTokensForDay,
  latencyLawPredictionMs,
  mandatoryStopFlags,
  type CampaignRunSignals,
} from "./campaign-governance";
import type { ExperimentLedger } from "./experiment-budget";

const NOW = "2026-08-19T09:00:00.000Z";

function ledgerWith(
  entries: Array<{ tokensConsumed?: number | null; settledAt?: string; startedAt?: string }>,
): ExperimentLedger {
  return {
    experimentId: "campaign-fixture",
    budgetUsd: 50,
    historical: [],
    entries: entries.map((entry, index) => ({
      id: `benchmark-${index + 1}-fixture`,
      kind: "benchmark" as const,
      runId: `fixture-run-${index + 1}`,
      maxExposureUsd: 1,
      actualUsd: 0,
      status: "settled" as const,
      startedAt: entry.startedAt ?? NOW,
      settledAt: entry.settledAt ?? NOW,
      ...(entry.tokensConsumed !== undefined ? { tokensConsumed: entry.tokensConsumed } : {}),
    })),
  };
}

function cleanSignals(runId: string): CampaignRunSignals {
  return {
    runId,
    throttleEventCount: 0,
    medianInterRequestLatencyMs: 4_000,
    medianOutputTokensPerRequest: 250, // law predicts ~4,073ms; 4,000 is nominal
    authOrPermissionEvent: false,
    auditPassed: true,
  };
}

function request(overrides: Partial<Parameters<typeof authorizeCampaignLaunch>[0]> = {}) {
  return {
    runId: "campaign--s1--r1",
    worstCaseTokens: 9_000_000,
    now: NOW,
    batchLaunchesSoFar: 0,
    ledger: ledgerWith([]),
    authorization: { maxLiveExecutions: 69, consumedCount: 0 },
    priorRunSignals: [] as CampaignRunSignals[],
    ...overrides,
  };
}

describe("the daily token budget is enforced, not intended", () => {
  it("REFUSES a launch whose worst case would cross 45M, from a fixture ledger sitting near the budget", () => {
    const nearBudget = ledgerWith([
      { tokensConsumed: 20_000_000 },
      { tokensConsumed: 18_000_000 },
    ]); // 38M settled today
    const decision = authorizeCampaignLaunch(
      request({ ledger: nearBudget, worstCaseTokens: 9_000_000 }),
    );
    expect(decision.allowed).toBe(false);
    expect(decision.cumulativeTokensToday).toBe(38_000_000);
    expect(decision.projectedTokensToday).toBe(47_000_000);
    expect(decision.refusals.join(" ")).toContain("45,000,000");
    expect(decision.refusals.join(" ")).toContain("launch tomorrow");
  });

  it("a same-day settle moves the total: the re-check sees the new figure", () => {
    // Before the settle: 30M today, worst case 9M -> 39M, allowed.
    const before = authorizeCampaignLaunch(
      request({ ledger: ledgerWith([{ tokensConsumed: 30_000_000 }]) }),
    );
    expect(before.allowed).toBe(true);
    // The run settles at 8M; the SAME-DAY re-check for the next candidate
    // reads 38M and refuses its 9M worst case.
    const after = authorizeCampaignLaunch(
      request({
        ledger: ledgerWith([{ tokensConsumed: 30_000_000 }, { tokensConsumed: 8_000_000 }]),
        batchLaunchesSoFar: 1,
      }),
    );
    expect(after.allowed).toBe(false);
    expect(after.cumulativeTokensToday).toBe(38_000_000);
  });

  it("yesterday's consumption is yesterday's: the day boundary is UTC", () => {
    const ledger = ledgerWith([
      { tokensConsumed: 40_000_000, settledAt: "2026-08-18T23:59:00.000Z" },
      { tokensConsumed: 2_000_000, settledAt: NOW },
    ]);
    expect(cumulativeTokensForDay(ledger, NOW)).toBe(2_000_000);
    expect(authorizeCampaignLaunch(request({ ledger })).allowed).toBe(true);
  });

  it("a candidate with no worst-case figure cannot launch at all", () => {
    const decision = authorizeCampaignLaunch(request({ worstCaseTokens: 0 }));
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.join(" ")).toContain("worst case is unknown");
  });
});

describe("mandatory stop flags end the batch for an owner-recorded decision", () => {
  it("a throttle signal in a prior run of the batch STOPS the next launch", () => {
    const throttled = { ...cleanSignals("campaign--s1--r1"), throttleEventCount: 1 };
    const decision = authorizeCampaignLaunch(
      request({ batchLaunchesSoFar: 1, priorRunSignals: [throttled] }),
    );
    expect(decision.allowed).toBe(false);
    expect(decision.stopFlags).toHaveLength(1);
    expect(decision.stopFlags[0]).toContain("throttle/usage-limit");
    expect(decision.refusals.join(" ")).toContain("owner-RECORDED decision");
  });

  it("a latency spike beyond 3x the fitted law is a stop; nominal latency is not", () => {
    // Law for 250 output tokens/request: (1.90 + 250/115)s ~= 4,073ms.
    expect(latencyLawPredictionMs(250)).toBeCloseTo(4_073.9, 0);
    const spiky = {
      ...cleanSignals("campaign--s1--r2"),
      medianInterRequestLatencyMs: 3.5 * latencyLawPredictionMs(250),
    };
    expect(mandatoryStopFlags(spiky).join(" ")).toContain("3x the fitted law");
    expect(mandatoryStopFlags(cleanSignals("ok"))).toEqual([]);
    // Unmeasured latency is absence, not a spike.
    expect(
      mandatoryStopFlags({ ...cleanSignals("ok"), medianInterRequestLatencyMs: null }),
    ).toEqual([]);
  });

  it("auth events and audit misses stop the batch too", () => {
    expect(
      mandatoryStopFlags({ ...cleanSignals("r"), authOrPermissionEvent: true }).join(" "),
    ).toContain("authentication/permission");
    expect(mandatoryStopFlags({ ...cleanSignals("r"), auditPassed: false }).join(" ")).toContain(
      "audit",
    );
  });

  it("derives the signals from a record's own instrumentation", () => {
    const signals = campaignSignalsFromRecord(
      {
        runId: "campaign--s1--r3",
        execution: {
          session: { throttleEventCount: 2 },
          billingRoute: { violations: ["the implementer session's init event reported ..."] },
          directUsage: {
            requests: [
              { role: "implementer", interResponseLatencyMs: 5_000, outputTokens: 100 },
              { role: "implementer", interResponseLatencyMs: 7_000, outputTokens: 300 },
              { role: "evaluator", interResponseLatencyMs: 60_000, outputTokens: 900 },
            ],
          },
        },
      },
      { auditPassed: true },
    );
    expect(signals.throttleEventCount).toBe(2);
    expect(signals.medianInterRequestLatencyMs).toBe(6_000); // implementer rows only
    expect(signals.medianOutputTokensPerRequest).toBe(200);
    expect(signals.authOrPermissionEvent).toBe(true);
  });
});

describe("batch and campaign counters", () => {
  it("refuses the seventh launch of a batch", () => {
    const decision = authorizeCampaignLaunch(
      request({
        batchLaunchesSoFar: CAMPAIGN_MAX_BATCH_SIZE,
        priorRunSignals: [1, 2, 3, 4, 5, 6].map((n) => cleanSignals(`r${n}`)),
      }),
    );
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.join(" ")).toContain("maximum per batch");
  });

  it("refuses execution 70 of 69 structurally", () => {
    const decision = authorizeCampaignLaunch(
      request({ authorization: { maxLiveExecutions: 69, consumedCount: 69 } }),
    );
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.join(" ")).toContain("69");
  });

  it("a CLEAN BATCH flows: six launches, each gated on the batch state so far, all allowed", () => {
    const signals: CampaignRunSignals[] = [];
    let ledger = ledgerWith([]);
    for (let launch = 0; launch < CAMPAIGN_MAX_BATCH_SIZE; launch += 1) {
      const decision = authorizeCampaignLaunch(
        request({
          runId: `campaign--s1--r${launch + 1}`,
          ledger,
          batchLaunchesSoFar: launch,
          priorRunSignals: signals,
          authorization: { maxLiveExecutions: 69, consumedCount: launch },
        }),
      );
      expect(decision.allowed).toBe(true);
      expect(decision.stopFlags).toEqual([]);
      // Each run settles ~6M tokens; six of them stay under 45M.
      signals.push(cleanSignals(`campaign--s1--r${launch + 1}`));
      ledger = ledgerWith(
        Array.from({ length: launch + 1 }, () => ({ tokensConsumed: 6_000_000 })),
      );
    }
    expect(cumulativeTokensForDay(ledger, NOW)).toBe(36_000_000);
  });
});

describe("the budget constant is the design's", () => {
  it("pins 45M/day and 6/batch", () => {
    expect(CAMPAIGN_DAILY_TOKEN_BUDGET).toBe(45_000_000);
    expect(CAMPAIGN_MAX_BATCH_SIZE).toBe(6);
  });
});
