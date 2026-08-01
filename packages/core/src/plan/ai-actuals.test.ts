/**
 * deriveAiCalibrationFromOutcomes: minimum-sample gating, median outlier
 * damping, partial-sample handling, plausibility guard, and the handoff
 * into inferAiWorkload's companyCalibration input.
 */
import { describe, expect, it } from "vitest";

import {
  actualsTotalTokens,
  AI_ACTUALS_MIN_SAMPLES,
  deriveAiCalibrationFromOutcomes,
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
