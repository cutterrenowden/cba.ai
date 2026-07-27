// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// The real action module imports server-only code (next/headers via
// requireUser, next/cache, @cba/contracts value schemas) that isn't runnable
// in a jsdom unit test. This component test targets only the client-side
// render/interaction of the form itself, so the action is mocked out and
// never actually invoked (no submit is triggered).
vi.mock("./actions", () => ({
  recomputeAction: vi.fn(async (state: unknown) => state),
  initialRecomputeActionState: { status: "idle" },
}));

import { RecomputeForm } from "./RecomputeForm";

describe("RecomputeForm", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders override inputs for every RecomputeOverrides field plus a submit button", () => {
    render(<RecomputeForm analysisId="fx-analysis-success" />);

    expect(screen.getByLabelText("Labor rate multiplier")).toBeInTheDocument();
    expect(screen.getByLabelText("Effort multiplier")).toBeInTheDocument();
    expect(screen.getByLabelText("AI suitability multiplier")).toBeInTheDocument();
    expect(screen.getByLabelText("AI price multiplier")).toBeInTheDocument();
    expect(screen.getByLabelText("Reviewer capacity multiplier")).toBeInTheDocument();
    expect(screen.getByLabelText("Mentor capacity multiplier")).toBeInTheDocument();
    expect(screen.getByLabelText("Uncertainty multiplier")).toBeInTheDocument();
    expect(screen.getByLabelText("Scope (0-1)")).toBeInTheDocument();
    expect(screen.getByLabelText("Budget (USD)")).toBeInTheDocument();
    expect(screen.getByLabelText("Deadline (weeks)")).toBeInTheDocument();
    expect(screen.getByLabelText("Risk tolerance")).toBeInTheDocument();
    expect(screen.getByLabelText("AI tooling available")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /recompute/i })).toBeInTheDocument();
  });

  it("describes recompute without exposing implementation wording", () => {
    render(<RecomputeForm analysisId="fx-analysis-success" />);

    expect(
      screen.getByText(
        "Adjust assumptions and create a new analysis version. Leave any field blank to keep its current value.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The existing backlog interpretation will be reused while cost, capacity, timeline, and policy outcomes are recalculated.",
      ),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/no AI call/i);
    expect(document.body.textContent).not.toMatch(/deterministic/i);
  });

  it("keeps the recompute submission wiring unchanged", () => {
    render(<RecomputeForm analysisId="fx-analysis-success" />);

    const submit = screen.getByRole("button", { name: /recompute/i });
    const form = submit.closest("form");
    expect(form).not.toBeNull();
    expect(form?.querySelector('input[name="analysisId"]')).toHaveValue("fx-analysis-success");
    expect(screen.getByLabelText("Deadline (weeks)")).toHaveAttribute("name", "deadlineWeeks");
  });

  it("lets the user fill in an override value before submitting", async () => {
    const user = userEvent.setup();
    render(<RecomputeForm analysisId="fx-analysis-success" />);

    const budgetInput = screen.getByLabelText("Budget (USD)");
    await user.type(budgetInput, "50000");

    expect(budgetInput).toHaveValue(50000);
    expect(screen.getByRole("button", { name: /recompute/i })).toBeEnabled();
  });
});
