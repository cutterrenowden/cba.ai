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
  reviewAction: vi.fn(async (state: unknown) => state),
}));

import { ReviewPanel } from "./ReviewPanel";

const SCENARIO_OPTIONS = [
  { value: "balanced_hybrid@0.7", label: "Balanced hybrid — 70% scope" },
  { value: "engineer_only@1", label: "Engineer-led" },
];

const APPROVED_DECISION = {
  decisionId: "d1",
  decision: "approve" as const,
  reasonCode: "capacity_confirmed",
  reason: "Reviewer rotation confirmed for the fall window.",
  selectedOption: null,
  decidedByName: "Riley Reviewer",
  decidedByEmail: "reviewer@acme.test",
  decidedAt: "2026-07-29T11:00:00.000Z",
};

function renderPending() {
  return render(
    <ReviewPanel
      analysisId="fx-analysis-success"
      reviewStatus="pending"
      latestDecision={null}
      scenarioOptions={SCENARIO_OPTIONS}
    />,
  );
}

describe("ReviewPanel", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows the current review status and defaults to the approve decision", () => {
    renderPending();

    expect(screen.getByText("Current status:")).toBeInTheDocument();
    expect((screen.getByRole("radio", { name: "Approve" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByLabelText(/Selected option/i)).not.toBeInTheDocument();
  });

  it("offers a defined reason-code vocabulary with an Other escape (BL-24)", async () => {
    const user = userEvent.setup();
    renderPending();

    const select = screen.getByLabelText("Reason code") as HTMLSelectElement;
    expect(select.tagName).toBe("SELECT");
    // >= 4 defined options plus Other.
    const values = [...select.options].map((option) => option.value);
    expect(values.length).toBeGreaterThanOrEqual(5);
    expect(values).toContain("other");
    // No free typing required for the defined codes...
    expect(screen.queryByLabelText(/Custom reason code/i)).not.toBeInTheDocument();
    // ...and choosing Other reveals the free-text escape.
    await user.selectOptions(select, "other");
    expect(screen.getByLabelText(/Custom reason code/i)).toBeRequired();
  });

  it("lets the reviewer pick the override option from the analysis's scenarios by display name (BL-24)", async () => {
    const user = userEvent.setup();
    renderPending();

    await user.click(screen.getByRole("radio", { name: /Override with a different option/i }));

    const picker = screen.getByLabelText(/Selected option/i) as HTMLSelectElement;
    expect(picker.tagName).toBe("SELECT");
    expect(screen.getByRole("option", { name: "Balanced hybrid — 70% scope" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Engineer-led" })).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Approve" }));
    expect(screen.queryByLabelText(/Selected option/i)).not.toBeInTheDocument();
  });

  it("still requires a free-text reason", () => {
    renderPending();
    expect(screen.getByLabelText("Reason")).toBeRequired();
  });

  it("names the Decision radio group programmatically (07-accessibility-17)", () => {
    renderPending();

    // fieldset+legend: AT reads "Decision" as the group name for the radios.
    const group = screen.getByRole("group", { name: "Decision" });
    expect(group.tagName).toBe("FIELDSET");
    expect(group.querySelectorAll('input[type="radio"]')).toHaveLength(4);
  });

  it("carries a polite live region for submit/completion announcements (07-accessibility-16)", () => {
    const { container } = renderPending();

    // The region exists from first render (so its later text mutation is
    // observed and announced); it is empty until a submission runs.
    const region = container.querySelector('p[aria-live="polite"]');
    expect(region).toBeInTheDocument();
    expect(region).toHaveTextContent("");
  });

  it("shows the latest decision with attribution and gates re-decisions behind an explicit supersede (BL-25)", async () => {
    const user = userEvent.setup();
    render(
      <ReviewPanel
        analysisId="fx-analysis-approved"
        reviewStatus="approved"
        latestDecision={APPROVED_DECISION}
        scenarioOptions={SCENARIO_OPTIONS}
      />,
    );

    // Decider name, date, and reason are visible before any form.
    expect(screen.getByText(/Riley Reviewer/)).toBeInTheDocument();
    expect(screen.getByText(/Jul 29, 2026/)).toBeInTheDocument();
    expect(screen.getByText(APPROVED_DECISION.reason)).toBeInTheDocument();

    // The default state after approval is NOT an enabled blank approve form.
    expect(screen.queryByRole("button", { name: /Submit review/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Record a superseding decision/i }));
    expect(screen.getByRole("button", { name: /Submit review/i })).toBeInTheDocument();
    expect(screen.getByText(/previous decision stays/i)).toBeInTheDocument();
  });
});
