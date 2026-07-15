// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// The real action module imports server-only code (next/headers, @cba/db)
// that isn't runnable in a jsdom unit test. This component test targets
// only the client-side confirm-password validation, so the action itself
// is mocked out and never actually invoked (no submit is triggered).
vi.mock("./actions", () => ({
  changePasswordAction: vi.fn(async (state: unknown) => state),
}));

import { PasswordChangeForm } from "./password-change-form";

const MIN_PASSWORD_LENGTH = 12;

describe("PasswordChangeForm", () => {
  // The shared vitest environment is "node" and testing-library's global
  // auto-cleanup relies on a globally injected `afterEach`, which isn't
  // enabled here; clean up manually between tests (matches the convention in
  // src/app/planning/context/context-import-form.test.tsx).
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows a field error when the confirm-password field does not match the new password", async () => {
    const user = userEvent.setup();
    render(<PasswordChangeForm minPasswordLength={MIN_PASSWORD_LENGTH} />);

    await user.type(screen.getByLabelText("New password"), "a-valid-new-password");
    await user.type(screen.getByLabelText("Confirm new password"), "does-not-match");

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /change password/i })).toBeDisabled();
  });

  it("clears the field error and allows submit once the confirm password matches", async () => {
    const user = userEvent.setup();
    render(<PasswordChangeForm minPasswordLength={MIN_PASSWORD_LENGTH} />);

    await user.type(screen.getByLabelText("Current password"), "current-password-123");
    await user.type(screen.getByLabelText("New password"), "a-valid-new-password");
    await user.type(screen.getByLabelText("Confirm new password"), "a-valid-new-password");

    expect(screen.queryByText("Passwords do not match.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /change password/i })).toBeEnabled();
  });

  it("keeps submit disabled while the new password is shorter than the minimum length", async () => {
    const user = userEvent.setup();
    render(<PasswordChangeForm minPasswordLength={MIN_PASSWORD_LENGTH} />);

    await user.type(screen.getByLabelText("Current password"), "current-password-123");
    await user.type(screen.getByLabelText("New password"), "short");
    await user.type(screen.getByLabelText("Confirm new password"), "short");

    expect(
      await screen.findByText("New password must be at least 12 characters."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /change password/i })).toBeDisabled();
  });
});
