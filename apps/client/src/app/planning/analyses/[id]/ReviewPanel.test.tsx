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
  initialReviewActionState: { status: "idle" },
}));

import { ReviewPanel } from "./ReviewPanel";

describe("ReviewPanel", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows the current review status and defaults to the approve decision", () => {
    render(<ReviewPanel analysisId="fx-analysis-success" reviewStatus="pending" />);

    expect(screen.getByText("Current status:")).toBeInTheDocument();
    expect((screen.getByRole("radio", { name: "Approve" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByLabelText(/Selected option/i)).not.toBeInTheDocument();
  });

  it("reveals the selected-option field only when overriding", async () => {
    const user = userEvent.setup();
    render(<ReviewPanel analysisId="fx-analysis-success" reviewStatus="pending" />);

    await user.click(screen.getByRole("radio", { name: /Override with a different option/i }));

    expect(screen.getByLabelText(/Selected option/i)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Approve" }));

    expect(screen.queryByLabelText(/Selected option/i)).not.toBeInTheDocument();
  });

  it("requires a reason code and reason before submitting", () => {
    render(<ReviewPanel analysisId="fx-analysis-success" reviewStatus="pending" />);

    expect(screen.getByLabelText("Reason code")).toBeRequired();
    expect(screen.getByLabelText("Reason")).toBeRequired();
  });
});
