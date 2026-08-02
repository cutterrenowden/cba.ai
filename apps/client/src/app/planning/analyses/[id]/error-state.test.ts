import { describe, expect, it } from "vitest";
import type { AnalysisResponse } from "@cba/contracts";

import { showsNoPlanBody, terminalFailure } from "./error-state";

type Terminal = Pick<AnalysisResponse, "status" | "error" | "createdAt" | "scenarioSet">;

function row(overrides: Partial<Terminal> = {}): Terminal {
  return {
    status: "complete",
    error: null,
    createdAt: "2026-07-30T10:00:00.000Z",
    scenarioSet: {
      candidates: [],
      rejected: [],
      recommendedPlanId: null,
      named: {},
      warnings: [],
    } as unknown as AnalysisResponse["scenarioSet"],
    ...overrides,
  };
}

describe("terminalFailure", () => {
  it("returns null for a run that did not fail", () => {
    expect(terminalFailure(row())).toBeNull();
    expect(terminalFailure(row({ status: "running" }))).toBeNull();
  });

  it("returns the stored failure detail when the run recorded one", () => {
    const failure = terminalFailure(
      row({
        status: "error",
        error: {
          code: "LLM_UNAVAILABLE",
          message: "The planning model was unavailable.",
          retryable: true,
          occurredAt: "2026-07-30T10:05:00.000Z",
        },
      }),
    );
    expect(failure?.message).toBe("The planning model was unavailable.");
    expect(failure?.code).toBe("LLM_UNAVAILABLE");
  });

  it("falls back to a plain-language retryable failure when the detail is missing", () => {
    // The read mapper reports `{}` (a JSON sentinel that lost identity) as
    // absent. The page must still render a FAILURE, not fall through.
    const failure = terminalFailure(row({ status: "error", error: null }));
    expect(failure).not.toBeNull();
    expect(failure!.retryable).toBe(true);
    expect(failure!.message).toMatch(/stopped before it finished/);
    // No internal detail, no blame on the customer's inputs.
    expect(failure!.message).not.toMatch(/constraint/i);
  });
});

describe("showsNoPlanBody", () => {
  it("is true only for a completed run that produced zero candidates", () => {
    expect(showsNoPlanBody(row())).toBe(true);
  });

  it("is false for an errored run, with or without stored detail", () => {
    expect(showsNoPlanBody(row({ status: "error", error: null }))).toBe(false);
    expect(
      showsNoPlanBody(
        row({
          status: "error",
          error: {
            code: "TIMEOUT",
            message: "The analysis timed out.",
            retryable: true,
            occurredAt: "2026-07-30T10:05:00.000Z",
          },
        }),
      ),
    ).toBe(false);
  });

  it("is false while the run is still going", () => {
    expect(showsNoPlanBody(row({ status: "running" }))).toBe(false);
  });

  it("is false once the engine returned at least one candidate", () => {
    expect(
      showsNoPlanBody(
        row({
          scenarioSet: {
            candidates: [{ id: "engineer_only@1" }],
            rejected: [],
            recommendedPlanId: "engineer_only@1",
            named: {},
            warnings: [],
          } as unknown as AnalysisResponse["scenarioSet"],
        }),
      ),
    ).toBe(false);
  });
});
