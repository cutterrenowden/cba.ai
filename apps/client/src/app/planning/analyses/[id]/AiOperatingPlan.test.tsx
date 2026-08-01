// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type PublicAiUsageEstimate,
  type PublicExecutionPlan,
} from "@cba/contracts";

import { AiOperatingPlan, formatTokenCount, roundBroadUsd } from "./AiOperatingPlan";

const t = (optimistic: number, expected: number, pessimistic: number) => ({
  optimistic,
  expected,
  pessimistic,
});
const zero = () => t(0, 0, 0);

function basePlan(): PublicExecutionPlan {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  const parsed = AnalysisResponseSchema.parse(fixture.data);
  return parsed.scenarioSet.candidates.find((plan) => plan.id === "balanced_hybrid@0.7")!;
}

function aiUsage(overrides: Partial<PublicAiUsageEstimate> = {}): PublicAiUsageEstimate {
  return {
    workload: {
      agents: 4,
      activeHoursPerDay: 8,
      workingDays: 25,
      agentHours: 800,
      loops: 6400,
      tokensByType: {
        uncachedInput: t(20_000_000, 38_000_000, 64_000_000),
        cachedRead: t(200_000_000, 320_000_000, 640_000_000),
        cacheWrite: t(24_000_000, 38_000_000, 77_000_000),
        tool: t(38_000_000, 64_000_000, 115_000_000),
        output: t(18_000_000, 70_000_000, 74_000_000),
      },
      totalTokens: t(300_000_000, 530_000_000, 970_000_000),
    },
    cost: {
      byType: {},
      providerTotal: t(690, 1004, 1873),
      internalComputeUsd: zero(),
      subscriptionAllocationUsd: zero(),
      attributedTotal: t(690, 1004, 1873),
      incrementalTotal: t(690, 1004, 1873),
    },
    modelMix: [{ modelId: "claude-sonnet-4-5", share: 1 }],
    assumptions: [
      {
        text: "4 concurrent agents × 8 active hours × 25 working days = 800 active agent-hours (sustained execution across the plan).",
        source: "benchmark",
      },
    ],
    validation: { status: "passed", revisions: 0, unresolved: [] },
    ...overrides,
  };
}

describe("formatTokenCount", () => {
  it("renders millions and billions, never raw digits", () => {
    expect(formatTokenCount(530_000_000)).toBe("530 million");
    expect(formatTokenCount(970_000_000)).toBe("970 million");
    expect(formatTokenCount(1_230_000_000)).toBe("1.2 billion");
    expect(formatTokenCount(12_400_000_000)).toBe("12 billion");
    expect(formatTokenCount(400_000)).toBe("400 thousand");
  });
});

describe("roundBroadUsd", () => {
  it("rounds to the precision broad assumptions support", () => {
    expect(roundBroadUsd(1004)).toBe(1000);
    expect(roundBroadUsd(1873)).toBe(1900);
    expect(roundBroadUsd(690)).toBe(690);
    expect(roundBroadUsd(687)).toBe(690);
    expect(roundBroadUsd(42.4)).toBe(42);
  });
});

describe("AiOperatingPlan", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders nothing for plans without an AI-usage estimate", () => {
    const { container } = render(<AiOperatingPlan plan={basePlan()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("summarizes consumption and cost with rounded ranges", () => {
    const plan = { ...basePlan(), aiUsage: aiUsage() };
    render(<AiOperatingPlan plan={plan} />);

    const summary = screen.getByText(/Expected AI consumption:/).textContent!;
    expect(summary).toContain("530 million tokens");
    expect(summary).toContain("range 300 million–970 million");
    expect(summary).toContain("Expected AI-compute cost: $1,000");
    expect(summary).toContain("range $690–$1,900");
  });

  it("lists the operating assumptions with their sources", () => {
    const plan = { ...basePlan(), aiUsage: aiUsage() };
    render(<AiOperatingPlan plan={plan} />);

    expect(screen.getByText(/4 concurrent agents × 8 active hours/)).toBeInTheDocument();
    expect(screen.getByText("Benchmark")).toBeInTheDocument();
    expect(screen.getByText("Model: claude-sonnet-4-5")).toBeInTheDocument();
  });

  it("separates AI-related delivery cost lines and totals the displayed values", () => {
    const plan = { ...basePlan(), aiUsage: aiUsage() };
    render(<AiOperatingPlan plan={plan} />);

    expect(screen.getByText("AI compute")).toBeInTheDocument();
    expect(screen.getByText("Review and verification")).toBeInTheDocument();
    expect(screen.getByText("Total AI-related delivery cost")).toBeInTheDocument();
    // Subscriptions are zero in this profile — the line is omitted, not $0.
    expect(screen.queryByText("Subscriptions allocated")).not.toBeInTheDocument();
  });

  it("stays silent when validation passed and speaks when revised or unresolved", () => {
    const passed = { ...basePlan(), aiUsage: aiUsage() };
    const { rerender } = render(<AiOperatingPlan plan={passed} />);
    expect(screen.queryByText(/plausibility check/)).not.toBeInTheDocument();
    expect(screen.queryByText(/could not be fully validated/)).not.toBeInTheDocument();

    const revised = {
      ...basePlan(),
      aiUsage: aiUsage({ validation: { status: "revised", revisions: 1, unresolved: [] } }),
    };
    rerender(<AiOperatingPlan plan={revised} />);
    expect(
      screen.getByText("Initial estimate was revised upward by an independent plausibility check."),
    ).toBeInTheDocument();

    const unresolved = {
      ...basePlan(),
      aiUsage: aiUsage({
        validation: {
          status: "unresolved",
          revisions: 3,
          unresolved: ["a measured tokens-per-agent-hour burn rate"],
        },
      }),
    };
    rerender(<AiOperatingPlan plan={unresolved} />);
    expect(
      screen.getByText(
        /could not be fully validated — the widest supported range is shown\. Provide a measured tokens-per-agent-hour burn rate to tighten it\./,
      ),
    ).toBeInTheDocument();
  });
});
