// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// The real action module imports server-only code (next/headers via
// requireUser, next/cache) that isn't runnable in a jsdom unit test. This
// component test targets only the client-side render of the panel, so the
// action is mocked out and never actually invoked.
vi.mock("./actions", () => ({
  exportAction: vi.fn(async (state: unknown) => state),
}));

import { ExportPanel } from "./ExportPanel";

describe("ExportPanel", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("offers the two export formats and a submit button", () => {
    render(<ExportPanel analysisId="fx-analysis-approved" canReview={false} />);

    const select = screen.getByLabelText("Format") as HTMLSelectElement;
    expect([...select.options].map((option) => option.value)).toEqual(["markdown", "json"]);
    expect(screen.getByRole("button", { name: /Export report/i })).toBeInTheDocument();
  });

  it("carries polite live regions for submit/completion announcements (07-accessibility-16)", () => {
    const { container } = render(
      <ExportPanel analysisId="fx-analysis-approved" canReview={false} />,
    );

    // Both regions exist from first render (so their later text mutations
    // are observed and announced); they are empty until an export runs.
    const regions = container.querySelectorAll('p[aria-live="polite"]');
    expect(regions.length).toBeGreaterThanOrEqual(2);
    for (const region of regions) {
      expect(region).toHaveTextContent("");
    }
  });
});
