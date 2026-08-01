// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type PublicExecutionPlan,
} from "@cba/contracts";

import { ScenarioCandidateCard } from "./ScenarioCandidateCard";

function plan(overrides: Partial<PublicExecutionPlan> = {}): PublicExecutionPlan {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  const base = AnalysisResponseSchema.parse(fixture.data).scenarioSet.candidates[0];
  return { ...base, ...overrides };
}

describe("ScenarioCandidateCard capacity notices", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows a compact wait marker only on the scenario with resource contention", () => {
    const contentionPlan = plan({
      id: "with-contention",
      schedule: [{ ...plan().schedule[0], waitedForResources: true }],
    });
    const clearPlan = plan({ id: "without-contention" });

    const { rerender } = render(
      <ScenarioCandidateCard plan={contentionPlan} named={{}} recommended={false} />,
    );
    expect(
      screen.getByText("Includes capacity wait time from competing resource demand."),
    ).toBeInTheDocument();
    // The capacity-board link lives once in the section intro / constraints
    // panel, not on every card (audit ux-c2-05).
    expect(
      screen.queryByRole("link", { name: "Open capacity board" }),
    ).not.toBeInTheDocument();

    rerender(<ScenarioCandidateCard plan={clearPlan} named={{}} recommended={false} />);
    expect(
      screen.queryByText("Includes capacity wait time from competing resource demand."),
    ).not.toBeInTheDocument();
  });

  it("renders one compact marker when a scenario warning already reports contention", () => {
    const warning =
      "Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.";
    const contentionPlan = plan({
      warnings: [warning],
      schedule: [{ ...plan().schedule[0], waitedForResources: true }],
    });

    render(<ScenarioCandidateCard plan={contentionPlan} named={{}} recommended={false} />);

    expect(screen.getAllByText("Includes capacity wait time.")).toHaveLength(1);
    expect(screen.queryByText(warning)).not.toBeInTheDocument();
  });
});

describe("ScenarioCandidateCard named-pick badges (qa-c2-N3)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders human labels for decision picks and drops family-echo tags", () => {
    const p = plan();
    render(
      <ScenarioCandidateCard
        plan={p}
        named={{
          cheapest: p.id,
          fastest: p.id,
          lowest_risk: p.id,
          engineer_heavy: p.id,
          ai_heavy: p.id,
          intern_friendly: p.id,
          balanced: p.id,
        }}
        recommended={true}
      />,
    );

    expect(screen.getByText("Cheapest")).toBeInTheDocument();
    expect(screen.getByText("Fastest")).toBeInTheDocument();
    expect(screen.getByText("Lowest risk")).toBeInTheDocument();
    // The raw engine keys must never render as badges: the card title
    // already names the family, and "balanced" is the Recommended chip.
    expect(screen.queryByText(/engineer.heavy/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/intern.friendly/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^balanced$/i)).not.toBeInTheDocument();
    expect(screen.getByText("Recommended")).toBeInTheDocument();
  });
});

describe("ScenarioCandidateCard deadline-risk note (BL-51)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("states the pessimistic-vs-deadline relationship on the recommended card", () => {
    const risky = plan({ durationWeeks: { optimistic: 5.89, expected: 11.78, pessimistic: 17.98 } });

    render(
      <ScenarioCandidateCard plan={risky} named={{}} recommended={true} deadlineWeeks={16} />,
    );

    expect(
      screen.getByText(
        // The engine sentence carries decimal weeks; the card humanizes
        // them into working-day prose (pass-3 readable-time rule).
        "Deadline risk: expected duration 11 weeks and 4 working days meets the 16-week deadline; pessimistic duration 18 weeks exceeds it by 2 weeks.",
      ),
    ).toBeInTheDocument();
  });

  it("stays silent without a deadline, when the range fits, or on non-recommended cards", () => {
    const risky = plan({ durationWeeks: { optimistic: 5.89, expected: 11.78, pessimistic: 17.98 } });

    const { rerender } = render(
      <ScenarioCandidateCard plan={risky} named={{}} recommended={true} deadlineWeeks={null} />,
    );
    expect(screen.queryByText(/Deadline risk:/)).not.toBeInTheDocument();

    rerender(
      <ScenarioCandidateCard plan={risky} named={{}} recommended={true} deadlineWeeks={20} />,
    );
    expect(screen.queryByText(/Deadline risk:/)).not.toBeInTheDocument();

    rerender(
      <ScenarioCandidateCard plan={risky} named={{}} recommended={false} deadlineWeeks={16} />,
    );
    expect(screen.queryByText(/Deadline risk:/)).not.toBeInTheDocument();
  });
});
