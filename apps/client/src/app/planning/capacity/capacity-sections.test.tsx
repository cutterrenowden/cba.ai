// @vitest-environment jsdom
/**
 * Capacity board coherence (audit BL-17): one precision rule matching the
 * engine's own round2 prose, honest unit labels (register BLR-06), metric
 * scopes named (BLR-04), and the visible review-rotation derivation
 * (BLR-05). Rendering-level assertions use the same fixture shapes the
 * page receives from the contracts.
 */
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  InternPlanningCard,
  PeopleCapacitySection,
  ReviewHeadroomCard,
  ReviewerCapacityCard,
  formatCapacityHours,
  mentorDerivationLine,
  reviewerDerivationLine,
  reviewerDistinctionLine,
} from "./capacity-sections";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("formatCapacityHours (BLR-07: one precision per card)", () => {
  it("prints the engine's round2 representation verbatim", () => {
    expect(formatCapacityHours(4.15)).toBe("4.15");
    expect(formatCapacityHours(3.2)).toBe("3.2");
    expect(formatCapacityHours(0.95)).toBe("0.95");
    expect(formatCapacityHours(704)).toBe("704");
  });
});

describe("reviewerDerivationLine (BLR-05)", () => {
  it("shows the engine's review-hours multiplication", () => {
    expect(
      reviewerDerivationLine({
        label: "Staff engineer (review rotation)",
        headcount: 1,
        reviewHoursPerWeek: 4,
        availabilityPct: 0.8,
        allocationPct: 0,
      }),
    ).toBe(
      "Staff engineer (review rotation): 1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk",
    );
  });
});

describe("mentorDerivationLine (04-cto-v2-N3: the last un-derived capacity number)", () => {
  it("shows the engine's mentor-hours multiplication", () => {
    expect(
      mentorDerivationLine({
        label: "Staff engineer (review rotation)",
        headcount: 1,
        mentorHoursPerWeek: 8,
        availabilityPct: 0.8,
      }),
    ).toBe(
      "Staff engineer (review rotation): 1 × 8 mentor h/wk × 80% availability = 6.4 h/wk",
    );
  });
});

describe("InternPlanningCard (BLR-06: total hours, not hrs/wk)", () => {
  it("labels intern-suitable work as total hours across the backlog", () => {
    render(
      <InternPlanningCard
        internPlanning={{
          mentorHoursPerWeekAvailable: 6.4,
          supportedByMentorCapacity: 1,
          internSuitableHours: 704,
          supportedByWorkVolume: 4,
          recommendedInternRange: [1, 1],
          notes: [],
        }}
      />,
    );
    expect(
      screen.getByText(/Intern-suitable work available: 704 hrs \(total across backlog\)/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/704.*hrs\/wk/)).not.toBeInTheDocument();
  });
});

describe("ReviewerCapacityCard (BLR-04: metric scopes named)", () => {
  it("names the committed-plans basis and glosses AI packets", () => {
    render(
      <ReviewerCapacityCard
        reviewer={{ availableHoursPerWeek: 3.2, requiredHoursPerWeek: 0, maxAiPacketsPerWeek: 1 }}
        derivation={[
          {
            label: "Staff engineer (review rotation)",
            headcount: 1,
            reviewHoursPerWeek: 4,
            availabilityPct: 0.8,
            allocationPct: 0.5,
          },
          { label: "Coding agents", headcount: 4, reviewHoursPerWeek: 0, availabilityPct: 1, allocationPct: 0 },
        ]}
      />,
    );
    expect(screen.getByText("Required by committed plans (hrs/wk)")).toBeInTheDocument();
    expect(screen.getByText(/reviewable units of agent work/i)).toBeInTheDocument();
    // Only profiles that contribute review hours appear in the derivation.
    expect(
      screen.getByText(/1 × 4 dedicated review h\/wk × 80% availability = 3\.2 h\/wk/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Coding agents:/)).not.toBeInTheDocument();
    // Total-working vs formal-review distinction (rescue pass 2): the "32
    // h/wk vs 3.2 review h/wk" contradiction resolves by naming both bases.
    expect(
      screen.getByText(/total for planned work 16 h\/wk · of which formal review budget 3\.2 h\/wk/),
    ).toBeInTheDocument();
  });
});

describe("reviewerDistinctionLine", () => {
  it("separates total working hours from the formal review budget", () => {
    expect(
      reviewerDistinctionLine({
        label: "Senior engineers",
        headcount: 2,
        reviewHoursPerWeek: 0,
        availabilityPct: 0.8,
        allocationPct: 0.5,
      }),
    ).toBe(
      "Senior engineers: total for planned work 32 h/wk · of which formal review budget 0 h/wk",
    );
  });
});

describe("PeopleCapacitySection (rescue pass 2)", () => {
  const engineerRow = {
    label: "Mid-level engineers",
    resourceType: "engineer" as const,
    roleLevel: "mid" as const,
    availableHoursPerWeek: 61.2,
    assignedHoursPerWeek: 0,
    utilization: 0,
    flag: "under_utilized" as const,
  };
  const aiRow = {
    label: "Coding agents",
    resourceType: "ai_agent" as const,
    roleLevel: "na" as const,
    availableHoursPerWeek: 160,
    assignedHoursPerWeek: 0,
    utilization: 0,
    flag: "under_utilized" as const,
  };

  it("without a projection: availability overview, no 0% rows, no AI-as-labor rows", () => {
    render(
      <PeopleCapacitySection utilization={[engineerRow, aiRow]} projection={null} planGoal={null} />,
    );
    expect(screen.getAllByText("Mid-level engineers").length).toBeGreaterThan(0);
    // AI agents never render as people capacity.
    expect(screen.queryByText("Coding agents")).not.toBeInTheDocument();
    expect(screen.queryByText(/0\s?%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Underutilized/)).not.toBeInTheDocument();
    expect(screen.getByText(/No plan is being projected/)).toBeInTheDocument();
  });

  it("with a projection: assigned people show projected hours; the rest list compactly", () => {
    const projection = new Map([["Mid-level engineers", 30.6]]);
    render(
      <PeopleCapacitySection
        utilization={[
          engineerRow,
          { ...engineerRow, label: "Senior engineers", roleLevel: "senior" as const, availableHoursPerWeek: 32 },
          aiRow,
        ]}
        projection={projection}
        planGoal="Portal rebuild"
      />,
    );
    expect(screen.getAllByText("People on the proposed plan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Projected on this plan (hrs/wk)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("50%").length).toBeGreaterThan(0);
    expect(screen.getByText(/Senior engineers — 32 hrs\/wk available/)).toBeInTheDocument();
    expect(screen.getByText(/not yet adopted/)).toBeInTheDocument();
  });
});

describe("ReviewHeadroomCard (BL-17: no twice-printed ceiling prose)", () => {
  it("leads with the plain decision statement and filters the engine restatement", () => {
    render(
      <ReviewHeadroomCard
        ceiling={{
          reviewHoursPerWeekAvailable: 3.2,
          reviewHoursPerWeekRequiredAtFullAi: 4.15,
          maxAiThroughputMultiplier: 0.77,
          bindingConstraint: "reviewer_capacity",
          notes: [
            "Review capacity supports 77% of the proposed AI output: full agent execution of this backlog needs 4.15 review h/wk and the org sustains 3.2 (demand exceeds capacity by 0.95 h/wk). Agent-heavy plans remain schedulable — their timelines stretch to fit review capacity — and are only rejected when a deadline, budget, or policy makes that stretch infeasible.",
          ],
        }}
      />,
    );
    // Plain decision statement leads (rescue pass 2).
    expect(
      screen.getByText(
        /Full AI execution of this backlog would need 4\.15 review h\/wk; the team sustains 3\.2\./,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/finished AI work waits for review/)).toBeInTheDocument();
    // The engine's restatement paragraph is not printed a second time.
    expect(screen.queryByText(/full agent execution of this backlog needs/)).not.toBeInTheDocument();
  });
});
