// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type AnalysisResponse,
  type PublicExecutionPlan,
  type PublicPlanPhase,
} from "@cba/contracts";

import { OutcomeSummary } from "./OutcomeSummary";

const t = (optimistic: number, expected: number, pessimistic: number) => ({
  optimistic,
  expected,
  pessimistic,
});

function analysis(): AnalysisResponse {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  return AnalysisResponseSchema.parse(fixture.data);
}

function plan(id = "balanced_hybrid@0.7"): PublicExecutionPlan {
  return analysis().scenarioSet.candidates.find((candidate) => candidate.id === id)!;
}

function phases(): PublicPlanPhase[] {
  return [
    {
      index: 0,
      name: "Foundation",
      startWeek: 0,
      finishWeek: 2.4,
      packetIds: ["PORT-101"],
      dependsOnPhaseIndexes: [],
      humanRoles: ["Senior engineers"],
      aiAssisted: false,
      cost: t(2000, 4000, 7000),
      parallelWithPrevious: false,
      risks: [],
    },
    {
      index: 1,
      name: "Build — backend",
      startWeek: 2.4,
      finishWeek: 6.87,
      packetIds: ["PORT-102", "PORT-103"],
      dependsOnPhaseIndexes: [0],
      humanRoles: ["Senior engineers", "Staff engineer (review rotation)"],
      aiAssisted: true,
      aiNote: "AI-assisted: implementation and tests for 2 items (human review required)",
      cost: t(3732.9, 5952.87, 10592.31),
      parallelWithPrevious: false,
      risks: [],
    },
  ];
}

const ITEM_TITLES = {
  "PORT-101": "Auth migration",
  "PORT-102": "Billing portal",
  "PORT-103": "Usage dashboard",
};

function renderHero(planOverrides: Partial<PublicExecutionPlan> = {}) {
  return render(
    <OutcomeSummary
      analysis={analysis()}
      plan={{ ...plan(), ...planOverrides }}
      capacityReviewHoursPerWeek={null}
      itemTitles={ITEM_TITLES}
    />,
  );
}

describe("OutcomeSummary recommended-approach hero", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("derives the approach from the template family", () => {
    renderHero();
    expect(
      screen.getByRole("heading", {
        name: "Recommended approach: Human-led delivery with AI-assisted implementation",
      }),
    ).toBeInTheDocument();
  });

  it("names human-led security when policy keeps items human-owned", () => {
    renderHero({ policyReroutedPacketIds: ["PORT-102"] });
    expect(
      screen.getByRole("heading", {
        name: "Recommended approach: Human-led architecture and security with AI-assisted implementation",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/“Billing portal” — company policy keeps security-sensitive work human-owned/),
    ).toBeInTheDocument();
  });

  it("names human-owned work even when no policy reroute took it from AI", () => {
    // An AI plan that leaves an item to engineers on suitability grounds must
    // still say WHICH item — the customer cannot otherwise tell what the
    // engineers are for.
    const base = plan();
    const aiIds = new Set(
      base.assignments
        .filter((a) => a.executionMode === "ai_generation")
        .map((a) => a.packetId),
    );
    const humanOnly = base.assignments.find((a) => !aiIds.has(a.packetId));
    expect(humanOnly, "fixture has an entirely human-owned item").toBeDefined();
    renderHero({ policyReroutedPacketIds: [] });
    expect(
      screen.getByText(
        new RegExp(
          `“${ITEM_TITLES[humanOnly!.packetId as keyof typeof ITEM_TITLES]}”[^]*poor fit for AI generation`,
        ),
      ),
    ).toBeInTheDocument();
  });

  it("derives an engineer-led approach and an all-human AI line", () => {
    render(
      <OutcomeSummary
        analysis={analysis()}
        plan={plan("engineer_only@1")}
        capacityReviewHoursPerWeek={null}
        itemTitles={ITEM_TITLES}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Recommended approach: Engineer-led delivery" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/none — implementation in this plan is all-human/),
    ).toBeInTheDocument();
  });

  it("says what happens first and next from the derived phases", () => {
    renderHero({ phases: phases() });
    expect(screen.getByText(/Foundation — “Auth migration”\./)).toBeInTheDocument();
    expect(screen.getByText(/Build — backend\./)).toBeInTheDocument();
    expect(screen.getByText(/Senior engineers, Staff engineer \(review rotation\)\./)).toBeInTheDocument();
  });

  it("names the critical-path phase as the main bottleneck", () => {
    renderHero({ phases: phases() });
    expect(
      screen.getByText(
        /The “Build — backend” phase — it carries the critical path, so delays there move the end date\./,
      ),
    ).toBeInTheDocument();
  });

  it("calls out staff review capacity as the bottleneck on reviewer-bound plans", () => {
    renderHero({
      phases: phases(),
      warnings: [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays items more than execution does.",
      ],
    });
    expect(
      screen.getByText(/Staff-engineer review capacity — AI output waits for human review\./),
    ).toBeInTheDocument();
  });

  it("points the next action at the review queue when a decision is pending", () => {
    renderHero();
    expect(
      screen.getByText(/Approve or reject this plan in the review queue\./),
    ).toBeInTheDocument();
  });

  it("prioritizes confirming AI-usage inputs when validation is unresolved", () => {
    const base = plan();
    renderHero({
      aiUsage: {
        workload: {
          agents: 2,
          activeHoursPerDay: 8,
          workingDays: 25,
          agentHours: 400,
          loops: 3200,
          tokensByType: {
            uncachedInput: t(1, 1, 1),
            cachedRead: t(1, 1, 1),
            cacheWrite: t(1, 1, 1),
            tool: t(1, 1, 1),
            output: t(1, 1, 1),
          },
          totalTokens: t(5, 5, 5),
        },
        cost: {
          byType: {},
          providerTotal: t(100, 200, 400),
          internalComputeUsd: t(0, 0, 0),
          subscriptionAllocationUsd: t(0, 0, 0),
          attributedTotal: t(100, 200, 400),
          incrementalTotal: t(100, 200, 400),
        },
        modelMix: [{ modelId: base.aiModelId ?? "claude-sonnet-4-5", share: 1 }],
        assumptions: [],
        validation: { status: "unresolved", revisions: 3, unresolved: ["a burn rate"] },
      },
    });
    expect(
      screen.getByText(/Confirm the AI usage inputs .* so the AI estimate can be validated\./),
    ).toBeInTheDocument();
  });

  it("offers the cheapest lever with numbers when a target is exceeded", () => {
    renderHero({
      withinTargets: false,
      targetOverages: [
        {
          target: "deadline",
          limitValue: 6,
          actualValue: 6.87,
          overBy: 0.87,
          overPct: 0.145,
          unit: "weeks",
        },
      ],
    });
    expect(
      screen.getByText(
        /Extend the deadline by about 4 working days \(to 6 weeks and 4 working days\), or reduce scope, to bring this plan within targets\./,
      ),
    ).toBeInTheDocument();
  });
});
