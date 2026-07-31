import { describe, expect, it } from "vitest";

import { ceilingWhatIfClause } from "./ceiling-what-if";

const CEILING = {
  reviewHoursPerWeekAvailable: 3.2,
  reviewHoursPerWeekRequiredAtFullAi: 4.15,
};

describe("ceilingWhatIfClause (ux-c2-02)", () => {
  it("answers the ×1.5 what-if: 3.2 × 1.5 = 4.8 clears the 4.15 needed", () => {
    expect(
      ceilingWhatIfClause({ reviewerCapacityMultiplier: 1.5 }, CEILING),
    ).toBe(
      "Applied to the current figure, this version's ×1.5 reviewer-capacity premise would sustain 4.8 review h/wk — clearing the 4.15 h/wk needed.",
    );
  });

  it("states the honest downside on a ×0.5 stress test", () => {
    expect(
      ceilingWhatIfClause({ reviewerCapacityMultiplier: 0.5 }, CEILING),
    ).toBe(
      "Applied to the current figure, this version's ×0.5 reviewer-capacity premise would sustain 1.6 review h/wk — still below the 4.15 h/wk needed.",
    );
  });

  it("stays silent when other overrides could move the demand side", () => {
    expect(
      ceilingWhatIfClause(
        { reviewerCapacityMultiplier: 1.5, scopePct: 0.7 },
        CEILING,
      ),
    ).toBeNull();
    expect(
      ceilingWhatIfClause(
        { reviewerCapacityMultiplier: 1.5, effortMultiplier: 1.2 },
        CEILING,
      ),
    ).toBeNull();
  });

  it("stays silent without a reviewer-capacity override, on ×1, and on empty overrides", () => {
    expect(ceilingWhatIfClause(null, CEILING)).toBeNull();
    expect(ceilingWhatIfClause(undefined, CEILING)).toBeNull();
    expect(ceilingWhatIfClause({}, CEILING)).toBeNull();
    expect(ceilingWhatIfClause({ reviewerCapacityMultiplier: 1 }, CEILING)).toBeNull();
    expect(ceilingWhatIfClause({ effortMultiplier: 1.2 }, CEILING)).toBeNull();
  });

  it("ignores explicitly-undefined keys when deciding the override is sole", () => {
    expect(
      ceilingWhatIfClause(
        { reviewerCapacityMultiplier: 1.5, scopePct: undefined },
        CEILING,
      ),
    ).not.toBeNull();
  });
});
