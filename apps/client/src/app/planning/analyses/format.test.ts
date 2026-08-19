import { describe, expect, it } from "vitest";

import {
  formatWorkingCompact,
  formatWorkingDelta,
  formatWorkingDuration,
  formatWorkingDurationRange,
  humanizeWeekMentions,
  workingDaysFromWeeks,
} from "./format";

describe("working-time formatting (one rule: round half-up to whole working days)", () => {
  it("converts weeks to working days with half-up rounding", () => {
    expect(workingDaysFromWeeks(0.8)).toBe(4);
    expect(workingDaysFromWeeks(3.82)).toBe(19);
    expect(workingDaysFromWeeks(14.34)).toBe(72);
    expect(workingDaysFromWeeks(0.05)).toBe(0);
    expect(workingDaysFromWeeks(3.1)).toBe(16); // 15.5 rounds half-up
  });

  it("formats sub-week durations as working days", () => {
    expect(formatWorkingDuration(0.8)).toBe("4 working days");
    expect(formatWorkingDuration(0.2)).toBe("1 working day");
  });

  it("formats whole weeks without a day part", () => {
    expect(formatWorkingDuration(3)).toBe("3 weeks");
    expect(formatWorkingDuration(1)).toBe("1 week");
  });

  it("formats weeks plus one day with singulars", () => {
    expect(formatWorkingDuration(3.2)).toBe("3 weeks and 1 working day");
    expect(formatWorkingDuration(1.2)).toBe("1 week and 1 working day");
  });

  it("formats weeks plus several days", () => {
    expect(formatWorkingDuration(3.82)).toBe("3 weeks and 4 working days");
    expect(formatWorkingDuration(14.34)).toBe("14 weeks and 2 working days");
  });

  it("never renders a zero-day duration as nothing", () => {
    expect(formatWorkingDuration(0.05)).toBe("less than 1 working day");
    expect(formatWorkingDuration(0)).toBe("less than 1 working day");
  });

  it("formats optimistic/expected/pessimistic ranges", () => {
    expect(formatWorkingDurationRange(2, 3.82, 5.2)).toBe(
      "about 3 weeks and 4 working days (2 weeks to 5 weeks and 1 working day)",
    );
  });

  it("formats deadline-delta wording", () => {
    expect(formatWorkingDelta(2.2)).toBe("about 2 weeks and 1 working day");
    expect(formatWorkingDelta(0.8)).toBe("about 4 working days");
  });

  it("compact form for bar captions", () => {
    expect(formatWorkingCompact(3.82)).toBe("3w 4d");
    expect(formatWorkingCompact(0.8)).toBe("4d");
    expect(formatWorkingCompact(3)).toBe("3w");
    expect(formatWorkingCompact(0.01)).toBe("<1d");
  });

  it("humanizes decimal week mentions in engine prose, leaving integers alone", () => {
    expect(
      humanizeWeekMentions(
        "Expected duration 11.65 weeks exceeds the 10-week deadline target by 1.65 weeks.",
      ),
    ).toBe(
      "Expected duration 11 weeks and 3 working days exceeds the 10-week deadline target by 1 week and 3 working days.",
    );
    expect(humanizeWeekMentions("pessimistic 16.61w exceeds it by 4.61 weeks")).toBe(
      "pessimistic 16 weeks and 3 working days exceeds it by 4 weeks and 3 working days",
    );
    // Integer mentions stay untouched.
    expect(humanizeWeekMentions("within the 12 weeks planned")).toBe("within the 12 weeks planned");
  });
});
