// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// The action imports server-only code; mock it so the client component renders.
vi.mock("./actions", () => ({
  deleteAccountAction: vi.fn(async (state: unknown) => state),
}));

import { DELETION_COPY } from "@/lib/deletion-copy";

import { DeleteWorkspaceForm } from "./delete-workspace-form";

describe("DeleteWorkspaceForm", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows the unmistakable workspace-deletion scope and the backups disclosure", () => {
    render(<DeleteWorkspaceForm workspaceName="Globex Corp" />);
    expect(screen.getByText(new RegExp(DELETION_COPY.workspace.slice(0, 40)))).toBeInTheDocument();
    expect(
      screen.getByText(/Backups and third-party provider records/i),
    ).toBeInTheDocument();
  });

  it("keeps the delete button disabled until the exact workspace name is typed (strong confirmation)", async () => {
    const user = userEvent.setup();
    render(<DeleteWorkspaceForm workspaceName="Globex Corp" />);
    const button = screen.getByRole("button", { name: /delete this workspace permanently/i });
    expect(button).toBeDisabled();

    const nameInput = screen.getByLabelText(/type the workspace name/i);
    await user.type(nameInput, "Globex");
    expect(button).toBeDisabled(); // partial name still blocked

    await user.type(nameInput, " Corp");
    expect(button).toBeEnabled(); // exact match unlocks
  });
});
