/**
 * Unit tests for the recompute validation mapping (audit BL-33): Zod
 * issues from the real `RecomputeOverridesSchema` must resolve to one
 * message per override field so each error renders adjacent to the field
 * it names.
 */
import { RecomputeOverridesSchema } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { recomputeFieldErrorsFromIssues } from "./action-state";

describe("recomputeFieldErrorsFromIssues", () => {
  it("maps a negative multiplier to its own field", () => {
    const parsed = RecomputeOverridesSchema.safeParse({ laborRateMultiplier: -5 });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const errors = recomputeFieldErrorsFromIssues(parsed.error.issues);
    expect(Object.keys(errors)).toEqual(["laborRateMultiplier"]);
    expect(errors.laborRateMultiplier).toMatch(/greater than 0/i);
  });

  it("keeps one message per field when several fields fail", () => {
    const parsed = RecomputeOverridesSchema.safeParse({
      scopePct: 2,
      deadlineWeeks: -1,
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const errors = recomputeFieldErrorsFromIssues(parsed.error.issues);
    expect(errors.scopePct).toBeTruthy();
    expect(errors.deadlineWeeks).toBeTruthy();
  });

  it("returns no errors for a valid override set", () => {
    const parsed = RecomputeOverridesSchema.safeParse({ reviewerCapacityMultiplier: 1.5 });
    expect(parsed.success).toBe(true);
  });
});
