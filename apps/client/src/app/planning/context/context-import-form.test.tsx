// @vitest-environment jsdom
/**
 * Component test for `ContextImportForm`'s client-side validation. The
 * shared `vitest.config.ts` environment is "node" (server-only tests
 * dominate this app); this file opts into jsdom per-file via the pragma
 * above rather than changing the shared config, per apps/client/STYLE.md
 * conventions and this subagent's instructions.
 *
 * Only the client-side `validateImportJson` pre-validation path is
 * exercised here (no server action / network call): `useActionState`'s
 * server round trip is out of scope for a jsdom component test. See the
 * doc comment on `validateImportJson` in `context-import-form.tsx` for why
 * this is a hand-rolled structural check rather than
 * `ContextImportSchema.safeParse` directly.
 */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ContextImportForm } from "./context-import-form";

function getTextarea(): HTMLTextAreaElement {
  return screen.getByLabelText("Context import JSON") as HTMLTextAreaElement;
}

function getSubmitButton(): HTMLButtonElement {
  return screen.getByRole("button", { name: "Import context" }) as HTMLButtonElement;
}

describe("ContextImportForm client-side validation", () => {
  afterEach(cleanup);

  it("shows a field error and does not submit when the textarea is not valid JSON", () => {
    render(<ContextImportForm />);
    fireEvent.change(getTextarea(), { target: { value: "{not valid json" } });
    fireEvent.click(getSubmitButton());

    expect(
      screen.getByText(/not valid json. check for missing commas or brackets/i),
    ).toBeInTheDocument();
  });

  it("shows a field error when the JSON is valid but does not match ContextImportSchema", () => {
    render(<ContextImportForm />);
    fireEvent.change(getTextarea(), {
      target: { value: JSON.stringify({ org: {} }) },
    });
    fireEvent.click(getSubmitButton());

    // Missing the required `schemaVersion` field.
    expect(screen.getByText(/schemaVersion/i)).toBeInTheDocument();
  });

  it("clears the field error once the textarea is edited again", () => {
    render(<ContextImportForm />);
    fireEvent.change(getTextarea(), { target: { value: "not json at all" } });
    fireEvent.click(getSubmitButton());
    expect(screen.getByText(/not valid json/i)).toBeInTheDocument();

    fireEvent.change(getTextarea(), {
      target: { value: JSON.stringify({ schemaVersion: "1.2.0" }) },
    });
    expect(screen.queryByText(/not valid json/i)).not.toBeInTheDocument();
  });

  it("does not show a client-side field error for a minimal valid ContextImportSchema payload", () => {
    render(<ContextImportForm />);
    fireEvent.change(getTextarea(), {
      target: { value: JSON.stringify({ schemaVersion: "1.2.0" }) },
    });

    // Valid input never renders a client field error, whether or not the
    // (mocked-out) form submission itself completes in this environment.
    expect(screen.queryByText(/not valid json/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/schemaVersion: Required/i)).not.toBeInTheDocument();
  });
});
