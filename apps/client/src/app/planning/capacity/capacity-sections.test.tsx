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
  AbsorptionCeilingCard,
  CapacityUtilizationTable,
  InternPlanningCard,
  ReviewerCapacityCard,
  formatCapacityHours,
  mentorDerivationLine,
  reviewerDerivationLine,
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
          },
          { label: "Coding agents", headcount: 4, reviewHoursPerWeek: 0, availabilityPct: 1 },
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
  });
});

describe("CapacityUtilizationTable", () => {
  const row = {
    label: "Coding agents",
    resourceType: "ai_agent" as const,
    roleLevel: "na" as const,
    availableHoursPerWeek: 32,
    assignedHoursPerWeek: 0,
    utilization: 0,
    flag: "under_utilized" as const,
  };

  it("humanizes resource names, drops '(na)', and explains the all-zero state", () => {
    render(<CapacityUtilizationTable utilization={[row]} />);
    expect(screen.getAllByText("AI agent").length).toBeGreaterThan(0);
    expect(screen.queryByText(/\(na\)/)).not.toBeInTheDocument();
    expect(screen.queryByText(/under utilized/)).not.toBeInTheDocument();
    expect(screen.getAllByText("Underutilized").length).toBeGreaterThan(0);
    expect(screen.getByText(/No plan committed yet — utilization reflects assigned work/)).toBeInTheDocument();
    // Progressbars carry an accessible name (audit BL-30).
    expect(
      screen.getAllByRole("progressbar", { name: "Coding agents utilization" }).length,
    ).toBeGreaterThan(0);
  });
});

describe("AbsorptionCeilingCard (BL-17: no twice-printed ceiling prose)", () => {
  it("filters the engine note that restates the headline and ledger", () => {
    render(
      <AbsorptionCeilingCard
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
    // The headline + ledger present the fact once, at the note's precision.
    expect(screen.getByText("Supports 77% of proposed AI output")).toBeInTheDocument();
    expect(screen.getByText(/3\.2 review h\/wk sustained vs 4\.15 needed\./)).toBeInTheDocument();
    // The engine's restatement paragraph is not printed a second time.
    expect(screen.queryByText(/full agent execution of this backlog needs/)).not.toBeInTheDocument();
  });
});
