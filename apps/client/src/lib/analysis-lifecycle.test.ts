import { describe, expect, it } from "vitest";

import { analysisLifecycleDetail, analysisLifecycleStatus } from "./analysis-lifecycle";

describe("analysisLifecycleStatus", () => {
  it("shows Approved (never 'Review required') once a reviewer approves", () => {
    const derived = analysisLifecycleStatus("review_required", "approved");
    expect(derived.label).toBe("Approved");
    expect(derived.tone).toBe("positive");
    expect(derived.label).not.toContain("Review required");
  });

  it("shows Awaiting review while the gate is unresolved", () => {
    expect(analysisLifecycleStatus("review_required", "pending")).toEqual({
      label: "Awaiting review",
      tone: "pending",
    });
    expect(analysisLifecycleStatus("review_required", "info_requested")).toEqual({
      label: "Awaiting review — info requested",
      tone: "pending",
    });
  });

  it("maps the remaining decision states", () => {
    expect(analysisLifecycleStatus("review_required", "rejected").label).toBe("Rejected");
    expect(analysisLifecycleStatus("review_required", "overridden").label).toBe("Overridden");
    expect(analysisLifecycleStatus("complete", "not_required").label).toBe("Complete");
  });

  it("failed runs read as no-viable-plan regardless of review state", () => {
    expect(analysisLifecycleStatus("failed", "pending").label).toBe("No plan possible");
    expect(analysisLifecycleStatus("failed", "pending").tone).toBe("rejected");
  });

  it("falls back to humanized text for unknown states, never snake_case", () => {
    const derived = analysisLifecycleStatus("complete", "some_new_state");
    expect(derived.label).toBe("some new state");
  });
});

describe("analysisLifecycleDetail", () => {
  const formatDate = (iso: string) => iso.slice(0, 10);
  const decision = {
    decisionId: "d1",
    decision: "approve" as const,
    reasonCode: "capacity_confirmed",
    reason: "ok",
    selectedOption: null,
    decidedByName: "Riley Reviewer",
    decidedByEmail: "reviewer@acme.test",
    decidedAt: "2026-07-29T11:00:00.000Z",
  };

  it("attributes decided states to the decider and date", () => {
    expect(
      analysisLifecycleDetail(
        { status: "review_required", reviewStatus: "approved", latestReviewDecision: decision },
        formatDate,
      ),
    ).toBe("Approved by Riley Reviewer on 2026-07-29");
  });

  it("shows the bare status while undecided", () => {
    expect(
      analysisLifecycleDetail(
        { status: "review_required", reviewStatus: "pending", latestReviewDecision: null },
        formatDate,
      ),
    ).toBe("Awaiting review");
  });
});
