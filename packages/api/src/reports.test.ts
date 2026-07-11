import { describe, expect, it } from "vitest";
import { requiresHumanReviewForExport } from "@cba/core";

describe("report export gating", () => {
  it("blocks unresolved human review", () => {
    expect(
      requiresHumanReviewForExport({
        requiresHumanReview: true,
        reviewStatus: "pending",
      }).allowed,
    ).toBe(false);
  });

  it("allows approved or overridden reviews", () => {
    expect(
      requiresHumanReviewForExport({
        requiresHumanReview: true,
        reviewStatus: "approved",
      }).allowed,
    ).toBe(true);
    expect(
      requiresHumanReviewForExport({
        requiresHumanReview: true,
        reviewStatus: "overridden",
      }).allowed,
    ).toBe(true);
  });
});
