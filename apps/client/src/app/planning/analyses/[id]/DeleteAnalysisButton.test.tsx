// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./actions", () => ({
  deleteAnalysisAction: vi.fn(async (state: unknown) => state),
}));

import { DELETION_COPY } from "@/lib/deletion-copy";

import { DeleteAnalysisButton } from "./DeleteAnalysisButton";

describe("DeleteAnalysisButton", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows the analysis-deletion scope (ARCHITECT results, not Jira) and backups disclosure", () => {
    render(<DeleteAnalysisButton analysisId="a-1" />);
    expect(screen.getByText(new RegExp(DELETION_COPY.analysis.slice(0, 40)))).toBeInTheDocument();
    expect(screen.getByText(/does not affect your Jira data/i)).toBeInTheDocument();
    expect(screen.getByText(/Backups and third-party provider records/i)).toBeInTheDocument();
  });

  it("requires a second confirming click before it can delete (strong confirmation)", async () => {
    const user = userEvent.setup();
    render(<DeleteAnalysisButton analysisId="a-1" />);
    // First state: a plain "Delete analysis" button.
    expect(screen.getByRole("button", { name: /^delete analysis$/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^delete analysis$/i }));
    // Second state: an explicit confirm label + a cancel affordance.
    expect(screen.getByRole("button", { name: /confirm delete analysis/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
  });
});
