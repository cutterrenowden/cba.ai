import { describe, expect, it } from "vitest";

import {
  ABSORPTION_CEILING_DEFINITION,
  SAMPLE_ABSORPTION,
  SAMPLE_HEADLINE,
  SAMPLE_ORG,
  SAMPLE_WORKSPACES,
  runSampleAnalysis,
} from "./sample-analysis";

/**
 * Canonical family display names (mirrors
 * packages/contracts/src/scenario-names.ts, which marketing intentionally
 * does not import). If a name changes there, this list — and the sample
 * copy — must change with it.
 */
const CANONICAL_FAMILY_NAMES: Record<string, string> = {
  engineer_only: "Engineer-led",
  ai_heavy: "AI-heavy",
  balanced_hybrid: "Balanced hybrid",
  intern_friendly: "Intern pod",
  contractor_boost: "Contractor boost",
};

describe("sample workspaces", () => {
  it("exposes at least three distinct planning situations", () => {
    expect(SAMPLE_WORKSPACES.length).toBeGreaterThanOrEqual(3);
    const ids = new Set(SAMPLE_WORKSPACES.map((workspace) => workspace.id));
    expect(ids.size).toBe(SAMPLE_WORKSPACES.length);
  });

  it("labels every workspace as fictional or synthetic", () => {
    for (const workspace of SAMPLE_WORKSPACES) {
      const marker = `${workspace.ticket.title} ${workspace.ticket.source}`.toLowerCase();
      expect(
        marker.includes("fictional") || marker.includes("synthetic"),
        `${workspace.id} must be labeled fictional/synthetic`,
      ).toBe(true);
    }
  });

  it("keeps the scan highlight index inside the backlog preview", () => {
    for (const workspace of SAMPLE_WORKSPACES) {
      expect(workspace.backlogPreview.length).toBeGreaterThanOrEqual(4);
      expect(workspace.constraintIndex).toBeGreaterThanOrEqual(0);
      expect(workspace.constraintIndex).toBeLessThan(
        workspace.backlogPreview.length,
      );
    }
  });

  it("uses canonical scenario-family names on every row", () => {
    for (const workspace of SAMPLE_WORKSPACES) {
      for (const row of workspace.result.rows) {
        expect(CANONICAL_FAMILY_NAMES[row.id], `${workspace.id}/${row.id}`).toBe(
          row.label,
        );
      }
    }
  });

  it("has exactly one recommended row matching recommendedId", () => {
    for (const workspace of SAMPLE_WORKSPACES) {
      const recommended = workspace.result.rows.filter(
        (row) => row.status === "recommended",
      );
      expect(recommended, workspace.id).toHaveLength(1);
      expect(recommended[0].id).toBe(workspace.result.recommendedId);
    }
  });

  it("carries a structured rejection code on every rejected row and none elsewhere", () => {
    for (const workspace of SAMPLE_WORKSPACES) {
      for (const row of workspace.result.rows) {
        if (row.status === "rejected") {
          expect(row.rejectionCode, `${workspace.id}/${row.id}`).toBeTruthy();
        } else {
          expect(row.rejectionCode, `${workspace.id}/${row.id}`).toBeUndefined();
        }
      }
    }
  });

  it("keeps triplets ordered optimistic <= expected <= pessimistic", () => {
    for (const workspace of SAMPLE_WORKSPACES) {
      for (const row of workspace.result.rows) {
        expect(row.costUsd.optimistic).toBeLessThanOrEqual(row.costUsd.expected);
        expect(row.costUsd.expected).toBeLessThanOrEqual(row.costUsd.pessimistic);
        expect(row.durationWeeks.optimistic).toBeLessThanOrEqual(
          row.durationWeeks.expected,
        );
        expect(row.durationWeeks.expected).toBeLessThanOrEqual(
          row.durationWeeks.pessimistic,
        );
      }
    }
  });

  it("keeps the ceiling percent displayable (0-100)", () => {
    for (const workspace of SAMPLE_WORKSPACES) {
      const percent = workspace.result.ceiling.supportsPercent;
      expect(percent).toBeGreaterThanOrEqual(0);
      expect(percent).toBeLessThanOrEqual(100);
      expect(workspace.result.stats).toHaveLength(3);
      expect(workspace.result.signals.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("runSampleAnalysis", () => {
  it("returns the workspace's precomputed result", () => {
    for (const workspace of SAMPLE_WORKSPACES) {
      expect(runSampleAnalysis(workspace.id)).toBe(workspace.result);
    }
  });

  it("falls back to the flagship workspace for unknown ids", () => {
    expect(runSampleAnalysis("nope")).toBe(SAMPLE_WORKSPACES[0].result);
  });
});

describe("flagship sample consistency", () => {
  it("keeps the home-page absorption numbers consistent", () => {
    const percent = Math.round(
      (SAMPLE_ABSORPTION.reviewHoursPerWeekAvailable /
        SAMPLE_ABSORPTION.reviewHoursPerWeekRequiredByAiHeavy) *
        100,
    );
    expect(percent).toBe(SAMPLE_ABSORPTION.supportsPercentOfProposedAiOutput);
    expect(SAMPLE_HEADLINE.answer).toContain(
      `${SAMPLE_ABSORPTION.supportsPercentOfProposedAiOutput}%`,
    );
  });

  it("keeps the headline savings figure derivable from the scenario triplets", () => {
    const meridian = SAMPLE_WORKSPACES[0];
    const recommended = meridian.result.rows.find(
      (row) => row.id === meridian.result.recommendedId,
    );
    const aiHeavy = meridian.result.rows.find((row) => row.id === "ai_heavy");
    expect(recommended).toBeDefined();
    expect(aiHeavy).toBeDefined();
    // The headline compares the AI-heavy plan's realistic (pessimistic) cost
    // against the recommended plan's expected cost.
    const savingsUsd =
      aiHeavy!.costUsd.pessimistic - recommended!.costUsd.expected;
    expect(savingsUsd).toBeGreaterThan(0);
    expect(savingsUsd % 1_000).toBe(0);
    expect(SAMPLE_HEADLINE.answer).toContain(`$${savingsUsd / 1_000}k`);
  });

  it("labels the flagship organization fictional", () => {
    expect(SAMPLE_ORG.name.toLowerCase()).toContain("fictional");
  });

  it("pins the canonical absorption-ceiling sentence", () => {
    expect(ABSORPTION_CEILING_DEFINITION).toBe(
      "The absorption ceiling is the share of proposed AI output your review capacity can sustain.",
    );
  });

  it("keeps the flagship workspace aligned with the proof card", () => {
    const meridian = SAMPLE_WORKSPACES[0];
    expect(meridian.ticket.title).toContain("Meridian");
    expect(meridian.result.ceiling.supportsPercent).toBe(
      SAMPLE_ABSORPTION.supportsPercentOfProposedAiOutput,
    );
  });
});
