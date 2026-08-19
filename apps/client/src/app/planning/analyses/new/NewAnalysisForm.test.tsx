// @vitest-environment jsdom
/**
 * Component test for the Plan Composer form. Only the client-side
 * render/interaction/validation surface is exercised here: the real
 * `./actions` module pulls in server-only code (next/headers, next/cache,
 * `@cba/contracts` value schemas via `./validate.ts`) that isn't runnable in
 * a jsdom unit test, so it is mocked out, matching the established pattern
 * in `RecomputeForm.test.tsx` / `ReviewPanel.test.tsx`. The valid-input case
 * below does let the (mocked) action actually get invoked, to cover the
 * "valid input reaches the action" path without a real network/server round
 * trip.
 */
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ExternalWorkItemResponse } from "@cba/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createAnalysisAction } = vi.hoisted(() => ({
  createAnalysisAction: vi.fn(async (state: unknown) => state),
}));

vi.mock("./actions", () => ({
  createAnalysisAction,
}));

import { NewAnalysisForm } from "./NewAnalysisForm";
import { MISSING_WORK_ITEMS_MESSAGE } from "./payload";

function jiraItem(overrides: Partial<ExternalWorkItemResponse> = {}): ExternalWorkItemResponse {
  return {
    id: "wi-1",
    provider: "jira",
    externalKey: "PORT-101",
    title: "Portal authentication and session management",
    status: "In Progress",
    issueType: "Story",
    remoteUpdatedAt: "2026-07-01T00:00:00.000Z",
    syncedAt: "2026-07-02T00:00:00.000Z",
    workItem: {
      title: "Portal authentication and session management",
      description: "",
      acceptanceCriteria: [],
      labels: [],
      dependencies: [],
      blockers: [],
      securitySensitivity: "none",
      source: "manual",
    },
    prohibitedDataFlagged: false,
    ...overrides,
  };
}

describe("NewAnalysisForm", () => {
  beforeEach(() => {
    // jsdom does not implement matchMedia; the shared `Spinner` primitive
    // (rendered while the mocked action is pending) reads it to respect
    // prefers-reduced-motion. Stub it the same way a real browser would
    // report "no preference" so the pending-state tests below can render.
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );
  });

  afterEach(() => {
    createAnalysisAction.mockClear();
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("renders the goal field, the backlog-text tab by default, and a submit button", () => {
    render(<NewAnalysisForm workItems={[]} />);

    expect(screen.getByLabelText("Goal")).toBeInTheDocument();
    expect(screen.getByLabelText("Backlog text")).toBeInTheDocument();
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /generate scenarios/i })).toBeInTheDocument();

    const backlogTab = screen.getByRole("button", { name: "Paste backlog" });
    expect(backlogTab).toHaveAttribute("aria-pressed", "true");
  });

  it("pre-fills the goal from initialGoal (preserved via Back to backlog)", () => {
    render(<NewAnalysisForm workItems={[]} initialGoal="Deliver the portal rebuild" />);
    expect(screen.getByLabelText("Goal")).toHaveValue("Deliver the portal rebuild");
  });

  it("leaves the goal empty when no initialGoal is provided", () => {
    render(<NewAnalysisForm workItems={[]} />);
    expect(screen.getByLabelText("Goal")).toHaveValue("");
  });

  it("switches to the structured work-items tab and shows per-item fields", async () => {
    const user = userEvent.setup();
    render(<NewAnalysisForm workItems={[]} />);

    await user.click(screen.getByRole("button", { name: "Structured items" }));

    expect(screen.getByLabelText("Title")).toBeInTheDocument();
    expect(screen.getByLabelText("Est. hours")).toBeInTheDocument();
    expect(screen.getByLabelText("Labels")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add work item" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Backlog text")).not.toBeInTheDocument();
  });

  it("switches to the Jira tab and shows the work-item picker's empty state when no items are synced", async () => {
    const user = userEvent.setup();
    render(<NewAnalysisForm workItems={[]} />);

    await user.click(screen.getByRole("button", { name: "From Jira" }));

    expect(screen.getByText(/no synced jira work items found/i)).toBeInTheDocument();
    expect(screen.queryByLabelText("Backlog text")).not.toBeInTheDocument();
  });

  it("switches to the Jira tab and lists synced work items available for selection", async () => {
    const user = userEvent.setup();
    render(<NewAnalysisForm workItems={[jiraItem()]} />);

    await user.click(screen.getByRole("button", { name: "From Jira" }));

    expect(screen.getByText("Portal authentication and session management")).toBeInTheDocument();
    expect(screen.getByText(/no items selected/i)).toBeInTheDocument();
  });

  it("fills goal, structured items, and constraints from the sample project", async () => {
    const user = userEvent.setup();
    render(<NewAnalysisForm workItems={[]} />);

    await user.click(screen.getByRole("button", { name: "Fill with a sample project" }));

    // Switches to structured mode with the sample backlog loaded.
    expect(screen.getByLabelText("Goal")).toHaveValue(
      "Deliver the client portal rebuild in 12 weeks",
    );
    expect(
      screen.getByDisplayValue("Auth and session management on the new identity service"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Budget (USD, optional)")).toHaveValue(250000);
    expect(screen.getByLabelText("Deadline (weeks, optional)")).toHaveValue(12);
    expect(screen.queryByLabelText("Backlog text")).not.toBeInTheDocument();
  });

  it("shows a client-side error and does not invoke the action when Goal is empty", async () => {
    const user = userEvent.setup();
    const { container } = render(<NewAnalysisForm workItems={[]} />);

    await user.type(screen.getByLabelText("Backlog text"), "Some backlog notes.");
    // The Goal input also has the native HTML `required` attribute, so a
    // real click on the submit button never reaches this component's own
    // onSubmit handler while Goal is empty: the browser's built-in
    // constraint validation blocks the submit event first (jsdom correctly
    // emulates this). Dispatching `submit` directly exercises this
    // component's own hand-rolled `validateComposerFormValues` fallback in
    // isolation, the same layer that also guards fields with no native
    // `required` attribute (see the structured-items test below, which does
    // go through a real click since its Title input isn't marked required).
    fireEvent.submit(container.querySelector("form")!);

    expect(await screen.findByText("Goal is required.")).toBeInTheDocument();
    expect(createAnalysisAction).not.toHaveBeenCalled();
  });

  it("shows a client-side error in structured mode when no work item has a title", async () => {
    const user = userEvent.setup();
    render(<NewAnalysisForm workItems={[]} />);

    await user.type(screen.getByLabelText("Goal"), "Ship portal v2");
    await user.click(screen.getByRole("button", { name: "Structured items" }));
    await user.click(screen.getByRole("button", { name: /generate scenarios/i }));

    expect(await screen.findByText(MISSING_WORK_ITEMS_MESSAGE)).toBeInTheDocument();
    expect(createAnalysisAction).not.toHaveBeenCalled();
    // The first title field is marked invalid and described by the message
    // (audit BL-33).
    const title = screen.getByLabelText("Title");
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(title).toHaveAttribute("aria-describedby", "item-title-0-error");
  });

  it("treats a goal-only submit as missing work items, never as an AI failure (audit BL-12)", async () => {
    const user = userEvent.setup();
    render(<NewAnalysisForm workItems={[]} />);

    // Backlog tab (the default) with a goal but no pasted text.
    await user.type(screen.getByLabelText("Goal"), "Ship portal v2");
    await user.click(screen.getByRole("button", { name: /generate scenarios/i }));

    expect(await screen.findByText(MISSING_WORK_ITEMS_MESSAGE)).toBeInTheDocument();
    expect(createAnalysisAction).not.toHaveBeenCalled();
    expect(screen.queryByText(/unexpected ai response/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/ai model/i)).not.toBeInTheDocument();
    const backlogText = screen.getByLabelText("Backlog text");
    expect(backlogText).toHaveAttribute("aria-invalid", "true");
    expect(backlogText).toHaveAttribute("aria-describedby", "backlogText-error");
    // Focus lands on the first invalid field: the goal is filled, so the
    // backlog textarea is first in the error order (audit BL-33).
    expect(backlogText).toHaveFocus();
  });

  it("invokes the (mocked) action once valid backlog-text input is submitted", async () => {
    const user = userEvent.setup();
    render(<NewAnalysisForm workItems={[]} />);

    await user.type(screen.getByLabelText("Goal"), "Ship portal v2 before the fall conference");
    await user.type(screen.getByLabelText("Backlog text"), "Backlog notes pasted from the planning doc.");
    await user.click(screen.getByRole("button", { name: /generate scenarios/i }));

    expect(createAnalysisAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Goal is required.")).not.toBeInTheDocument();
  });

  it("invokes the (mocked) action once a titled structured work item is submitted", async () => {
    const user = userEvent.setup();
    render(<NewAnalysisForm workItems={[]} />);

    await user.type(screen.getByLabelText("Goal"), "Ship portal v2 before the fall conference");
    await user.click(screen.getByRole("button", { name: "Structured items" }));
    await user.type(screen.getByLabelText("Title"), "Portal authentication");
    await user.click(screen.getByRole("button", { name: /generate scenarios/i }));

    expect(createAnalysisAction).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByText("Add at least one work item with a title."),
    ).not.toBeInTheDocument();
  });
});
