// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// The real action module imports server-only code (next/headers via
// requireUser, next/cache) that isn't runnable in a jsdom unit test. This
// component test targets only the client-side render of the panel, so the
// action is mocked out and never actually invoked.
vi.mock("./actions", () => ({
  logOutcomeAction: vi.fn(async (state: unknown) => state),
}));

import { ActualsPanel } from "./ActualsPanel";

const PLAN_OPTIONS = [
  { value: "balanced_hybrid@1", label: "Balanced hybrid" },
  { value: "ai_heavy@1", label: "AI heavy" },
];

const PACKET_OPTIONS = [
  { id: "p1", label: "p1 · backend" },
  { id: "p2", label: "p2 · frontend" },
];

function renderPanel(overrides: Partial<Parameters<typeof ActualsPanel>[0]> = {}) {
  return render(
    <ActualsPanel
      analysisId="fx-analysis-success"
      planOptions={PLAN_OPTIONS}
      packetOptions={PACKET_OPTIONS}
      hasExistingOutcome={false}
      {...overrides}
    />,
  );
}

describe("ActualsPanel", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders every outcome field with its helper text", () => {
    renderPanel();

    expect(screen.getByLabelText("Outcome status")).toBeInTheDocument();
    expect(screen.getByLabelText("Executed plan")).toBeInTheDocument();
    expect(screen.getByLabelText("Actual cost (USD)")).toBeInTheDocument();
    expect(screen.getByLabelText("Actual delivery hours")).toBeInTheDocument();
    expect(screen.getByLabelText("AI supervision hours (optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Rework hours (optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Review hours (optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("AI provider spend (USD, optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Unplanned-work hours (optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Deadline")).toBeInTheDocument();
    expect(screen.getByLabelText("Notes (optional)")).toBeInTheDocument();

    expect(
      screen.getByText(
        "All-in: labor + AI/provider spend + contractors. Leave blank if unknown — an unknown cost is honest; an invented one corrupts calibration.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Total person-hours across everyone who worked on it — including AI supervision and review time — not elapsed calendar time.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Hours spent directing/steering AI work, excluding formal review"),
    ).toBeInTheDocument();
    expect(screen.getByText("Hours on work not in the planned scope")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /log outcome/i })).toBeInTheDocument();
  });

  it("requires delivery hours but leaves cost optional (unknown is honest)", () => {
    renderPanel();

    expect(screen.getByLabelText("Actual delivery hours")).toBeRequired();
    expect(screen.getByLabelText("Actual cost (USD)")).not.toBeRequired();
  });

  it("offers the status vocabulary and the plan options with an adopted-plan default", () => {
    renderPanel();

    const status = screen.getByLabelText("Outcome status") as HTMLSelectElement;
    expect([...status.options].map((o) => o.value)).toEqual([
      "delivered",
      "partially_delivered",
      "abandoned",
    ]);
    expect(status.value).toBe("delivered");

    const plan = screen.getByLabelText("Executed plan") as HTMLSelectElement;
    expect([...plan.options].map((o) => o.value)).toEqual([
      "",
      "balanced_hybrid@1",
      "ai_heavy@1",
    ]);
    expect(plan.value).toBe("");

    const deadline = screen.getByLabelText("Deadline") as HTMLSelectElement;
    expect([...deadline.options].map((o) => o.label)).toEqual(["Unknown", "Met", "Missed"]);
  });

  it("reveals the undelivered-items checklist only for partially delivered outcomes", async () => {
    const user = userEvent.setup();
    renderPanel();

    expect(screen.queryByText("Undelivered items")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Outcome status"), "partially_delivered");

    expect(screen.getByText("Undelivered items")).toBeInTheDocument();
    expect(screen.getByLabelText("p1 · backend")).toHaveAttribute(
      "name",
      "undeliveredPacketIds",
    );
    expect(screen.getByLabelText("p2 · frontend")).toHaveAttribute("value", "p2");
  });

  it("warns when an outcome already exists, and stays quiet otherwise", () => {
    const { unmount } = renderPanel({ hasExistingOutcome: true });
    expect(
      screen.getByText(
        "An outcome is already logged; logging again supersedes it for calibration.",
      ),
    ).toBeInTheDocument();
    unmount();

    renderPanel({ hasExistingOutcome: false });
    expect(
      screen.queryByText(
        "An outcome is already logged; logging again supersedes it for calibration.",
      ),
    ).not.toBeInTheDocument();
  });

  it("carries honest copy: no self-calibration claim, human approval named", () => {
    renderPanel();

    expect(document.body.textContent).not.toMatch(/calibrates future effort/i);
    expect(document.body.textContent).toMatch(/forecast-accuracy report/i);
    expect(document.body.textContent).toMatch(/a human approves/i);
  });
});
