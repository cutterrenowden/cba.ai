// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { AnalysisResponseSchema, loadFixture, type PublicExecutionPlan } from "@cba/contracts";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { PlanAdjustmentCard } from "./PlanAdjustmentCard";

type Rejection = PublicExecutionPlan["rejectionReasons"][number];

function plan(overrides: Partial<PublicExecutionPlan> = {}): PublicExecutionPlan {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  const base = AnalysisResponseSchema.parse(fixture.data).scenarioSet.candidates[0];
  return { ...base, id: "ai_heavy@1", rejectionReasons: [], warnings: [], ...overrides };
}

const DEADLINE: Rejection = {
  code: "DEADLINE_EXCEEDED",
  message: "Expected duration 12.8 weeks exceeds the 12-week deadline.",
  bindingConstraint: "deadline",
};

const AI_POLICY: Rejection = {
  code: "AI_ON_SECURITY_SENSITIVE",
  message:
    "Packet ITEM-2 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
  bindingConstraint: "AI usage policy (security sensitivity)",
};

const MENTOR: Rejection = {
  code: "MENTOR_CAPACITY_EXCEEDED",
  message: "Plan needs 8 mentor h/wk but only 6.4 are available.",
  bindingConstraint: "mentor hours per week",
};

describe("PlanAdjustmentCard", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders a single-constraint card without a constraint count", () => {
    render(<PlanAdjustmentCard plan={plan({ rejectionReasons: [DEADLINE] })} />);

    expect(screen.getByText("Outside target")).toBeInTheDocument();
    expect(screen.getByText("Deadline exceeds target")).toBeInTheDocument();
    expect(
      screen.getByText("This plan exceeds a requested delivery or budget target."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/constraints to resolve/)).not.toBeInTheDocument();
  });

  it("counts and separates several constraints", () => {
    render(<PlanAdjustmentCard plan={plan({ rejectionReasons: [DEADLINE, MENTOR, AI_POLICY] })} />);

    expect(screen.getByText("Needs adjustment")).toBeInTheDocument();
    expect(screen.getByText("3 constraints to resolve")).toBeInTheDocument();
    expect(screen.getByText("Deadline exceeds target")).toBeInTheDocument();
    expect(screen.getByText("Mentor capacity exceeded")).toBeInTheDocument();
    expect(screen.getByText("Company policy blocks AI for this work")).toBeInTheDocument();
  });

  it("labels the sections that explain and resolve the constraints", () => {
    render(<PlanAdjustmentCard plan={plan({ rejectionReasons: [MENTOR] })} />);

    expect(
      screen.getByText("What prevents this plan from meeting the current requirements"),
    ).toBeInTheDocument();
    expect(screen.getByText("What could make this plan work")).toBeInTheDocument();
  });

  it("keeps raw identifiers and codes out of the primary view", () => {
    render(<PlanAdjustmentCard plan={plan({ rejectionReasons: [DEADLINE, AI_POLICY] })} />);

    const details = screen.getByText("Technical details").closest("details");
    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute("open");

    // Raw values exist in the DOM only inside the collapsed disclosure.
    for (const raw of ["ai_heavy@1", "DEADLINE_EXCEEDED", "AI_ON_SECURITY_SENSITIVE"]) {
      const node = screen.getByText(new RegExp(raw.replace(/[@]/g, "."), "i"));
      expect(details?.contains(node)).toBe(true);
    }
    expect(screen.getByText(/binding constraint: deadline/i)).toBeInTheDocument();
  });

  it("exposes Technical details as a focusable native disclosure", async () => {
    const user = userEvent.setup();
    render(<PlanAdjustmentCard plan={plan({ rejectionReasons: [DEADLINE] })} />);

    // Keyboard operability comes from the native disclosure element; jsdom
    // implements neither summary focus nor its Enter/Space activation, so the
    // markup and the toggle are what can be asserted here.
    const summary = screen.getByText("Technical details");
    expect(summary.tagName).toBe("SUMMARY");
    expect(summary.parentElement?.tagName).toBe("DETAILS");
    expect(summary).not.toHaveAttribute("tabindex", "-1");

    await user.click(summary);
    expect(summary.closest("details")).toHaveAttribute("open");
  });

  it("communicates status as text, not color alone", () => {
    const { rerender } = render(<PlanAdjustmentCard plan={plan({ rejectionReasons: [AI_POLICY] })} />);
    expect(screen.getByText("Blocked by policy")).toBeInTheDocument();

    rerender(<PlanAdjustmentCard plan={plan({ rejectionReasons: [MENTOR] })} />);
    expect(screen.getByText("Capacity constrained")).toBeInTheDocument();
  });

  it("does not repeat a warning that a constraint already explains", () => {
    const warning = "Timeline includes resource waits caused by resource contention.";
    render(
      <PlanAdjustmentCard
        plan={plan({ rejectionReasons: [MENTOR], warnings: [warning, "Unrelated note."] })}
      />,
    );

    expect(screen.queryByText(warning)).not.toBeInTheDocument();
    expect(screen.getByText("Unrelated note.")).toBeInTheDocument();
  });
});
