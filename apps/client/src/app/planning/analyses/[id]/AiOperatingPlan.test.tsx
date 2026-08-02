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

import {
  AiOperatingPlan,
  formatTokenCount,
  labelAgentOperatingTime,
  roundBroadUsd,
} from "./AiOperatingPlan";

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

describe("labelAgentOperatingTime", () => {
  it("renames the unit without touching the number", () => {
    expect(
      labelAgentOperatingTime(
        "4 concurrent agents × 8 active hours × 41 working days = 1,312 active agent-hours (sustained execution across the plan).",
      ),
    ).toBe(
      "4 concurrent agents × 8 active hours × 41 working days = 1,312 agent operating hours (sustained execution across the plan).",
    );
  });

  it("handles the singular form and leaves unrelated prose alone", () => {
    expect(labelAgentOperatingTime("8 execution loops per active agent-hour")).toBe(
      "8 execution loops per agent operating hour",
    );
    expect(labelAgentOperatingTime("Work complexity read as medium.")).toBe(
      "Work complexity read as medium.",
    );
  });

  it("stays true whatever the engine computes for the figure", () => {
    // The label is applied to the unit, never derived from the value, so a
    // change in how agent-hours are computed cannot make it wrong.
    expect(labelAgentOperatingTime("= 7 active agent-hours.")).toBe(
      "= 7 agent operating hours.",
    );
    expect(labelAgentOperatingTime("= 99,999 active agent-hours.")).toBe(
      "= 99,999 agent operating hours.",
    );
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

  it("states the agent-hours actually used and never implies agents × hours × days", () => {
    // Agent time is now the SMALLER of what the schedule could hold and
    // what the AI work needs, so a bare "4 agents · 8 h/day · 41 days"
    // list invites a product the engine does not produce. A FinOps
    // evaluator hand-multiplied exactly that line.
    const plan = {
      ...basePlan(),
      aiUsage: aiUsage({
        workload: {
          ...aiUsage().workload,
          agents: 4,
          activeHoursPerDay: 8,
          workingDays: 41,
          // Work-bound: far below the 1,312 the calendar could hold.
          agentHours: 470,
        },
        assumptions: [
          {
            text: "470 active agent-hours from 235 human-equivalent effort-hours of AI-assigned work at 2 agent operating hours each — less than the 1,312 agent-hours the schedule could hold (4 agents × 8 active hours × 41 working days). Agents are metered on the work, not on elapsed calendar time, so review waits and human-owned items do not bill AI tokens.",
            source: "benchmark",
          },
        ],
      }),
    };
    render(<AiOperatingPlan plan={plan} />);

    // The true total leads the detail line; the calendar terms are marked
    // as a ceiling ("running up to", "of schedule"), not as factors.
    expect(screen.getByText(/470 agent operating hours in total/)).toBeInTheDocument();
    expect(screen.getByText(/4 agents running up to 8 h\/day/)).toBeInTheDocument();
    expect(screen.getByText(/41 working days of schedule/)).toBeInTheDocument();

    // The engine's own assumption string carries the identity, and it is
    // rendered verbatim apart from the unit relabel.
    expect(
      screen.getByText(
        /470 agent operating hours from 235 human-equivalent effort-hours .* less than the 1,312 agent operating hours the schedule could hold/,
      ),
    ).toBeInTheDocument();

    // And the page says plainly that the calendar span is a ceiling.
    expect(
      screen.getByText(/the plan's calendar span is a ceiling on agent time, not a bill for it/),
    ).toBeInTheDocument();
  });

  it("states the agent-time figure as operating time, not human-equivalent effort", () => {
    // Two customer surfaces state this plan's AI work "in hours" and the
    // numbers differ by several times: this one is how long agents run,
    // the capacity board's is how long the work would take people. The
    // labels must say so whatever either number becomes.
    const plan = { ...basePlan(), aiUsage: aiUsage() };
    render(<AiOperatingPlan plan={plan} />);

    expect(screen.getByText(/= 800 agent operating hours/)).toBeInTheDocument();
    expect(screen.queryByText(/active agent-hours/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /Agent operating hours — the time agents spend running, not human-equivalent effort\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/sizes the same AI-assigned work the other way — how long that work/),
    ).toBeInTheDocument();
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
