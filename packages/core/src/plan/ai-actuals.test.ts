/**
 * deriveAiCalibrationFromOutcomes: minimum-sample gating, median outlier
 * damping, partial-sample handling, plausibility guard, and the handoff
 * into inferAiWorkload's companyCalibration input.
 *
 * deriveAiScaleEvidence: the same records packaged for Layer 3's independent
 * scale check, where an implausible measurement is REPORTED rather than
 * suppressed — the opposite discipline, for the opposite reason.
 */
import { describe, expect, it } from "vitest";

import {
  actualsTotalTokens,
  AI_ACTUALS_MIN_SAMPLES,
  deriveAiCalibrationFromOutcomes,
  deriveAiScaleEvidence,
  PLAUSIBLE_BURN_PER_AGENT_HOUR,
  type AiActualsSample,
} from "./ai-actuals";
import { inferAiWorkload } from "./ai-usage";
import type { Assignment, WorkPacket } from "./types";

function burnSample(tokensPerHour: number, hours = 100): AiActualsSample {
  return { source: "manual", totalTokens: tokensPerHour * hours, agentHours: hours };
}

describe("deriveAiCalibrationFromOutcomes", () => {
  it("empty input derives nothing and says insufficient history", () => {
    const result = deriveAiCalibrationFromOutcomes([]);
    expect(result.tokensPerAgentHour).toBeNull();
    expect(result.retryFactor).toBeNull();
    expect(result.loopsPerHour).toBeNull();
    expect(result.companyCalibration).toBeNull();
    expect(result.sampleSize).toBe(0);
    expect(result.confidenceNote).toMatch(/Insufficient history/);
    expect(result.confidenceNote).toMatch(/0 of 3/);
  });

  it("one or two qualifying outcomes stay below the gate", () => {
    for (const n of [1, 2]) {
      const result = deriveAiCalibrationFromOutcomes(
        Array.from({ length: n }, () => burnSample(400_000)),
      );
      expect(result.tokensPerAgentHour).toBeNull();
      expect(result.companyCalibration).toBeNull();
      expect(result.sampleSize).toBe(n);
      expect(result.confidenceNote).toMatch(new RegExp(`${n} of ${AI_ACTUALS_MIN_SAMPLES}`));
    }
  });

  it("three qualifying outcomes derive the median burn as company calibration", () => {
    const result = deriveAiCalibrationFromOutcomes([
      burnSample(380_000),
      burnSample(420_000),
      burnSample(500_000),
    ]);
    expect(result.tokensPerAgentHour).toBe(420_000);
    expect(result.sampleSize).toBe(3);
    expect(result.companyCalibration).toEqual({ tokensPerAgentHour: 420_000 });
    expect(result.confidenceNote).toMatch(/3 recorded outcome/);
    expect(result.confidenceNote).toMatch(/company_history/);
  });

  it("a mis-logged 10x outlier is damped by the median, not averaged in", () => {
    const result = deriveAiCalibrationFromOutcomes([
      burnSample(400_000),
      burnSample(440_000),
      burnSample(4_400_000), // one bad export, 10x
    ]);
    // Mean would be ~1.75M; the median holds the honest middle.
    expect(result.tokensPerAgentHour).toBe(440_000);
    expect(result.companyCalibration).toEqual({ tokensPerAgentHour: 440_000 });
  });

  it("samples missing agent-hours or tokens do not count toward the burn gate", () => {
    const result = deriveAiCalibrationFromOutcomes([
      { source: "manual", totalTokens: 40_000_000 }, // no hours
      { source: "manual", agentHours: 120 }, // no tokens
      { source: "provider_export_fixture", providerSpendUsd: 127 }, // spend only
      burnSample(400_000),
      burnSample(410_000),
    ]);
    expect(result.sampleSize).toBe(2);
    expect(result.tokensPerAgentHour).toBeNull();
    expect(result.companyCalibration).toBeNull();
  });

  it("falls back to summing tokensByType when totalTokens is absent", () => {
    const sample: AiActualsSample = {
      source: "manual",
      tokensByType: { uncachedInput: 10_000_000, cachedRead: 25_000_000, output: 5_000_000 },
      agentHours: 100,
    };
    expect(actualsTotalTokens(sample)).toBe(40_000_000);
    const result = deriveAiCalibrationFromOutcomes([sample, sample, sample]);
    expect(result.tokensPerAgentHour).toBe(400_000);
  });

  it("an implausible median burn is reported but never offered as calibration", () => {
    // Three consistent unit-error records (tokens logged in thousands).
    const result = deriveAiCalibrationFromOutcomes([
      burnSample(400),
      burnSample(450),
      burnSample(500),
    ]);
    expect(result.tokensPerAgentHour).toBe(450);
    expect(result.tokensPerAgentHour).toBeLessThan(PLAUSIBLE_BURN_PER_AGENT_HOUR.min);
    expect(result.companyCalibration).toBeNull();
    expect(result.confidenceNote).toMatch(/outside the plausible sustained range/);
    expect(result.confidenceNote).toMatch(/NOT offered as calibration/);
  });

  it("loops/hour and retry factor gate independently of the burn statistic", () => {
    const withLoops: AiActualsSample = {
      source: "manual",
      agentHours: 100,
      loops: 750,
      retriesObserved: 190,
    };
    // Only two loop-bearing samples: loop metrics stay null even though
    // the burn statistic clears its own gate.
    const below = deriveAiCalibrationFromOutcomes([
      withLoops,
      withLoops,
      burnSample(400_000),
      burnSample(420_000),
      burnSample(430_000),
    ]);
    expect(below.tokensPerAgentHour).toBe(420_000);
    expect(below.loopsPerHour).toBeNull();
    expect(below.retryFactor).toBeNull();

    const above = deriveAiCalibrationFromOutcomes([withLoops, withLoops, withLoops]);
    expect(above.loopsPerHour).toBe(7.5);
    expect(above.retryFactor).toBe(1.25); // 1 + 190/750, rounded
    expect(above.tokensPerAgentHour).toBeNull(); // no tokens recorded
  });

  it("companyCalibration plugs into inferAiWorkload and moves the expected burn", () => {
    const derived = deriveAiCalibrationFromOutcomes([
      burnSample(800_000),
      burnSample(820_000),
      burnSample(840_000),
    ]);
    expect(derived.companyCalibration).not.toBeNull();

    const packet: WorkPacket = {
      id: "p1",
      taskRefs: ["T-1"],
      category: "feature_development",
      effortHours: { optimistic: 80, expected: 100, pessimistic: 140 },
      aiSuitability: 0.8,
      requiredSkills: [],
      securitySensitivity: "none",
      dependencies: [],
    };
    const assignment: Assignment = {
      packetId: "p1",
      resourceRef: "agent",
      share: 1,
      executionMode: "ai_generation",
    };
    const base = {
      templateId: "ai_heavy",
      packets: [packet],
      assignments: [assignment],
      durationWeeks: { optimistic: 3, expected: 4, pessimistic: 6 },
      agentQuantity: 2,
    };
    const uncalibrated = inferAiWorkload(base)!;
    const calibrated = inferAiWorkload({
      ...base,
      calibration: derived.companyCalibration!,
    })!;

    const burn = calibrated.totalTokens.expected / calibrated.agentHours;
    expect(burn).toBeCloseTo(820_000, -3);
    expect(calibrated.totalTokens.expected).not.toBe(uncalibrated.totalTokens.expected);
    expect(
      calibrated.assumptions.some(
        (a) => a.source === "company_history" && /820k tokens per active agent-hour/.test(a.text),
      ),
    ).toBe(true);
  });
});

/**
 * `deriveAiScaleEvidence` — the MEASURED input to Layer 3's independent scale
 * check. Deliberately different from calibration in one respect that matters:
 * calibration CHANGES the estimate, so it is gated on plausibility;
 * evidence CHECKS the estimate, so an implausible measurement is still
 * reported. A validator that silently drops inconvenient measurements is not
 * a validator.
 */
describe("deriveAiScaleEvidence", () => {
  it("derives nothing below the sample gate", () => {
    const evidence = deriveAiScaleEvidence([burnSample(500_000), burnSample(520_000)]);
    expect(AI_ACTUALS_MIN_SAMPLES).toBe(3);
    expect(evidence.tokensPerAgentHour).toBeNull();
    expect(evidence.tokensPerAiItem).toBeNull();
    expect(evidence.agentHoursPerEffortHour).toBeNull();
  });

  it("medians burn, tokens per item, and operating hours per effort-hour", () => {
    const samples: AiActualsSample[] = [
      { source: "manual", totalTokens: 40_000_000, agentHours: 80, aiItems: 4, aiEffortHours: 40 },
      { source: "manual", totalTokens: 60_000_000, agentHours: 100, aiItems: 5, aiEffortHours: 40 },
      { source: "manual", totalTokens: 90_000_000, agentHours: 150, aiItems: 6, aiEffortHours: 60 },
    ];
    const evidence = deriveAiScaleEvidence(samples);
    // Burn: 500k / 600k / 600k -> median 600k.
    expect(evidence.tokensPerAgentHour).toBe(600_000);
    // Per item: 10M / 12M / 15M -> median 12M.
    expect(evidence.tokensPerAiItem).toBe(12_000_000);
    // Operating hours per effort-hour: 2.0 / 2.5 / 2.5 -> median 2.5. This is
    // the estimator's most load-bearing unevidenced benchmark (default 2.0),
    // and this is the only path by which a measurement can ever contradict it.
    expect(evidence.agentHoursPerEffortHour).toBe(2.5);
    expect(evidence.sampleSize).toBe(3);
  });

  it("reports an implausible measured burn instead of hiding it, unlike calibration", () => {
    // 40M tokens/agent-hour: far outside the plausible sustained range.
    const samples = [burnSample(40_000_000), burnSample(41_000_000), burnSample(42_000_000)];
    expect(PLAUSIBLE_BURN_PER_AGENT_HOUR.max).toBeLessThan(40_000_000);

    // Calibration refuses to APPLY it (it would become the forecast)…
    expect(deriveAiCalibrationFromOutcomes(samples).companyCalibration).toBeNull();
    // …but evidence still reports it, because a validator that discards the
    // measurement it disagrees with proves nothing.
    expect(deriveAiScaleEvidence(samples).tokensPerAgentHour).toBe(41_000_000);
  });

  it("gates each metric separately — partial records give partial evidence", () => {
    // Three records pair tokens with agent-hours; only one carries item and
    // effort counts, which no surface records today.
    const samples: AiActualsSample[] = [
      { source: "manual", totalTokens: 50_000_000, agentHours: 100, aiItems: 5, aiEffortHours: 50 },
      { source: "manual", totalTokens: 55_000_000, agentHours: 100 },
      { source: "manual", totalTokens: 60_000_000, agentHours: 100 },
    ];
    const evidence = deriveAiScaleEvidence(samples);
    expect(evidence.tokensPerAgentHour).toBe(550_000);
    expect(evidence.tokensPerAiItem).toBeNull();
    expect(evidence.agentHoursPerEffortHour).toBeNull();
  });

  it("falls back to the token breakdown when no explicit total was recorded", () => {
    const byTypeSample = (cachedRead: number): AiActualsSample => ({
      source: "provider_export_fixture",
      tokensByType: { uncachedInput: 1_000_000, cachedRead, cacheWrite: 500_000, tool: 2_000_000, output: 500_000 },
      agentHours: 20,
    });
    const evidence = deriveAiScaleEvidence([
      byTypeSample(6_000_000),
      byTypeSample(8_000_000),
      byTypeSample(10_000_000),
    ]);
    expect(actualsTotalTokens(byTypeSample(8_000_000))).toBe(12_000_000);
    expect(evidence.tokensPerAgentHour).toBe(600_000);
  });
});
