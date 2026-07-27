import { describe, expect, it } from "vitest";
import { AnalysisResponseSchema, loadFixture, type AnalysisResponse } from "@cba/contracts";

import {
  currentWorkflowStep,
  isFirstTimeUser,
  selectFeaturedAnalysis,
  type WorkflowState,
} from "./dashboard-state";

function analysis(overrides: Partial<AnalysisResponse>): AnalysisResponse {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  const base = AnalysisResponseSchema.parse(fixture.data) as AnalysisResponse;
  return AnalysisResponseSchema.parse({ ...base, ...overrides }) as AnalysisResponse;
}

const incompleteContextSteps: WorkflowState[] = [
  { label: "Import backlog", hint: "", href: "/planning/analyses/new", done: true },
  { label: "Company context", hint: "", href: "/planning/context", done: false },
  { label: "Capacity", hint: "", href: "/planning/capacity", done: false },
];

describe("dashboard state", () => {
  it("treats a user with no analyses as first-time", () => {
    expect(isFirstTimeUser([])).toBe(true);
  });

  it("prioritizes an older pending analysis over a newer completed one", () => {
    const pending = analysis({
      id: "pending",
      createdAt: "2026-07-10T10:00:00.000Z",
      reviewStatus: "pending",
    });
    const completed = analysis({
      id: "completed",
      createdAt: "2026-07-11T10:00:00.000Z",
      reviewStatus: "approved",
    });

    expect(selectFeaturedAnalysis([completed, pending])?.id).toBe("pending");
  });

  it("uses the newest update within the same actionable priority", () => {
    const older = {
      ...analysis({
        id: "pending-older",
        createdAt: "2026-07-10T10:00:00.000Z",
        reviewStatus: "pending",
      }),
      updatedAt: "2026-07-12T10:00:00.000Z",
    };
    const newer = {
      ...analysis({
        id: "pending-newer",
        createdAt: "2026-07-09T10:00:00.000Z",
        reviewStatus: "pending",
      }),
      updatedAt: "2026-07-13T10:00:00.000Z",
    };

    expect(selectFeaturedAnalysis([older, newer])?.id).toBe("pending-newer");
  });

  it("prioritizes information requested over other actionable analyses", () => {
    const pending = analysis({
      id: "pending",
      createdAt: "2026-07-13T10:00:00.000Z",
      reviewStatus: "pending",
    });
    const infoRequested = analysis({
      id: "info-requested",
      createdAt: "2026-07-10T10:00:00.000Z",
      reviewStatus: "info_requested",
    });

    expect(selectFeaturedAnalysis([pending, infoRequested])?.id).toBe("info-requested");
  });

  it("keeps setup actionable when an analysis exists without complete company context", () => {
    expect(isFirstTimeUser([analysis({ id: "active", reviewStatus: "pending" })])).toBe(false);
    expect(currentWorkflowStep(incompleteContextSteps)?.label).toBe("Company context");
  });
});
