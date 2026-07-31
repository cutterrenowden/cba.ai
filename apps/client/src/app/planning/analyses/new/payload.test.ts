/**
 * Unit tests for the composer's hand-rolled validation mirror (audit
 * BL-12): a goal-only submit must be reported as a missing-work-items
 * validation problem — in every input mode — so nothing ever reaches the
 * LLM path just to fail there.
 */
import { describe, expect, it } from "vitest";

import {
  MISSING_WORK_ITEMS_MESSAGE,
  emptyComposerFormValues,
  validateComposerFormValues,
  type ComposerFormValues,
} from "./payload";

function values(overrides: Partial<ComposerFormValues> = {}): ComposerFormValues {
  return { ...emptyComposerFormValues(), ...overrides };
}

describe("validateComposerFormValues (audit BL-12)", () => {
  it("flags an empty pasted backlog as missing work items, not as valid input", () => {
    const errors = validateComposerFormValues(values({ goal: "Ship portal v2" }));
    expect(errors.backlogText).toBe(MISSING_WORK_ITEMS_MESSAGE);
    expect(errors.goal).toBeUndefined();
  });

  it("flags whitespace-only backlog text the same way", () => {
    const errors = validateComposerFormValues(
      values({ goal: "Ship portal v2", backlogText: "   \n " }),
    );
    expect(errors.backlogText).toBe(MISSING_WORK_ITEMS_MESSAGE);
  });

  it("accepts a goal plus non-empty backlog text", () => {
    const errors = validateComposerFormValues(
      values({ goal: "Ship portal v2", backlogText: "Tickets pasted here." }),
    );
    expect(errors).toEqual({});
  });

  it("flags structured mode with no titled item using the same message", () => {
    const errors = validateComposerFormValues(
      values({ goal: "Ship portal v2", inputMode: "structured" }),
    );
    expect(errors.workItems).toBe(MISSING_WORK_ITEMS_MESSAGE);
  });

  it("still requires the goal independently", () => {
    const errors = validateComposerFormValues(values({ backlogText: "Tickets." }));
    expect(errors.goal).toBe("Goal is required.");
    expect(errors.backlogText).toBeUndefined();
  });
});
