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

  it("shows a capacity notice only on the scenario with resource contention", () => {
    const contentionPlan = plan({
      id: "with-contention",
      schedule: [{ ...plan().schedule[0], waitedForResources: true }],
    });
    const clearPlan = plan({ id: "without-contention" });

    const { rerender } = render(
      <ScenarioCandidateCard plan={contentionPlan} named={{}} recommended={false} />,
    );
    expect(
      screen.getByText("This plan includes capacity wait time caused by competing resource demand."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open capacity board" })).toHaveAttribute(
      "href",
      "/planning/capacity",
    );

    rerender(<ScenarioCandidateCard plan={clearPlan} named={{}} recommended={false} />);
    expect(
      screen.queryByText("This plan includes capacity wait time caused by competing resource demand."),
    ).not.toBeInTheDocument();
  });

  it("renders one contextual notice when a scenario warning already reports contention", () => {
    const warning =
      "Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.";
    const contentionPlan = plan({
      warnings: [warning],
      schedule: [{ ...plan().schedule[0], waitedForResources: true }],
    });

    render(<ScenarioCandidateCard plan={contentionPlan} named={{}} recommended={false} />);

    expect(
      screen.getAllByText(
        "Some of this timeline includes capacity wait time in addition to task dependencies.",
      ),
    ).toHaveLength(1);
    expect(screen.queryByText(warning)).not.toBeInTheDocument();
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
        "Deadline risk: expected duration 11.78w meets the 16-week deadline; pessimistic duration 17.98w exceeds it by 1.98 weeks.",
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
