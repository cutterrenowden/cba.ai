// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type PublicExecutionPlan,
  type PublicPlanPhase,
} from "@cba/contracts";

import { PhaseTimeline, phaseWindow } from "./PhaseTimeline";

const t = (optimistic: number, expected: number, pessimistic: number) => ({
  optimistic,
  expected,
  pessimistic,
});

function basePlan(): PublicExecutionPlan {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  const parsed = AnalysisResponseSchema.parse(fixture.data);
  return parsed.scenarioSet.candidates.find((plan) => plan.id === "balanced_hybrid@0.7")!;
}

/** Two synthetic phases whose expected costs re-add to the plan total. */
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
      reviewNote: "Review by Staff engineer (review rotation)",
      cost: t(2000, 4000, 7000),
      parallelWithPrevious: false,
      risks: ["On the critical path — delays here move the end date"],
    },
    {
      index: 1,
      name: "Build — backend",
      startWeek: 2.4,
      finishWeek: 6.87,
      packetIds: ["PORT-102", "PORT-103"],
      // Independent of Foundation: a phase may only claim to run alongside
      // its predecessor when it is not waiting on that predecessor's output.
      dependsOnPhaseIndexes: [],
      humanRoles: ["Senior engineers"],
      aiAssisted: true,
      aiNote: "AI-assisted: implementation and tests for 2 items (human review required)",
      cost: t(3732.9, 5952.87, 10592.31),
      parallelWithPrevious: true,
      risks: [],
    },
  ];
}

const ITEM_TITLES = {
  "PORT-101": "Auth migration",
  "PORT-102": "Billing portal",
  "PORT-103": "Usage dashboard",
};

describe("phaseWindow", () => {
  it("renders whole-week windows on the working-time rule", () => {
    expect(phaseWindow(0, 2.4)).toBe("Weeks 1–3");
    expect(phaseWindow(2.4, 6.87)).toBe("Weeks 3–7");
  });

  it("collapses a same-week window to a single week", () => {
    expect(phaseWindow(2.4, 2.6)).toBe("Week 3");
  });
});

describe("PhaseTimeline", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders nothing for plans without derived phases", () => {
    const { container } = render(<PhaseTimeline plan={basePlan()} itemTitles={ITEM_TITLES} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders one row per phase with window, notes, risks, and parallel marker", () => {
    const plan = { ...basePlan(), phases: phases() };
    render(<PhaseTimeline plan={plan} itemTitles={ITEM_TITLES} />);

    expect(screen.getByRole("heading", { name: "Phase-by-phase timeline" })).toBeInTheDocument();
    expect(screen.getByText("1. Foundation")).toBeInTheDocument();
    expect(screen.getByText("Weeks 1–3")).toBeInTheDocument();
    expect(screen.getByText("2. Build — backend")).toBeInTheDocument();
    expect(screen.getByText("Weeks 3–7")).toBeInTheDocument();
    expect(
      screen.getByText(/AI-assisted: implementation and tests for 2 items/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Review by Staff engineer/)).toBeInTheDocument();
    expect(
      screen.getByText("On the critical path — delays here move the end date"),
    ).toBeInTheDocument();
    expect(screen.getByText("Runs in parallel with the previous phase.")).toBeInTheDocument();
  });

  it("suppresses the parallel marker on a phase that waits on the previous one", () => {
    // Stored analyses carry flags from the old "starts before the previous
    // one finishes" rule, which marked dependency-downstream phases parallel.
    // Rendering that verbatim contradicts the sequence stated in the hero
    // above (evaluator panel: designer, VP).
    const [foundation, build] = phases();
    const plan = {
      ...basePlan(),
      phases: [foundation, { ...build, dependsOnPhaseIndexes: [0] }],
    };
    render(<PhaseTimeline plan={plan} itemTitles={ITEM_TITLES} />);
    expect(
      screen.queryByText("Runs in parallel with the previous phase."),
    ).not.toBeInTheDocument();
  });

  it("tags each phase item as AI-assisted or human-built from the assignments", () => {
    const plan = { ...basePlan(), phases: phases() };
    render(<PhaseTimeline plan={plan} itemTitles={ITEM_TITLES} />);

    // PORT-101 is human-assigned; PORT-102/103 carry ai_generation shares.
    expect(screen.getByText(/Auth migration \(PORT-101\) · Human-built/)).toBeInTheDocument();
    expect(
      screen.getByText(/Billing portal \(PORT-102\) · AI-assisted, human-reviewed/),
    ).toBeInTheDocument();
  });

  it("states that the displayed phase costs re-add to the plan total", () => {
    const plan = { ...basePlan(), phases: phases() };
    render(<PhaseTimeline plan={plan} itemTitles={ITEM_TITLES} />);

    // Expected phase costs (4,000 + 5,952.87) re-add to the plan total
    // 9,952.87; whole-dollar display reconciles to $9,953.
    expect(
      screen.getByText("Phase costs sum to the plan total: $9,953 expected."),
    ).toBeInTheDocument();
  });
});
