// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IntegrationStatus } from "@cba/contracts";

vi.mock("./actions", () => ({
  connectJiraAction: vi.fn(async (s: unknown) => s),
  disconnectJiraAction: vi.fn(async (s: unknown) => s),
  syncJiraAction: vi.fn(async (s: unknown) => s),
  deleteJiraDataAction: vi.fn(async (s: unknown) => s),
}));

import { DELETION_COPY } from "@/lib/deletion-copy";

import { IntegrationsJiraCard } from "./integrations-jira-card";

const CONNECTED: IntegrationStatus = {
  provider: "jira",
  status: "connected",
  dataCategories: ["issue metadata"],
  lastSyncAt: null,
  connectedTo: "acme.atlassian.net",
};

describe("IntegrationsJiraCard deletion + import transparency", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("discloses what is imported and what is sent to AI", () => {
    render(<IntegrationsJiraCard initialStatus={CONNECTED} />);
    expect(screen.getByText(/what gets imported, and what is sent to ai/i)).toBeInTheDocument();
    expect(screen.getByText(/only work-item titles and descriptions/i)).toBeInTheDocument();
  });

  it("shows the unmistakable Jira-data deletion scope (ARCHITECT copy, not Jira) and backups disclosure", () => {
    render(<IntegrationsJiraCard initialStatus={CONNECTED} />);
    expect(screen.getByText(new RegExp(DELETION_COPY.jiraData.slice(0, 40)))).toBeInTheDocument();
    expect(screen.getByText(/does not disconnect Jira/i)).toBeInTheDocument();
    expect(screen.getByText(/Backups and third-party provider records/i)).toBeInTheDocument();
  });

  it("requires a confirming second click before deleting imported data", async () => {
    const user = userEvent.setup();
    render(<IntegrationsJiraCard initialStatus={CONNECTED} />);
    const button = screen.getByRole("button", { name: /^delete imported data$/i });
    await user.click(button);
    expect(
      screen.getByRole("button", { name: /confirm delete imported data/i }),
    ).toBeInTheDocument();
  });
});
