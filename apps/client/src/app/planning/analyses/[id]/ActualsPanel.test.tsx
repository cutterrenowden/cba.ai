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

  it("renders primary fields up front and instrumented detail behind the breakdown", () => {
    renderPanel();

    // PRIMARY: what an engineering leader can reasonably confirm.
    expect(screen.getByLabelText("What scope was delivered?")).toBeInTheDocument();
    expect(screen.getByLabelText("Was the adopted plan actually followed?")).toBeInTheDocument();
    expect(screen.getByLabelText("Total actual cost (USD)")).toBeInTheDocument();
    expect(screen.getByLabelText("Total actual effort (person-hours)")).toBeInTheDocument();
    expect(screen.getByLabelText("When was it completed?")).toBeInTheDocument();

    // DETAIL fields live inside the optional breakdown with plain-language
    // definitions (payload field names unchanged).
    expect(
      screen.getByText(/Detailed breakdown \(optional\)/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("AI supervision hours")).toBeInTheDocument();
    expect(screen.getByLabelText("Rework hours")).toBeInTheDocument();
    expect(screen.getByLabelText("Review hours")).toBeInTheDocument();
    expect(screen.getByLabelText("AI provider spend (USD)")).toBeInTheDocument();
    expect(screen.getByLabelText("Unplanned work hours")).toBeInTheDocument();
    expect(
      screen.getByText("Time spent directing, checking, and correcting AI-assisted work (excluding formal review)."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Time correcting or rebuilding work that had already been considered complete."),
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Scope changes or exceptional events — optional"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Vendor delays, major scope changes, incidents, staffing changes, customer-requested postponements.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /log outcome/i })).toBeInTheDocument();
  });

  it("requires total effort but leaves cost optional (unknown is honest)", () => {
    renderPanel();

    expect(screen.getByLabelText("Total actual effort (person-hours)")).toBeRequired();
    expect(screen.getByLabelText("Total actual cost (USD)")).not.toBeRequired();
  });

  it("shows the adoption-timing note only while review is pending", () => {
    const { unmount } = renderPanel({ reviewPending: true });
    expect(
      screen.getByText("Usually filled after the plan is adopted and work has begun."),
    ).toBeInTheDocument();
    unmount();
    renderPanel({ reviewPending: false });
    expect(
      screen.queryByText("Usually filled after the plan is adopted and work has begun."),
    ).not.toBeInTheDocument();
  });

  it("offers the status vocabulary and the plan options with an adopted-plan default", () => {
    renderPanel();

    const status = screen.getByLabelText("What scope was delivered?") as HTMLSelectElement;
    expect([...status.options].map((o) => o.value)).toEqual([
      "delivered",
      "partially_delivered",
      "abandoned",
    ]);
    expect(status.value).toBe("delivered");

    const plan = screen.getByLabelText("Was the adopted plan actually followed?") as HTMLSelectElement;
    expect([...plan.options].map((o) => o.value)).toEqual([
      "",
      "balanced_hybrid@1",
      "ai_heavy@1",
    ]);
    expect(plan.value).toBe("");

    const deadline = screen.getByLabelText("When was it completed?") as HTMLSelectElement;
    expect([...deadline.options].map((o) => o.label)).toEqual(["Unknown", "Met", "Missed"]);
  });

  it("reveals the undelivered-items checklist only for partially delivered outcomes", async () => {
    const user = userEvent.setup();
    renderPanel();

    expect(screen.queryByText("Undelivered items")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("What scope was delivered?"), "partially_delivered");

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

/**
 * The estimate's honesty ledger asks the customer to "record the actual
 * agent hours and provider token usage against a completed analysis". Until
 * this section existed there was nowhere to put either figure — the product
 * asked for data it gave no way to enter.
 */
describe("ActualsPanel — recorded AI usage", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("offers a field for every figure a provider console reports", () => {
    renderPanel();

    expect(
      screen.getByText(
        /Recorded AI usage \(optional\) — token counts and agent-hours from your provider console/,
      ),
    ).toBeInTheDocument();

    for (const label of [
      "Total tokens billed",
      "Active agent-hours",
      "AI-assigned work (effort-hours)",
      "AI-assigned work items",
      "Execution loops",
      "Repeated or retried loops",
      "Usage period — first day",
      "Usage period — last day",
      "Fresh input tokens",
      "Cache read tokens",
      "Cache write tokens",
      "Output tokens",
    ]) {
      expect(screen.getByLabelText(label), `${label} is missing`).toBeInTheDocument();
    }
  });

  it("keeps every recorded-usage field optional — an unknown figure stays unknown", () => {
    renderPanel();

    for (const label of [
      "Total tokens billed",
      "Active agent-hours",
      "AI-assigned work (effort-hours)",
      "AI-assigned work items",
      "Execution loops",
      "Repeated or retried loops",
      "Fresh input tokens",
      "Output tokens",
    ]) {
      const input = screen.getByLabelText(label);
      expect(input, `${label} must not be required`).not.toBeRequired();
      expect(input).toHaveAttribute("min", "0");
      // Never pre-filled: a default of 0 would be an invented measurement.
      expect((input as HTMLInputElement).value).toBe("");
    }

    expect(screen.getByLabelText("AI-assigned work items")).toHaveAttribute("step", "1");
  });

  it("says plainly that a blank field is the honest answer, and where the numbers come from", () => {
    renderPanel();

    expect(
      screen.getByText(
        /Take them from your AI provider's usage console or your own records — never work them out by hand\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Leave anything you do not have blank: an unknown figure is honest; an invented one corrupts calibration\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Tool and test output is billed inside the input line on provider exports and is not broken out, so there is no field for it\./,
      ),
    ).toBeInTheDocument();
  });

  it("names why the AI-assigned work figures are worth recording, without internal vocabulary", () => {
    renderPanel();

    expect(
      screen.getByText(
        /Recording this is what lets the estimate stop assuming how long agents run per hour of work and start measuring it\./,
      ),
    ).toBeInTheDocument();

    const text = document.body.textContent?.toLowerCase() ?? "";
    for (const term of [
      "evidence standing",
      "packet",
      "plan shape",
      "composition template",
      "binder",
      "validation ledger",
      "ratio check",
      "scale check",
      "inference factor",
      "execution envelope",
      "effort multiplier",
      "uncertainty spread",
      "recompute lineage",
      "burn",
    ]) {
      expect(text, `internal vocabulary "${term}" is visible`).not.toContain(term);
    }
  });

  it("keeps recorded usage out of the primary path, behind its own closed disclosure", () => {
    renderPanel();

    const summary = screen.getByText(/Recorded AI usage \(optional\)/);
    const details = summary.closest("details");
    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute("open");
    // …and it is a section of its own, not merged into the timesheet-level
    // breakdown that precedes it.
    expect(screen.getByLabelText("Total tokens billed").closest("details")).toBe(details);
    expect(screen.getByLabelText("AI supervision hours").closest("details")).not.toBe(details);
  });
});
