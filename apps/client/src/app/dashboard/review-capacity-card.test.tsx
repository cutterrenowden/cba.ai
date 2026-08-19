// @vitest-environment jsdom
/**
 * The dashboard's only quantitative card (rescue pass 4). Four evaluators
 * independently flagged the dashboard as the first thing a customer sees,
 * and this card as the only number on it, so its copy is pinned here:
 *
 *  - no internal vocabulary ("absorption ceiling", "proposed AI output")
 *  - every quantity the jargon version carried still renders
 *  - heading → what it means → what to do
 *  - the scope is stated, because the ceiling is workspace-wide while the
 *    card sits under a specific featured analysis
 */
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReviewCapacityCard } from "./review-capacity-card";

afterEach(() => {
  document.body.innerHTML = "";
});

const BANNED_VOCABULARY = [
  "absorption",
  "packet",
  "plan shape",
  "composition template",
  "flip threshold",
  "evidence standing",
  "recompute lineage",
  "feasib",
  "binder",
  "envelope",
  "orchestration",
  "ai effort-hour",
  "proposed ai output",
  // Pass 5: kept identical to the capacity board's list, which the same
  // review-capacity story now spans.
  "review chain",
  "ai suitability",
];

function expectNoInternalVocabulary(): void {
  const text = document.body.textContent?.toLowerCase() ?? "";
  for (const term of BANNED_VOCABULARY) {
    expect(text, `internal vocabulary "${term}" is visible`).not.toContain(term);
  }
}

const constrained = {
  reviewHoursPerWeekAvailable: 3.2,
  reviewHoursPerWeekRequiredAtFullAi: 4.15,
  maxAiThroughputMultiplier: 0.77,
  bindingConstraint: "reviewer_capacity" as const,
  notes: [],
};

describe("ReviewCapacityCard", () => {
  it("P1: plain heading, plain meaning, and the action — no internal vocabulary", () => {
    render(<ReviewCapacityCard ceiling={constrained} />);
    expect(screen.getByText("Review capacity")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your reviewers can keep up with about 77% of the AI output your synced work would produce.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /add dedicated review hours or send less of the work to AI/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open capacity board" })).toHaveAttribute(
      "href",
      "/planning/capacity",
    );
    expectNoInternalVocabulary();
  });

  it("P1: the quantities survive the de-jargoning — this is not a deletion of information", () => {
    render(<ReviewCapacityCard ceiling={constrained} />);
    // 77%, 3.2 sustained, 4.15 needed: all three still on screen, in the
    // engine's own round2 representation.
    expect(screen.getByText(/77%/)).toBeInTheDocument();
    expect(
      screen.getByText(
        /3\.2 review hours per week sustained, 4\.15 needed to review every AI-suitable item/,
      ),
    ).toBeInTheDocument();
  });

  it("P2: states its scope, since the ceiling is workspace-wide, not the featured analysis", () => {
    render(<ReviewCapacityCard ceiling={constrained} />);
    expect(
      screen.getByText(/Across all work synced into this workspace/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/this plan/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/this backlog/i)).not.toBeInTheDocument();
  });

  it("covers the has-headroom case with its own action line", () => {
    render(
      <ReviewCapacityCard
        ceiling={{
          ...constrained,
          reviewHoursPerWeekAvailable: 8,
          maxAiThroughputMultiplier: 1.93,
        }}
      />,
    );
    expect(
      screen.getByText(
        "Your reviewers can keep up with all of the AI output your synced work would produce.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/check the capacity board before you add more AI work/),
    ).toBeInTheDocument();
    // No bare "1.93x headroom" multiplier: a raw ratio is not a sentence.
    expect(screen.queryByText(/1\.93/)).not.toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("renders nothing when no work is AI-suitable (no share to report)", () => {
    const { container } = render(
      <ReviewCapacityCard
        ceiling={{ ...constrained, maxAiThroughputMultiplier: null }}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
