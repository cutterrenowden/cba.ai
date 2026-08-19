// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type PublicAiInferredDriver,
  type PublicAiUsageEstimate,
  type PublicExecutionPlan,
} from "@cba/contracts";

import {
  AiOperatingPlan,
  aiEffortHours,
  driverValueText,
  formatTokenCount,
  honestyLedger,
  independentCheckSentence,
  inputProvenanceSentence,
  labelAgentOperatingTime,
  materialDrivers,
  plainEngineWording,
  repositoryScaleSentence,
  roundBroadUsd,
  supervisionUsd,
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
    // Agent time comes from the WORK alone (the calendar cap was retired),
    // so a bare "4 agents · 8 h/day · 41 days" list invites a product the
    // engine does not produce. A FinOps evaluator hand-multiplied exactly
    // that line.
    const plan = {
      ...basePlan(),
      aiUsage: aiUsage({
        workload: {
          ...aiUsage().workload,
          agents: 4,
          activeHoursPerDay: 8,
          workingDays: 41,
          // Work-driven; the calendar could hold 1,312, and that spare
          // room changes nothing.
          agentHours: 470,
        },
        assumptions: [
          {
            text: "470 active agent-hours from 235 human-equivalent effort-hours of AI-assigned work at 2 agent operating hours each. Agents are metered on the work, not on elapsed calendar time, so changing the schedule — review waits that stretch it, extra review capacity that compresses it — does not change these tokens or their cost.",
            source: "benchmark",
          },
          {
            text: "Schedule check: the plan's 41 elapsed working days could hold 1,312 agent-hours at this staffing (4 agents × 8 active hours × 41 working days), comfortably above the 470 the AI work needs — the spare calendar is idle time, and idle time bills nothing.",
            source: "derived",
          },
        ],
      }),
    };
    render(<AiOperatingPlan plan={plan} />);

    // The true total leads the detail line; the calendar terms are marked
    // as the STAFFING they describe, not as factors to multiply.
    expect(screen.getByText(/470 agent operating hours in total/)).toBeInTheDocument();
    expect(screen.getByText(/4 agents staffed at 8 h\/day/)).toBeInTheDocument();
    expect(screen.getByText(/41 working days of schedule/)).toBeInTheDocument();

    // The engine's own assumption strings carry the identity and the
    // calendar comparison; both render verbatim apart from the unit relabel.
    expect(
      screen.getByText(
        /470 agent operating hours from 235 human-equivalent effort-hours .* changing the schedule .* does not change these tokens or their cost\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Schedule check: the plan's 41 elapsed working days could hold 1,312 agent operating hours at this staffing/,
      ),
    ).toBeInTheDocument();

    // And the page states the shipped rule: a check, never a cap.
    expect(
      screen.getByText(
        /the plan's calendar span is reported above as a check on whether the schedule can hold them, not as a cap on them, so changing the schedule does not change these tokens or their cost\./,
      ),
    ).toBeInTheDocument();
    // The retired "whichever is smaller" rule is gone for good.
    expect(screen.queryByText(/whichever of the two is smaller/)).not.toBeInTheDocument();
    expect(screen.queryByText(/ceiling on agent time/)).not.toBeInTheDocument();
  });

  it("keeps the schedule-check wording true when the work outruns the calendar", () => {
    // Compressed plan: the AI work needs MORE agent hours than the plan's
    // calendar span could hold. Under the retired rule the figure shown
    // would have been the calendar's 896; it is the work's 1,680.
    const plan = {
      ...basePlan(),
      aiUsage: aiUsage({
        workload: {
          ...aiUsage().workload,
          agents: 4,
          activeHoursPerDay: 8,
          workingDays: 28,
          agentHours: 1680,
        },
        assumptions: [
          {
            text: "1,680 active agent-hours from 840 human-equivalent effort-hours of AI-assigned work at 2 agent operating hours each. Agents are metered on the work, not on elapsed calendar time, so changing the schedule — review waits that stretch it, extra review capacity that compresses it — does not change these tokens or their cost.",
            source: "benchmark",
          },
          {
            text: "Schedule check: the plan's 28 elapsed working days hold 896 agent-hours at this staffing (4 agents × 8 active hours × 28 working days), fewer than the 1,680 the AI work needs — delivering it on this timeline needs more concurrent agents or longer agent days than the plan staffs. The token estimate follows the work either way; a shorter calendar does not make the work cheaper.",
            source: "derived",
          },
        ],
      }),
    };
    render(<AiOperatingPlan plan={plan} />);

    // The engine's two-way check is what explains the shortfall.
    expect(
      screen.getByText(
        /Schedule check: the plan's 28 elapsed working days hold 896 agent operating hours .* fewer than the 1,680 the AI work needs/,
      ),
    ).toBeInTheDocument();
    // The figure shown is the work's, not the calendar's.
    expect(screen.getByText(/1,680 agent operating hours in total/)).toBeInTheDocument();
    expect(screen.queryByText(/896 agent operating hours in total/)).not.toBeInTheDocument();
    // No sentence may claim the calendar caps or bills the agent time —
    // here that claim would understate the estimate by half.
    expect(screen.queryByText(/whichever of the two is smaller/)).not.toBeInTheDocument();
    expect(screen.queryByText(/is a ceiling on agent time/)).not.toBeInTheDocument();
    expect(screen.getByText(/not as a cap on them/)).toBeInTheDocument();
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

  // ---------------------------------------------------------------------
  // Pass-5 panel P1: a two-item plan printed "AI compute $86 / Human
  // supervision $890 / Review and verification $700 / Expected rework $280
  // / Total AI-related delivery cost $1,956" under "all lines are already
  // included in the plan total" — against a $1,911 plan total. A part
  // cannot exceed the whole.
  // ---------------------------------------------------------------------
  /** The real two-item shape from the fixture app, at engine precision. */
  function twoItemPlan(): PublicExecutionPlan {
    const base = basePlan();
    return {
      ...base,
      resources: [
        { ref: "agents", label: "Coding agents", type: "ai_agent", level: "na", quantity: 4 },
      ],
      packets: [
        { ...base.packets[0], id: "ITEM-1", effortHours: t(21, 30, 39) },
        { ...base.packets[0], id: "ITEM-2", effortHours: t(14, 20, 26) },
      ],
      assignments: [
        { packetId: "ITEM-1", resourceRef: "agents", share: 1, executionMode: "ai_generation" },
        { packetId: "ITEM-2", resourceRef: "agents", share: 1, executionMode: "ai_generation" },
      ],
      reviewChains: {},
      cost: {
        ...base.cost,
        labor: t(416, 832.5, 1249),
        ai: t(46, 86.39, 181),
        reviewer: t(300, 700, 1403),
        rework: t(123, 281.97, 490),
        coordination: t(5, 9.71, 16),
        total: t(890, 1910.57, 3339),
        assumptions: [
          "AI orchestration: 0.15 human hours per AI effort-hour (~8h at avg $111/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review. Asserted constant, not yet calibrated.",
        ],
      },
      aiUsage: aiUsage({
        cost: {
          byType: {},
          providerTotal: t(46, 86.39, 181),
          internalComputeUsd: zero(),
          subscriptionAllocationUsd: zero(),
          attributedTotal: t(46, 86.39, 181),
          incrementalTotal: t(46, 86.39, 181),
        },
      }),
    };
  }

  it("P1: the AI-related lines add to LESS than the plan total, and say so", () => {
    render(<AiOperatingPlan plan={twoItemPlan()} />);

    // Supervision is the 0.15 fraction re-applied to the plan's own 50 AI
    // effort-hours (= $832.50), not the prose's DISPLAY-rounded "~8h" ×
    // $111 = $888 that produced the impossible subtotal.
    expect(screen.getByText("$833")).toBeInTheDocument();
    expect(screen.queryByText("$890")).not.toBeInTheDocument();
    expect(screen.getByText("$1,901")).toBeInTheDocument();
    expect(screen.queryByText("$1,956")).not.toBeInTheDocument();

    // And the relationship to the plan total is stated, not asserted.
    expect(
      screen.getByText(
        /These lines are part of the plan's \$1,911 expected total — about 99% of it\. The remaining \$10 sits in the plan's other cost lines/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/all lines are already included in the plan total/),
    ).not.toBeInTheDocument();
  });

  // ---------------------------------------------------------------------
  // Evaluator panel P1: four component lines printed $850 + $13,500 +
  // $8,500 + $4,100 = $26,950 immediately above "part of the plan's $26,905
  // expected total … The remaining $30 sits in the plan's other cost
  // lines". The subtotal exceeded the total it claimed to sit inside, and
  // $26,950 + $30 ≠ $26,905. Cause: every line rounded on its own.
  // ---------------------------------------------------------------------
  /** Exactly those figures at engine precision, inside a $26,905 plan. */
  function evaluatorPlan(): PublicExecutionPlan {
    const base = twoItemPlan();
    return {
      ...base,
      // 500 + 398 = 898 AI effort-hours → 898 × 0.15 × $100 = $13,470.
      packets: [
        { ...base.packets[0], id: "ITEM-1", effortHours: t(350, 500, 700) },
        { ...base.packets[1], id: "ITEM-2", effortHours: t(280, 398, 560) },
      ],
      cost: {
        ...base.cost,
        labor: t(9_000, 14_000, 19_000),
        ai: t(500, 846, 1_400),
        reviewer: t(5_000, 8_459, 12_000),
        rework: t(2_000, 4_100, 6_000),
        coordination: t(20, 30, 40),
        total: t(16_000, 26_905, 38_000),
        assumptions: [
          "AI orchestration: 0.15 human hours per AI effort-hour (~135h at avg $100/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review.",
        ],
      },
      aiUsage: aiUsage({
        cost: {
          byType: {},
          providerTotal: t(500, 846, 1_400),
          internalComputeUsd: zero(),
          subscriptionAllocationUsd: zero(),
          attributedTotal: t(500, 846, 1_400),
          incrementalTotal: t(500, 846, 1_400),
        },
      }),
    };
  }

  const parseUsd = (text: string) => Number(text.replace(/[$,\s]/g, ""));

  it("P1: the evaluator's lines re-add to the displayed total, not past the plan total", () => {
    // Precondition: these are the figures that rounded upward on their own.
    expect([846, 13_470, 8_459, 4_100].map(roundBroadUsd)).toEqual([850, 13_500, 8_500, 4_100]);
    expect([846, 13_470, 8_459, 4_100].map(roundBroadUsd).reduce((a, b) => a + b, 0)).toBe(26_950);

    const { container } = render(<AiOperatingPlan plan={evaluatorPlan()} />);

    const cells = Array.from(container.querySelectorAll("dl dd")).map((node) =>
      parseUsd(node.textContent ?? ""),
    );
    const displayed = cells.slice(0, -1);
    const displayedTotal = cells[cells.length - 1];

    // One rounding source: whole dollars, allocated against their own sum.
    expect(displayed).toEqual([846, 13_470, 8_459, 4_100]);
    expect(displayed.reduce((a, b) => a + b, 0)).toBe(displayedTotal);
    expect(displayedTotal).toBe(26_875);

    // No line, and no subtotal, may exceed the total it sits inside.
    for (const value of displayed) expect(value).toBeLessThan(26_905);
    expect(displayedTotal).toBeLessThanOrEqual(26_905);
    expect(screen.queryByText("$26,950")).not.toBeInTheDocument();

    // And the remainder sentence closes on the SAME dollars: subtotal +
    // remainder = plan total, with no "100% of it" beside a live remainder.
    const sentence = screen.getByText(/These lines are part of the plan's/).textContent!;
    const stated = sentence.match(/plan's \$([\d,]+) expected total(.*?)remaining \$([\d,]+)/)!;
    expect(parseUsd(stated[3])).toBe(30);
    expect(displayedTotal + parseUsd(stated[3])).toBe(parseUsd(stated[1]));
    expect(stated[2]).toContain("nearly all of it");
    expect(sentence).not.toContain("100% of it");
  });

  it("P1: names review and rework as whole-plan buckets when people build some items", () => {
    const base = twoItemPlan();
    const mixed: PublicExecutionPlan = {
      ...base,
      resources: [
        ...base.resources,
        { ref: "eng", label: "Mid-level engineers", type: "engineer", level: "mid", quantity: 1 },
      ],
      assignments: [
        base.assignments[0],
        { packetId: "ITEM-2", resourceRef: "eng", share: 1, executionMode: "human" },
      ],
    };
    render(<AiOperatingPlan plan={mixed} />);
    expect(
      screen.getByText("All review in this plan, including the 1 item people build."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("All delivered work, AI-built and human-built."),
    ).toBeInTheDocument();
  });

  it("P1: drops the inclusion claim rather than printing a false one", () => {
    const base = twoItemPlan();
    // A plan whose review bucket alone dwarfs its recorded total: the copy
    // must state what each figure IS instead of claiming inclusion.
    const inconsistent: PublicExecutionPlan = {
      ...base,
      cost: { ...base.cost, reviewer: t(300, 9000, 12000) },
    };
    render(<AiOperatingPlan plan={inconsistent} />);
    expect(
      screen.getByText(/Each figure is a line from this plan's cost breakdown/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/These lines are part of the plan's/)).not.toBeInTheDocument();
  });
});

describe("honesty ledger: exact arithmetic is not a validated forecast", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  const check = (
    method: string,
    status: "passed" | "failed" | "unavailable",
    independentOfEffortEstimate = true,
  ) => ({ method, status, independentOfEffortEstimate, detail: `${method} detail.` });

  /** The shape a workspace with no recorded actuals actually produces. */
  const unbacked = () =>
    aiUsage({
      evidence: { calibrationApplied: false, recordedSampleSize: 0, note: "No AI-usage actuals" },
      validation: {
        status: "passed",
        revisions: 0,
        unresolved: [],
        scaleChecks: [
          check("burn_per_agent_hour", "passed", false),
          check("tokens_per_work_item", "passed"),
          check("token_partition", "passed"),
          check("company_history_burn", "unavailable", false),
          check("comparable_completed_projects", "unavailable"),
          check("repository_scale", "unavailable"),
        ],
      },
    });

  it("states plainly that the token volume rests on uncalibrated benchmarks", () => {
    const ledger = honestyLedger(unbacked());
    expect(ledger.assumed).toContain("The token volume is assumed");
    expect(ledger.assumed).toContain(
      "have not been calibrated against work your team has delivered",
    );
    // The arithmetic claim is scoped to the arithmetic, and says so.
    expect(ledger.measured).toContain("re-adds exactly");
    expect(ledger.measured).toContain("the only part of this estimate that has been verified");
  });

  it("withdraws even the arithmetic claim when the categories stop adding up", () => {
    const usage = unbacked();
    const ledger = honestyLedger({
      ...usage,
      reconciliation: {
        lines: [],
        billedInputTokens: 0,
        totalTokens: 1,
        providerTotalUsd: 1,
        reconciles: false,
        toolTokenTreatment: "…",
      },
    });
    expect(ledger.measured).toContain("do NOT re-add");
    expect(ledger.measured).not.toContain("re-adds exactly");
  });

  it("names the specific data that would fix it", () => {
    const ledger = honestyLedger(unbacked());
    expect(ledger.toImprove).toContain(
      "Record the actual agent hours and provider token usage against a completed analysis",
    );
    expect(ledger.toImprove).toContain("Three recorded analyses");
  });

  /**
   * The ledger used to print "of 6 independent checks, 3 could not run".
   * Most of those six are RATIOS with the effort estimate on both sides, so
   * they could not have disagreed with the figure whatever it was, and
   * counting them implied a scrutiny that never existed. What replaces it is
   * the number of routes that could reach a token band WITHOUT that estimate
   * — and the band itself, when there is one.
   */
  it("counts only the checks that could actually have disagreed", () => {
    const ledger = honestyLedger(unbacked());
    expect(ledger.assumed).not.toContain("independent checks behind this estimate");
    // No internal method names leak onto the primary surface, ever.
    expect(ledger.assumed).not.toContain("company_history_burn");
    expect(ledger.assumed).not.toContain("repository_scale");
    expect(ledger.measured).not.toContain("repository_scale");
  });

  it("switches to the calibrated wording once company history backs it", () => {
    const ledger = honestyLedger(
      aiUsage({
        evidence: { calibrationApplied: true, recordedSampleSize: 5, note: "Derived from 5" },
        validation: {
          status: "passed",
          revisions: 0,
          unresolved: [],
          scaleChecks: [check("company_history_burn", "passed", false)],
        },
      }),
    );
    expect(ledger.measured).toContain("calibrated to your own recorded usage from 5 completed analyses");
    // Still honest about the driver that is STILL a benchmark: calibrating
    // the burn rate does not measure how long agents run.
    expect(ledger.assumed).toContain("How long agents run per hour of delivered work is still a benchmark");
    expect(ledger.toImprove).toContain("AI-assigned effort-hours and item counts");
  });

  it("falls back to the labeled assumption on payloads stored before the ledger", () => {
    const legacy = aiUsage({
      assumptions: [
        { text: "Per-loop token sizes calibrated to measured company burn of 700k tokens per active agent-hour.", source: "company_history" },
      ],
    });
    expect(legacy.evidence).toBeUndefined();
    expect(honestyLedger(legacy).measured).toContain("calibrated to your own recorded usage");
    // …and with neither signal it never claims a calibration.
    expect(honestyLedger(aiUsage()).measured).toContain("the only part of this estimate that has been verified");
    // No scaleChecks recorded means no counts are invented.
    expect(honestyLedger(aiUsage()).assumed).not.toContain("independent checks");
  });

  it("shows the ledger on the primary surface, not behind a disclosure", () => {
    render(<AiOperatingPlan plan={{ ...basePlan(), aiUsage: unbacked() }} />);
    const assumed = screen.getByText(/The token volume is assumed/);
    expect(assumed).toBeInTheDocument();
    // Nothing between this text and the panel root may be a <details>.
    let node: HTMLElement | null = assumed;
    while (node !== null) {
      expect(node.tagName.toLowerCase()).not.toBe("details");
      node = node.parentElement;
    }
    expect(screen.getByText(/Measured:/)).toBeInTheDocument();
    expect(screen.getByText(/To improve it:/)).toBeInTheDocument();
  });

  it("itemises the full check list only inside the existing disclosure", () => {
    render(<AiOperatingPlan plan={{ ...basePlan(), aiUsage: unbacked() }} />);
    const heading = screen.getByText(/What was checked, and what could not be \(6 checks\)/);
    // One disclosure, the estimate's own — not a second one beside it.
    expect(heading.closest("details")).not.toBeNull();
    expect(document.querySelectorAll("details")).toHaveLength(1);
    // "No data" replaces the raw status so absence reads as absence.
    expect(screen.getAllByText("No data")).toHaveLength(3);
    expect(
      screen.getByText(/were not approximated or skipped\s+quietly/),
    ).toBeInTheDocument();
  });

  it("states the tool-token treatment beside the token table", () => {
    const usage = unbacked();
    render(
      <AiOperatingPlan
        plan={{
          ...basePlan(),
          aiUsage: {
            ...usage,
            reconciliation: {
              lines: [],
              billedInputTokens: 102_000_000,
              totalTokens: 530_000_000,
              providerTotalUsd: 1004,
              reconciles: true,
              toolTokenTreatment:
                "Tool definitions and tool results are their own category, billed at the input rate.",
            },
          },
        }}
      />,
    );
    expect(
      screen.getByText(/Tool definitions and tool results are their own category/),
    ).toBeInTheDocument();
    expect(screen.getByText(/These rows re-add to the totals above exactly/)).toBeInTheDocument();
  });
});

describe("supervisionUsd (pass-5 P1: rounded prose is not an input)", () => {
  const assumption =
    "AI orchestration: 0.15 human hours per AI effort-hour (~8h at avg $111/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review.";

  it("re-applies the fraction to the plan's real AI effort hours", () => {
    // 50 × 0.15 × 111 = 832.50, not the prose's 8 × 111 = 888.
    expect(supervisionUsd([assumption], 50)).toBeCloseTo(832.5, 2);
  });

  it("falls back to the stated hours when the plan has no AI effort", () => {
    expect(supervisionUsd([assumption], 0)).toBe(888);
  });

  it("still reads older phrasings that carry no fraction", () => {
    expect(
      supervisionUsd(["AI orchestration: priced at (~140h at avg $92/h) as labor."], 50),
    ).toBe(140 * 92);
  });

  it("returns null when no supervision assumption is recorded", () => {
    expect(supervisionUsd(["Coordination overhead: k=0.05 across 2 people."], 50)).toBeNull();
  });
});

describe("aiEffortHours", () => {
  it("share-weights expected effort over AI-executed items only", () => {
    const base = basePlan();
    const plan: PublicExecutionPlan = {
      ...base,
      packets: [
        { ...base.packets[0], id: "a", effortHours: t(21, 30, 39) },
        { ...base.packets[0], id: "b", effortHours: t(14, 20, 26) },
      ],
      assignments: [
        { packetId: "a", resourceRef: "agents", share: 1, executionMode: "ai_generation" },
        { packetId: "b", resourceRef: "agents", share: 0.5, executionMode: "ai_generation" },
        { packetId: "b", resourceRef: "eng", share: 0.5, executionMode: "human" },
      ],
    };
    expect(aiEffortHours(plan)).toBe(40);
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
    // Direction-neutral: a measured company burn BELOW the benchmark now
    // revises downward, so naming a direction would be a false claim about
    // the figure beside it.
    expect(
      screen.getByText(
        /The initial estimate was adjusted by an independent plausibility check before this figure was published\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/revised upward/)).not.toBeInTheDocument();

    const unresolved = {
      ...basePlan(),
      aiUsage: aiUsage({
        validation: {
          status: "unresolved",
          revisions: 3,
          unresolved: [
            "928 agent operating hours per work item across 3 items, against an upper bound of 500 for medium work.",
          ],
          highestValueMissingInput:
            "Connect the repository this work lands in, or declare its size.",
        },
      }),
    };
    rerender(<AiOperatingPlan plan={unresolved} />);
    // Three separate statements, not one spliced sentence.
    //
    // This used to read `Provide ${unresolved[0]} to tighten it.`, which was
    // fine only while the engine put a short noun phrase in that array. It
    // put a full sentence there — code-prefixed — and the page rendered
    // "Provide INDEPENDENT_SCALE_MISMATCH: 928 agent operating hours … to
    // resolve. to tighten it." (VP evaluator, on the rendered page). This
    // fixture now carries what the engine ACTUALLY emits, which is the only
    // reason the old assertion passed while the product was broken.
    expect(
      screen.getByText(/An independent check could not confirm this figure/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/928 agent operating hours per work item/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Connect the repository this work lands in/),
    ).toBeInTheDocument();
    // And no raw enum reaches the reader.
    expect(document.body.textContent).not.toMatch(/[A-Z]{4,}_[A-Z_]{3,}/);
    // The claim that a range was widened is only made where it is true —
    // the engine widens the band on an unresolved estimate, so the sentence
    // describes the number beside it rather than a change nobody made.
    expect(document.body.textContent).toContain("wider than a validated one");
  });
});

/**
 * TASK 2 — the AI cost is RECONCILED, not merely invariant.
 *
 * Earlier work pinned that the AI bill does not move when only the schedule
 * moves (packages/core declared-review-capacity.test.ts). That is
 * invariance, not correctness: a figure can be perfectly stable and still
 * wrong. This block recomputes a REAL rendered figure from the token-type
 * table and the stated rates, so the arithmetic behind the headline dollars
 * is pinned rather than asserted in prose.
 *
 * The subject is the analysis reproduced on the fixture app: an 8-item
 * settlement backlog at $20,000 / 10 weeks, plan ai_heavy@0.7, whose stored
 * payload carried exactly these tokens, rates and dollars.
 */
describe("AI compute cost reconciles to tokens x rates", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  /** Rates the engine stated on that analysis, $ per 1M tokens. */
  const RATES = {
    uncachedInput: 2,
    cachedRead: 0.2,
    cacheWrite: 2.5,
    // Tool traffic is INPUT to the model, and is billed at the input rate.
    tool: 2,
    output: 10,
  } as const;

  /** Expected tokens by type, exactly as the payload carried them. */
  const TOKENS = {
    uncachedInput: 72_683_520,
    cachedRead: 416_000_000,
    cacheWrite: 49_920_000,
    tool: 121_139_200,
    output: 30_284_800,
  } as const;

  /** ...and the dollars the engine derived from them. */
  const COST = {
    uncachedInput: 145.36704,
    cachedRead: 83.2,
    cacheWrite: 124.8,
    tool: 242.2784,
    output: 302.848,
  } as const;

  const PROVIDER_TOTAL = 898.49344;

  function reconciledUsage(): PublicAiUsageEstimate {
    return aiUsage({
      workload: {
        agents: 4,
        activeHoursPerDay: 8,
        workingDays: 103,
        agentHours: 1_040,
        loops: 8_320,
        tokensByType: {
          uncachedInput: t(40_185_600, TOKENS.uncachedInput, 161_200_000),
          cachedRead: t(249_600_000, TOKENS.cachedRead, 665_600_000),
          cacheWrite: t(29_952_000, TOKENS.cacheWrite, 79_872_000),
          tool: t(60_278_400, TOKENS.tool, 290_160_000),
          output: t(15_069_600, TOKENS.output, 64_480_000),
        },
        totalTokens: t(395_085_600, 690_027_520, 1_261_312_000),
      },
      cost: {
        byType: {
          uncachedInput: t(80.3712, COST.uncachedInput, 322.4),
          cachedRead: t(49.92, COST.cachedRead, 133.12),
          cacheWrite: t(74.88, COST.cacheWrite, 199.68),
          tool: t(120.5568, COST.tool, 580.32),
          output: t(150.696, COST.output, 644.8),
        },
        providerTotal: t(476.424, PROVIDER_TOTAL, 1_880.32),
        internalComputeUsd: zero(),
        subscriptionAllocationUsd: zero(),
        attributedTotal: t(476.424, PROVIDER_TOTAL, 1_880.32),
        incrementalTotal: t(476.424, PROVIDER_TOTAL, 1_880.32),
      },
      modelMix: [{ modelId: "anthropic/claude-sonnet-5", share: 1 }],
      assumptions: [
        {
          text: "Token rates $2/M input, $10/M output, $0.20/M cache read, $2.50/M cache write (pricing snapshot).",
          source: "pricing_snapshot",
        },
        {
          text: "Cache-read and cache-write rates (10% and 125% of the input rate) derived from pricing snapshot; provide them in the AI cost profile to override.",
          source: "derived",
        },
      ],
    });
  }

  it("prices every token type at the rate the page states for it", () => {
    for (const key of ["uncachedInput", "cachedRead", "cacheWrite", "tool", "output"] as const) {
      expect(TOKENS[key] * (RATES[key] / 1_000_000), key).toBeCloseTo(COST[key], 6);
    }
  });

  it("adds the five token types to the provider total, and to the tokens shown", () => {
    const dollars = Object.values(COST).reduce((sum, value) => sum + value, 0);
    expect(dollars).toBeCloseTo(PROVIDER_TOTAL, 6);
    const tokens = Object.values(TOKENS).reduce((sum, value) => sum + value, 0);
    expect(tokens).toBe(690_027_520);
  });

  it("carries the provider total through attribution to the headline figure", () => {
    const usage = reconciledUsage();
    // No internal inference, no subscription and no committed spend on this
    // workspace: attributed = incremental = provider, and the headline is
    // provider + internal compute.
    expect(usage.cost.attributedTotal.expected).toBeCloseTo(PROVIDER_TOTAL, 6);
    expect(usage.cost.incrementalTotal.expected).toBeCloseTo(PROVIDER_TOTAL, 6);
    const headlineExact =
      usage.cost.providerTotal.expected + usage.cost.internalComputeUsd.expected;
    expect(headlineExact).toBeCloseTo(PROVIDER_TOTAL, 6);
    // ...and the displayed dollars are that same figure at the section's own
    // broad-assumption rounding, not a separately derived number.
    expect(roundBroadUsd(headlineExact)).toBe(900);
  });

  it("renders the reconciled figures — headline, and every row of the token table", () => {
    render(<AiOperatingPlan plan={{ ...basePlan(), aiUsage: reconciledUsage() }} />);
    expect(screen.getByText("690 million tokens")).toBeInTheDocument();
    expect(screen.getByText("$900")).toBeInTheDocument();
    // Each row: the tokens, and the dollars those tokens buy at the rate the
    // assumptions state for them.
    for (const [label, tokens, dollars] of [
      ["Fresh input", "73 million", "$150"],
      // Under $100 the section rounds to the dollar, not to the nearest $10.
      ["Cached context re-reads", "416 million", "$83"],
      ["Cache writes", "50 million", "$120"],
      ["Tool calls and results", "121 million", "$240"],
      ["Output (incl. reasoning)", "30 million", "$300"],
    ] as const) {
      const row = screen.getByText(label).closest("tr")!;
      expect(row.textContent, label).toContain(tokens);
      expect(row.textContent, label).toContain(dollars);
    }
  });

  it("states the pricing source of the figure, and what part of it is derived", () => {
    render(<AiOperatingPlan plan={{ ...basePlan(), aiUsage: reconciledUsage() }} />);
    expect(
      screen.getByText(
        /Pricing source: provider list prices, from the dated model-pricing snapshot\./,
      ),
    ).toBeInTheDocument();
    // Cache read + cache write = $208 of $898.49 — 23% of the figure, priced
    // at rates the snapshot does not publish.
    expect(
      screen.getByText(/derived from the input rate and carry 23% of this figure/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No internal inference rate and no subscription allocation are on file/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/None of it rides committed spend, so all of it is new money/),
    ).toBeInTheDocument();
  });

  it("labels a contract rate, an internal rate, a subscription and committed spend when they apply", () => {
    const usage = reconciledUsage();
    render(
      <AiOperatingPlan
        plan={{
          ...basePlan(),
          aiUsage: {
            ...usage,
            cost: {
              ...usage.cost,
              internalComputeUsd: t(400, 800, 1_600),
              subscriptionAllocationUsd: t(200, 200, 200),
              attributedTotal: t(1_076.424, 1_898.49344, 3_680.32),
              incrementalTotal: t(600, 1_000, 1_800),
            },
            assumptions: [
              {
                text: "Token rates $1.6/M input, $8/M output, $0.16/M cache read, $2.00/M cache write, 20% contract discount (your AI cost profile).",
                source: "customer_input",
              },
            ],
          },
        }}
      />,
    );
    expect(
      screen.getByText(
        /Pricing source: your company's contract rates, including the 20% discount, from the AI cost profile\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /It also includes the internal inference rate you provided and this project's allocated share of your subscription\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Part of it rides committed spend you have already agreed/),
    ).toBeInTheDocument();
    // Cache rates were provided here, so nothing is claimed to be derived.
    expect(screen.queryByText(/derived from the input rate/)).not.toBeInTheDocument();
  });

  it("claims no provenance at all when the payload never recorded one", () => {
    // Payloads stored before the engine emitted its rate assumption. Naming
    // a category here would assert exactly the kind of unsupported
    // provenance this line exists to prevent.
    const usage = reconciledUsage();
    render(
      <AiOperatingPlan
        plan={{ ...basePlan(), aiUsage: { ...usage, assumptions: [] } }}
      />,
    );
    expect(
      screen.getByText(
        /Pricing source: not recorded on this estimate — recompute the analysis to capture it\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/provider list prices/)).not.toBeInTheDocument();
    expect(screen.queryByText(/derived from the input rate/)).not.toBeInTheDocument();
  });

  it("says so plainly when no published price backed the rates", () => {
    const usage = reconciledUsage();
    render(
      <AiOperatingPlan
        plan={{
          ...basePlan(),
          aiUsage: {
            ...usage,
            assumptions: [
              {
                text: "Token rates $3/M input, $15/M output, $0.30/M cache read, $3.75/M cache write (fallback public rates).",
                source: "benchmark",
              },
            ],
          },
        }}
      />,
    );
    expect(
      screen.getByText(
        /Pricing source: benchmark fallback rates — no published price was available for this model\./,
      ),
    ).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// What the forecast rests on (schema 1.11.0): the two facts the standard
// requires in the open, the drivers that most move the figure, and the
// measured-versus-inferred count behind them.
// ---------------------------------------------------------------------------

const DRIVER_DEFAULTS = {
  source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
  reason: "Why this value for this project, in a sentence long enough to be one.",
  companySpecific: false,
  swingFactor: "what would move it",
};

function driver(
  over: Partial<PublicAiInferredDriver> & Pick<PublicAiInferredDriver, "key">,
): PublicAiInferredDriver {
  return {
    label: over.key,
    unit: "tokens",
    range: t(1, 1, 1),
    origin: "generic_benchmark",
    ...DRIVER_DEFAULTS,
    ...over,
  } as PublicAiInferredDriver;
}

describe("materialDrivers (computed, never a curated list)", () => {
  it("puts an unresolved driver first, then the widest range, and drops the model mix", () => {
    const ranked = materialDrivers([
      driver({ key: "cacheHitShare", range: t(0.9, 0.9, 0.9) }),
      driver({ key: "cachedContextPerLoop", range: t(30_000, 50_000, 90_000) }),
      // A model mix is reported by name on the facts line; it carries no
      // range at all, so it can never be "where the uncertainty lives".
      driver({ key: "modelMix", range: t(1, 1, 1), origin: "workspace_configuration" }),
      driver({
        key: "reasoningTokensPerLoop",
        origin: "unresolved",
        unresolvedReason: "No model here bills reasoning on its own line.",
      }),
      driver({ key: "retryRate", unit: "multiplier", range: t(1.15, 1.3, 1.55) }),
    ]);
    expect(ranked.map((d) => d.key)).toEqual([
      "reasoningTokensPerLoop",
      "cachedContextPerLoop",
      "retryRate",
    ]);
  });

  it("prefers the company-specific value when two ranges are equally wide", () => {
    const ranked = materialDrivers(
      [
        driver({ key: "retryRate", range: t(1, 2, 4) }),
        driver({
          key: "cachedContextPerLoop",
          range: t(1, 2, 4),
          origin: "connected_repository",
          companySpecific: true,
        }),
      ],
      1,
    );
    expect(ranked[0].key).toBe("cachedContextPerLoop");
  });

  it("returns nothing at all on a payload that predates the drivers", () => {
    expect(materialDrivers(undefined)).toEqual([]);
  });
});

describe("driverValueText", () => {
  it("states tokens, multipliers and shares in their own units", () => {
    expect(
      driverValueText(driver({ key: "cachedContextPerLoop", range: t(30_000, 50_000, 90_000) })),
    ).toBe("50 thousand tokens, ranging 30 thousand tokens–90 thousand tokens");
    expect(
      driverValueText(
        driver({
          key: "retryRate",
          unit: "multiplier on non-cached tokens",
          range: t(1.15, 1.3, 1.55),
        }),
      ),
    ).toBe("×1.3, ranging ×1.15–×1.55");
    expect(
      driverValueText(driver({ key: "cacheHitShare", unit: "fraction", range: t(0.9, 0.9, 0.9) })),
    ).toBe("90%");
  });

  it("renders no number at all for an unresolved driver", () => {
    expect(
      driverValueText(
        driver({ key: "reasoningTokensPerLoop", origin: "unresolved", unresolvedReason: "x" }),
      ),
    ).toBeNull();
  });
});

describe("repositoryScaleSentence (the largest single term)", () => {
  it("says plainly that nothing varied it when no repository is connected", () => {
    const sentence = repositoryScaleSentence({
      scale: "unknown",
      linesOfCode: null,
      sizedTheContext: false,
      basis: "No repository was connected when this analysis ran.",
    })!;
    expect(sentence).toContain("largest single term");
    expect(sentence).toContain("flat benchmark that no attribute of this project varied");
  });

  it("names the repository that sized it once one is connected", () => {
    const sentence = repositoryScaleSentence({
      scale: "very_large",
      linesOfCode: 1_800_000,
      sizedTheContext: true,
      basis: "80k tokens per loop from 1.8M lines of source.",
    })!;
    expect(sentence).toContain("1,800k lines of source, a very large codebase");
    expect(sentence).toContain("not from a flat benchmark");
  });

  it("claims nothing on a payload stored before the repository reading existed", () => {
    expect(repositoryScaleSentence(undefined)).toBeNull();
  });
});

describe("independentCheckSentence (a band, never a verdict)", () => {
  it("says nothing could check the size when no route was independent", () => {
    const sentence = independentCheckSentence({
      routes: [],
      independentBand: null,
      independentRouteCount: 0,
      agrees: null,
    })!;
    expect(sentence).toContain("without reusing the effort estimate");
    expect(sentence).toContain("would not have been caught");
  });

  it("quotes the band, so a reader can weigh it against their own number", () => {
    const sentence = independentCheckSentence({
      routes: [],
      independentBand: t(200_000_000, 400_000_000, 900_000_000),
      independentRouteCount: 2,
      agrees: true,
    })!;
    expect(sentence).toContain("2 methods that an error in the effort estimate could not move");
    expect(sentence).toContain("between 200 million and 900 million tokens");
    expect(sentence).toContain("sits inside that range");
  });

  it("says so, in capitals, when the published figure falls outside the band", () => {
    const sentence = independentCheckSentence({
      routes: [],
      independentBand: t(10_000_000, 20_000_000, 40_000_000),
      independentRouteCount: 1,
      agrees: false,
    })!;
    expect(sentence).toContain("One method");
    expect(sentence).toContain("sits OUTSIDE that range");
  });

  it("claims nothing on a payload stored before the routes existed", () => {
    expect(independentCheckSentence(undefined)).toBeNull();
  });
});

describe("inputProvenanceSentence (measured vs inferred, counted not claimed)", () => {
  it("counts each origin into the bucket its evidence supports", () => {
    const sentence = inputProvenanceSentence([
      driver({ key: "aiAssignedItems", origin: "customer_input", companySpecific: true }),
      driver({ key: "assignedAgents", origin: "workspace_configuration", companySpecific: true }),
      driver({ key: "cachedContextPerLoop", origin: "connected_repository", companySpecific: true }),
      driver({ key: "retryRate" }),
      driver({ key: "reviewIterationRate" }),
      driver({ key: "reasoningTokensPerLoop", origin: "unresolved", unresolvedReason: "x" }),
    ])!;
    expect(sentence).toBe(
      "Of the 6 values behind it, 1 was measured on your own delivery, 2 came from what you entered, 2 are benchmarks that apply to every company equally, and 1 could not be established at all.",
    );
  });

  it("says none were measured rather than printing a zero", () => {
    expect(inputProvenanceSentence([driver({ key: "retryRate" })])!).toContain(
      "none were measured on your own delivery",
    );
  });
});

describe("the two facts that may not sit behind a disclosure", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  const withEvidence = () =>
    aiUsage({
      repository: {
        scale: "unknown",
        linesOfCode: null,
        sizedTheContext: false,
        basis: "No repository was connected when this analysis ran.",
      },
      inferredDrivers: [
        driver({ key: "cachedContextPerLoop", range: t(30_000, 50_000, 90_000) }),
        driver({ key: "retryRate", unit: "multiplier", range: t(1.15, 1.3, 1.55) }),
      ],
      validation: {
        status: "passed",
        revisions: 0,
        unresolved: [],
        topDown: {
          routes: [],
          independentBand: t(200_000_000, 400_000_000, 900_000_000),
          independentRouteCount: 1,
          agrees: true,
        },
      },
    });

  it("renders the repository state and the independent band with nothing expanded", () => {
    render(<AiOperatingPlan plan={{ ...basePlan(), aiUsage: withEvidence() }} />);
    for (const text of [
      /largest single term here — the code context re-read every loop — is a flat benchmark/,
      /between 200 million and 900 million tokens/,
    ]) {
      let node: HTMLElement | null = screen.getByText(text);
      expect(node).toBeInTheDocument();
      while (node !== null) {
        expect(node.tagName.toLowerCase()).not.toBe("details");
        node = node.parentElement;
      }
    }
  });

  it("names the drivers that most move the figure, with their ranges", () => {
    render(<AiOperatingPlan plan={{ ...basePlan(), aiUsage: withEvidence() }} />);
    expect(screen.getByText("What most moves this figure")).toBeInTheDocument();
    const rows = [...document.querySelectorAll("li")].map((li) => li.textContent ?? "");
    expect(rows).toContain(
      "cachedContextPerLoop — 50 thousand tokens, ranging 30 thousand tokens–90 thousand tokens. What would move it.",
    );
    expect(rows.some((row) => row.startsWith("retryRate — ×1.3, ranging ×1.15–×1.55."))).toBe(
      true,
    );
  });

  it("states agents, operating intensity, duration and model on one line", () => {
    render(<AiOperatingPlan plan={{ ...basePlan(), aiUsage: withEvidence() }} />);
    expect(
      screen.getByText(
        "4 agents running at once · 8 active hours each per working day · 25 working days · 6,400 execution loops · claude-sonnet-4-5",
      ),
    ).toBeInTheDocument();
  });

  it("says nothing about either when the payload predates them", () => {
    render(<AiOperatingPlan plan={{ ...basePlan(), aiUsage: aiUsage() }} />);
    expect(screen.queryByText(/flat benchmark/)).not.toBeInTheDocument();
    expect(screen.queryByText(/could not be established/)).not.toBeInTheDocument();
    expect(screen.queryByText("What most moves this figure")).not.toBeInTheDocument();
  });
});

describe("plainEngineWording", () => {
  it("rewrites our words for the customer's, and never touches a number", () => {
    expect(
      plainEngineWording(
        "Per-loop token sizes calibrated to measured company burn of 700k tokens per active agent-hour.",
      ),
    ).toBe(
      "Per-loop token sizes calibrated to measured company consumption of 700k tokens per agent operating hour.",
    );
    expect(plainEngineWording("Burn rate revised ×1.20 by estimate validation.")).toBe(
      "Consumption rate revised ×1.20 by estimate validation.",
    );
    expect(
      plainEngineWording("Bottom-up 284M tokens vs 300M (agent-hours × sustained burn)."),
    ).toBe("Work-based 284M tokens vs 300M (agent operating hours × sustained consumption).");
  });

  it("leaves unrelated prose alone", () => {
    expect(plainEngineWording("Sunburn is not a token category.")).toBe(
      "Sunburn is not a token category.",
    );
  });
});
