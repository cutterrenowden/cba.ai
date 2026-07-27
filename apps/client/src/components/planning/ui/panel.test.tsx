// @vitest-environment jsdom
/**
 * Covers the compact `PermissionDenied` variant introduced for the Team page.
 * A restricted page is a normal state, not an error, so the compact form has
 * to stay inside a bounded card rather than filling the viewport.
 */
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

// The shared vitest.config.ts doesn't set `test.globals: true`, so
// @testing-library/react's automatic afterEach(cleanup) registration doesn't
// kick in - see context-sections.test.tsx for the same note.
afterEach(cleanup);

import { PermissionDenied } from "./panel";

const TEAM_COPY = {
  title: "Team access restricted",
  description:
    "Only workspace administrators can invite teammates or manage roles.",
  hint: "Contact a workspace administrator if you need access changed.",
};

describe("PermissionDenied (compact)", () => {
  it("renders the heading, body, and supporting text", () => {
    render(<PermissionDenied compact {...TEAM_COPY} />);

    expect(screen.getByText(TEAM_COPY.title)).toBeInTheDocument();
    expect(screen.getByText(TEAM_COPY.description)).toBeInTheDocument();
    expect(screen.getByText(TEAM_COPY.hint)).toBeInTheDocument();
  });

  it("stays a bounded, left-aligned settings card", () => {
    const { container } = render(<PermissionDenied compact {...TEAM_COPY} />);
    const card = container.firstElementChild;

    expect(card).toHaveClass("max-w-2xl");
    expect(card?.className).not.toContain("text-center");
    // py-stack-lg is the tall full-page treatment; the compact card must not
    // reintroduce it.
    expect(card?.className).not.toContain("py-stack-lg");
  });

  it("uses the same card border and surface as other settings panels", () => {
    const { container } = render(<PermissionDenied compact {...TEAM_COPY} />);
    const card = container.firstElementChild;

    expect(card).toHaveClass("rounded-plan-lg");
    expect(card).toHaveClass("border-outline-variant");
    expect(card).toHaveClass("bg-surface");
  });
});

describe("PermissionDenied (default)", () => {
  it("keeps the existing centered treatment for other pages", () => {
    const { container } = render(<PermissionDenied />);
    const card = container.firstElementChild;

    expect(card).toHaveClass("text-center");
    expect(screen.getByText("Access restricted")).toBeInTheDocument();
  });

  it("omits the supporting line when no hint is given", () => {
    render(<PermissionDenied title="Nope" description="No access." />);
    expect(screen.queryByText(TEAM_COPY.hint)).not.toBeInTheDocument();
  });
});
