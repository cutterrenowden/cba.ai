import { describe, expect, it } from "vitest";
import type { PublicExecutionPlan, TargetOverage } from "@cba/contracts";

import { overTargetAction, reviewCapacityScenario, type LeverRow } from "./target-levers";

/**
 * A lever is only offered as a fix if applying it actually fixes something —
 * and the scenario the SENTENCE describes has to be the scenario the
 * ARITHMETIC scored.
 *
 * DEFECT 1 (evaluator: VP). Two targets breached, and the single "Next
 * action" line read: "To bring this plan within targets: extend the deadline
 * by about 4 weeks (to 12 weeks), raise the budget by $5,753 (to $13,753),
 * reduce scope, or add review capacity beyond the 3.2 h/week declared…". The
 * evaluator applied two of them exactly as written and the plan stayed out
 * of targets both times.
 *
 * DEFECT 2 (evaluator, rescue pass; reproduced on the rendered app). "add
 * review capacity beyond the 3.2 h/week declared" was scored against the
 * engine's FIXED 4x re-run. Recomputing the reproduced plan at 3.3 h/week —
 * literally "beyond the 3.2 declared" — moved 20.5 weeks to 20.0, still
 * about 10 weeks past a 10-week deadline. Recomputing at 12.8 h/week (4x,
 * what the arithmetic meant) landed at 9 weeks, inside the deadline. Every
 * lever now names the one capacity it was scored at.
 */

const BUDGET: TargetOverage = {
  target: "budget",
  limitValue: 8_000,
  actualValue: 13_753,
  overBy: 5_753,
  overPct: 0.719,
  unit: "usd",
};

const DEADLINE: TargetOverage = {
  target: "deadline",
  limitValue: 8,
  actualValue: 12,
  overBy: 4,
  overPct: 0.5,
  unit: "weeks",
};

/** Review capacity that would take four weeks off — enough for DEADLINE. */
const AMPLE_REVIEW_RELIEF = {
  totalWaitWeeks: 9,
  reviewWaitWeeks: 9,
  waitingPacketCount: 2,
  reviewWaitingPacketCount: 2,
  moreReviewCapacity: { multiplier: 4, durationWeeks: 8, savedWeeks: 4, savedShare: 0.33 },
  reviewConstrainedPacketIds: ["W1", "W2"],
  reviewerBound: true,
};

/** ...and review capacity that would take only a few days off. */
const SLIGHT_REVIEW_RELIEF = {
  ...AMPLE_REVIEW_RELIEF,
  moreReviewCapacity: { multiplier: 4, durationWeeks: 11.4, savedWeeks: 0.6, savedShare: 0.05 },
};

/**
 * The same plan once the engine also reports the MINIMUM capacity that meets
 * the deadline: 5.4 h/week finishes in 7.8 weeks, inside the 8-week target.
 * 4x (12.8 h/week) also meets it — by a whole extra week — which is exactly
 * why quoting 4x over-prescribed.
 */
const MINIMUM_MEETS_DEADLINE = {
  ...AMPLE_REVIEW_RELIEF,
  reviewCapacityToMeetDeadline: { hoursPerWeek: 5.4, durationWeeks: 7.8 },
};

function plan(overrides: Partial<PublicExecutionPlan> = {}): PublicExecutionPlan {
  return {
    deferredPacketIds: [],
    durationWeeks: { optimistic: 6, expected: 12, pessimistic: 18 },
    cost: { total: { optimistic: 6_800, expected: 13_753, pessimistic: 20_600 } },
    ...overrides,
  } as PublicExecutionPlan;
}

const context = (overrides: Partial<Parameters<typeof overTargetAction>[2]> = {}) => ({
  reviewCapacityPerWeek: 3.2,
  reviewerBound: false,
  deliveredPct: 100,
  ...overrides,
});

const say = (...args: Parameters<typeof overTargetAction>) => overTargetAction(...args).text;
const leverOf = (result: { levers: LeverRow[] }, key: string): LeverRow => {
  const found = result.levers.find((lever) => lever.key === key);
  if (!found) throw new Error(`no ${key} lever in ${result.levers.map((l) => l.key).join(", ")}`);
  return found;
};

describe("over-target next action", () => {
  it("offers a single sufficient lever on its own when one target is breached", () => {
    const text = say(plan(), [DEADLINE], context());
    expect(text).toContain(
      "To bring this plan within targets: extend the deadline by about 4 weeks (to 12 weeks).",
    );
    // Nothing else is joined into that claim.
    expect(text).not.toMatch(/within targets:[^.]*\bor\b/);
  });

  it("keeps offering a genuinely sufficient lever alone alongside another sufficient one", () => {
    // Only the deadline is breached and the measured capacity closes it
    // outright, so both actions really do bring the plan within targets —
    // "or" is honest here, and must survive the fix.
    const text = say(
      plan({ capacityWait: AMPLE_REVIEW_RELIEF }),
      [DEADLINE],
      context({ reviewerBound: true }),
    );
    expect(text).toContain("To bring this plan within targets: ");
    expect(text).toContain(
      "extend the deadline by about 4 weeks (to 12 weeks) or raise review capacity from 3.2 to 12.8 h/week",
    );
    expect(text).not.toContain("No single change");
  });

  it("does not offer an insufficient lever inside the 'or' — it states what it leaves", () => {
    const text = say(
      plan({ capacityWait: SLIGHT_REVIEW_RELIEF }),
      [DEADLINE],
      context({ reviewerBound: true }),
    );
    expect(text).toContain(
      "To bring this plan within targets: extend the deadline by about 4 weeks (to 12 weeks).",
    );
    expect(text).toMatch(
      /Raise review capacity from 3\.2 to 12\.8 h\/week[^.]* on its own is not enough — still about 3 weeks and 2 working days late\./,
    );
  });

  it("names the combination and the residual gaps when no single lever suffices", () => {
    // The reported case, verbatim inputs.
    const text = say(plan(), [DEADLINE, BUDGET], context());
    expect(text).toContain(
      "No single change brings this plan within targets — it takes both together: extend the deadline by about 4 weeks (to 12 weeks) and raise the budget by $5,753 (to $13,753).",
    );
    // The number the evaluator had to discover by re-running the plan.
    expect(text).toContain(
      "On its own, each leaves a gap: extend the deadline by about 4 weeks (to 12 weeks) — still $5,753 over budget; raise the budget by $5,753 (to $13,753) — still about 4 weeks late.",
    );
    // And the claim that broke: no "or" list under "brings this plan within
    // targets" when nothing single-handedly does.
    expect(text).not.toContain("To bring this plan within targets:");
  });

  it("prefers a combination a reader can act on over a decorative one", () => {
    // Review capacity closes the deadline gap here, so it — not a second
    // schedule lever — pairs with the budget. Whichever pair is named, it
    // must be exactly two items and it must cover both targets.
    const text = say(
      plan({ capacityWait: AMPLE_REVIEW_RELIEF }),
      [DEADLINE, BUDGET],
      context({ reviewerBound: true }),
    );
    expect(text).toContain("it takes both together:");
    expect(text).toContain("raise the budget by $5,753 (to $13,753)");
    expect(text).not.toContain("all 3 together");
  });

  it("offers scope as a route without promising it closes anything", () => {
    const text = say(plan(), [DEADLINE, BUDGET], context());
    expect(text).toContain("Reducing scope is the other route");
    expect(text).toContain("this plan cannot promise a figure for it");
    // Never inside the sufficiency claim.
    expect(text).not.toMatch(/within targets[^.]*reduce scope/);
  });

  it("says scope is spent on a plan whose scope was already cut", () => {
    const text = say(
      plan({ deferredPacketIds: ["W8"] }),
      [DEADLINE],
      context({ deliveredPct: 82 }),
    );
    expect(text).toContain(
      "already delivers ~82% of the backlog (1 item deferred), so that lever is spent",
    );
    expect(text).not.toContain("Reducing scope is the other route");
  });

  it("always leaves the accept-the-overage option on the table", () => {
    for (const overages of [[DEADLINE], [BUDGET], [DEADLINE, BUDGET]]) {
      expect(say(plan(), overages, context())).toContain(
        "Otherwise the honest option is to accept the overage and proceed with this plan as it stands.",
      );
    }
  });

  it("names a deadline that actually clears the requirement, not one rounded below it", () => {
    // Evaluator's reproduction: a 9.24-week requirement formatted to the
    // NEAREST working day reads "9 weeks and 1 working day" — 9.2 weeks —
    // so typing exactly what the page said left the plan 1% over, still
    // flagged, and re-issuing the same instruction as a no-op. The named
    // value must be at or above the requirement.
    const required = 9.24;
    const text = say(
      plan(),
      [{ ...DEADLINE, limitValue: 4, actualValue: required, overBy: required - 4 }, BUDGET],
      context(),
    );
    const named = text.match(/\(to ([^)]*working day[^)]*|[^)]*weeks?)\)/);
    expect(named, `no deadline target named in: ${text}`).not.toBeNull();
    // Parse the prose back into weeks and assert it clears the requirement.
    const weeksPart = Number(named![1].match(/(\d+) weeks?/)?.[1] ?? 0);
    const daysPart = Number(named![1].match(/(\d+) working days?/)?.[1] ?? 0);
    expect(weeksPart + daysPart / 5).toBeGreaterThanOrEqual(required);
  });

  it("names a budget that actually clears the requirement", () => {
    const text = say(
      plan(),
      [{ ...BUDGET, limitValue: 8_000, actualValue: 9_555.6, overBy: 1_555.6 }],
      context(),
    );
    const named = Number(text.match(/\(to \$([\d,]+)\)/)?.[1].replace(/,/g, "") ?? 0);
    expect(named).toBeGreaterThanOrEqual(9_555.6);
  });

  it("states plain working-day prose, never decimal weeks", () => {
    const result = overTargetAction(
      plan({ capacityWait: SLIGHT_REVIEW_RELIEF }),
      [{ ...DEADLINE, actualValue: 12.34, overBy: 4.34 }, BUDGET],
      context({ reviewerBound: true }),
    );
    const everything = [
      result.text,
      ...result.levers.flatMap((lever) => [
        lever.action,
        lever.current,
        lever.proposed,
        lever.completion,
        lever.deadline,
        lever.cost,
        lever.meets,
      ]),
    ].join(" ");
    // "12.8 h/week" is a capacity, not a duration — only week/w units are
    // barred from carrying decimals.
    expect(everything).not.toMatch(/\d+\.\d+\s*(weeks?|w)\b/);
  });
});

/**
 * DEFECT 2 — one lever, one scenario.
 *
 * The wording must name the capacity the arithmetic used, and the numbers
 * beside it must be that capacity's own outcome.
 */
describe("the review-capacity lever names the scenario it is scored at", () => {
  it("recommends a specific capacity instead of 'beyond the declared figure'", () => {
    const result = overTargetAction(
      plan({ capacityWait: AMPLE_REVIEW_RELIEF }),
      [DEADLINE],
      context({ reviewerBound: true }),
    );
    // The wording that broke: an open-ended increase.
    expect(result.text).not.toContain("add review capacity beyond");
    expect(result.text).not.toMatch(/beyond the [\d.]+ h\/week declared/);
    // 4x the declared 3.2 — the capacity the engine actually re-ran at.
    expect(result.text).toContain("raise review capacity from 3.2 to 12.8 h/week");
  });

  it("shows all six fields for the review-capacity lever", () => {
    const lever = leverOf(
      overTargetAction(
        plan({ capacityWait: AMPLE_REVIEW_RELIEF }),
        [DEADLINE, BUDGET],
        context({ reviewerBound: true }),
      ),
      "review-capacity",
    );
    expect(lever.current).toBe("3.2 h/week declared");
    expect(lever.proposed).toBe("12.8 h/week — the capacity this plan was re-run at");
    // The engine's own measured duration at that capacity, not a subtraction
    // from an unstated increase.
    expect(lever.completion).toBe("about 8 weeks, down from about 12 weeks");
    expect(lever.deadline).toBe("meets the 8-week deadline exactly");
    expect(lever.cost).toContain("no increase");
    expect(lever.cost).toContain("this stays $5,753 over the $8,000 budget");
    expect(lever.meets).toBe("Deadline only — still $5,753 over budget");
  });

  it("shows all six fields for the deadline and budget levers too", () => {
    const result = overTargetAction(plan(), [DEADLINE, BUDGET], context());
    const deadline = leverOf(result, "deadline");
    expect(deadline.current).toBe("8 weeks deadline");
    expect(deadline.proposed).toBe("12 weeks deadline");
    expect(deadline.completion).toBe("unchanged — about 12 weeks");
    expect(deadline.deadline).toBe("meets the 12-week deadline exactly");
    expect(deadline.cost).toBe(
      "unchanged — $13,753 expected, still $5,753 over the $8,000 budget",
    );
    expect(deadline.meets).toBe("Deadline only — still $5,753 over budget");

    const budget = leverOf(result, "budget");
    expect(budget.current).toBe("$8,000 budget");
    expect(budget.proposed).toBe("$13,753 budget");
    expect(budget.completion).toBe("unchanged — about 12 weeks");
    expect(budget.deadline).toBe("still about 4 weeks late");
    expect(budget.cost).toContain("the plan still spends $13,753 expected");
    expect(budget.meets).toBe("Budget only — still about 4 weeks late");
  });

  it("says plainly when no measured capacity meets the deadline, and pairs it with a lever that does", () => {
    const result = overTargetAction(
      plan({ capacityWait: SLIGHT_REVIEW_RELIEF }),
      [DEADLINE],
      context({ reviewerBound: true }),
    );
    expect(result.text).toContain(
      "No review-capacity increase this plan measures meets the 8-week deadline on its own: at 12.8 h/week it still finishes in about 11 weeks and 2 working days.",
    );
    expect(result.text).toContain("Combined with a deadline of 11 weeks and 2 working days");
    const lever = leverOf(result, "review-capacity");
    expect(lever.meets).toBe("No — still about 3 weeks and 2 working days late");
    expect(lever.closes).toEqual([]);
  });

  it("does not dress a no-op pair as a plan when the measured relief is under a working day", () => {
    // Naming "raise capacity AND extend the deadline" when the capacity buys
    // no whole working day is the same overstatement in a different shape:
    // the deadline lever alone does all the work.
    const result = overTargetAction(
      plan({
        capacityWait: {
          ...AMPLE_REVIEW_RELIEF,
          moreReviewCapacity: { multiplier: 4, durationWeeks: 11.9, savedWeeks: 0.1, savedShare: 0.16 },
        },
      }),
      [DEADLINE],
      context({ reviewerBound: true }),
    );
    expect(result.text).toContain(
      "It does not shorten this plan by a whole working day either, so extending the deadline to 12 weeks is the change that does the work, with or without it.",
    );
    expect(result.text).not.toContain("Combined with a deadline of");
  });

  it("points at the recompute for any capacity other than the one it measured", () => {
    const result = overTargetAction(
      plan({ capacityWait: AMPLE_REVIEW_RELIEF }),
      [DEADLINE],
      context({ reviewerBound: true }),
    );
    expect(result.text).toContain(
      "Any other review capacity: enter it in Edit inputs and recompute",
    );
  });

  it("never attaches arithmetic when the payload has no measured counterfactual", () => {
    // Pre-1.9.0 payloads, analyses with no declared capacity, and rows whose
    // displayed capacity is the workspace ceiling rather than the figure the
    // engine scheduled against: there is nothing honest to recommend, so
    // nothing is invented and no gap is claimed closed.
    for (const [capacityWait, declared, isThisAnalysis] of [
      [{ ...AMPLE_REVIEW_RELIEF, moreReviewCapacity: undefined }, 3.2, true],
      [AMPLE_REVIEW_RELIEF, null, true],
      [AMPLE_REVIEW_RELIEF, 3.2, false],
    ] as const) {
      const result = overTargetAction(
        plan({ capacityWait }),
        [DEADLINE],
        context({
          reviewerBound: true,
          reviewCapacityPerWeek: declared,
          reviewCapacityIsThisAnalysis: isThisAnalysis,
        }),
      );
      const lever = leverOf(result, "review-capacity");
      expect(lever.closes).toEqual([]);
      expect(lever.proposed).toBe("not measured on this plan");
      expect(result.text).not.toMatch(/raise review capacity from/);
      expect(result.text).not.toMatch(/beyond the [\d.]+ h\/week declared/);
    }
  });

  it("scales the recommendation with the declared capacity it is measured against", () => {
    // The rendered sweep: 3.2 -> 12.8, 32 -> 128, 200 -> 800. The
    // recommendation is always the capacity the engine re-ran, never a
    // constant and never an open-ended "more".
    for (const [declared, proposed] of [
      [3.2, "12.8"],
      [32, "128"],
      [200, "800"],
    ] as const) {
      const result = overTargetAction(
        plan({ capacityWait: AMPLE_REVIEW_RELIEF }),
        [DEADLINE],
        context({ reviewerBound: true, reviewCapacityPerWeek: declared }),
      );
      expect(leverOf(result, "review-capacity").proposed).toBe(
        `${proposed} h/week — the capacity this plan was re-run at`,
      );
    }
  });

  // -------------------------------------------------------------------
  // DEFECT 3 — the named scenario has to be the MINIMUM one, not merely a
  // measured one. 4x was truthful and over-prescribed: on the reproduced
  // plan it asked for 12.8 h/week for a deadline 5.4 h/week meets, which is
  // four extra hours of review rotation a week the deadline never required.
  // -------------------------------------------------------------------

  it("prefers the least capacity that meets the deadline over the 4x point", () => {
    const result = overTargetAction(
      plan({ capacityWait: MINIMUM_MEETS_DEADLINE }),
      [DEADLINE],
      context({ reviewerBound: true }),
    );
    expect(result.text).toContain(
      "raise review capacity from 3.2 to 5.4 h/week — the least that meets the deadline",
    );
    // ...and the capacity it supersedes appears nowhere: naming both would
    // put two scenarios back into one sentence.
    expect(result.text).not.toContain("12.8");
  });

  it("scores every one of the six fields against that minimum, not against 4x", () => {
    const lever = leverOf(
      overTargetAction(
        plan({ capacityWait: MINIMUM_MEETS_DEADLINE }),
        [DEADLINE, BUDGET],
        context({ reviewerBound: true }),
      ),
      "review-capacity",
    );
    expect(lever.current).toBe("3.2 h/week declared");
    expect(lever.proposed).toBe(
      "5.4 h/week — the least review capacity this plan meets the deadline at, measured on the schedule",
    );
    // 7.8 weeks — the minimum run's OWN duration, not 4x's 8 weeks.
    expect(lever.completion).toBe(
      "about 7 weeks and 4 working days, down from about 12 weeks",
    );
    expect(lever.deadline).toBe("meets the 8-week deadline with 1 working day to spare");
    expect(lever.cost).toContain("no increase");
    expect(lever.meets).toBe("Deadline only — still $5,753 over budget");
    expect(lever.closes).toEqual(["deadline"]);
  });

  it("names only capacities the engine actually scheduled, at any declared figure", () => {
    // The minimum is an ABSOLUTE engine measurement, not a multiple of the
    // declared figure: at 32 h/week declared the lever must quote the
    // engine's 40, never 32 x 4.
    const result = overTargetAction(
      plan({
        capacityWait: {
          ...AMPLE_REVIEW_RELIEF,
          reviewCapacityToMeetDeadline: { hoursPerWeek: 40, durationWeeks: 7.8 },
        },
      }),
      [DEADLINE],
      context({ reviewerBound: true, reviewCapacityPerWeek: 32 }),
    );
    expect(leverOf(result, "review-capacity").proposed).toBe(
      "40 h/week — the least review capacity this plan meets the deadline at, measured on the schedule",
    );
    expect(result.text).not.toContain("128");
  });

  it("falls back to the measured 4x point when the engine found no minimum", () => {
    // `null` — the engine looked and no capacity the product accepts meets
    // the deadline. `undefined` — a payload stored before it looked. Neither
    // may invent a figure, and both keep the scenario that WAS measured.
    for (const reviewCapacityToMeetDeadline of [null, undefined] as const) {
      const result = overTargetAction(
        plan({ capacityWait: { ...AMPLE_REVIEW_RELIEF, reviewCapacityToMeetDeadline } }),
        [DEADLINE],
        context({ reviewerBound: true }),
      );
      const lever = leverOf(result, "review-capacity");
      expect(lever.proposed).toBe("12.8 h/week — the capacity this plan was re-run at");
      expect(lever.action).not.toContain("the least that meets the deadline");
      expect(lever.completion).toBe("about 8 weeks, down from about 12 weeks");
    }
  });

  it("never turns a plan already inside its deadline into a raise", () => {
    // The engine's floor is the declared figure, so a plan that already meets
    // its deadline reports 3.2 back. "Raise review capacity from 3.2 to 3.2"
    // is not a lever, so the measured 4x scenario stands instead.
    const lever = leverOf(
      overTargetAction(
        plan({
          capacityWait: {
            ...AMPLE_REVIEW_RELIEF,
            reviewCapacityToMeetDeadline: { hoursPerWeek: 3.2, durationWeeks: 12 },
          },
        }),
        [BUDGET],
        context({ reviewerBound: true, deadlineWeeks: 20 }),
      ),
      "review-capacity",
    );
    expect(lever.proposed).toBe("12.8 h/week — the capacity this plan was re-run at");
    expect(lever.action).not.toMatch(/from 3\.2 to 3\.2/);
  });

  it("offers no review lever at all once capacity stops being what binds", () => {
    // Beyond the useful limit the engine's counterfactual stops firing
    // (`reviewerBound: false`), and the hero must not keep offering a lever
    // that no longer moves the date.
    const result = overTargetAction(
      plan({
        capacityWait: {
          ...AMPLE_REVIEW_RELIEF,
          reviewerBound: false,
          moreReviewCapacity: { multiplier: 4, durationWeeks: 11.9, savedWeeks: 0.1, savedShare: 0.01 },
        },
      }),
      [DEADLINE],
      context({ reviewerBound: false, reviewCapacityPerWeek: 200 }),
    );
    expect(result.levers.map((lever) => lever.key)).not.toContain("review-capacity");
    expect(result.text).not.toMatch(/review capacity/i);
  });
});

/**
 * The cross-surface guarantee. The hero's lever and the capacity board both
 * answer "what would more review capacity buy?" from the same payload, in
 * different words — and the board was still quoting a saving with no
 * capacity attached to it ("Enough review capacity would take 1 week off
 * this plan"). Both now resolve the scenario HERE, so they cannot name
 * different capacities for the same plan.
 */
describe("reviewCapacityScenario — one scenario for every surface", () => {
  it("resolves the engine's minimum, with the saving derived from the same two durations", () => {
    const scenario = reviewCapacityScenario(
      plan({ capacityWait: MINIMUM_MEETS_DEADLINE }),
      3.2,
    );
    expect(scenario).toMatchObject({
      hoursPerWeek: 5.4,
      durationWeeks: 7.8,
      // 12 - 7.8: the difference between the two durations printed beside
      // it, never a separately carried figure that could drift from them.
      savedWeeks: 4.2,
      isMinimumForDeadline: true,
    });
    expect(scenario!.savedShare).toBeCloseTo(0.35, 6);
  });

  it("falls back to the 4x point and labels it as a measurement, not a requirement", () => {
    const scenario = reviewCapacityScenario(plan({ capacityWait: AMPLE_REVIEW_RELIEF }), 3.2);
    expect(scenario).toEqual({
      hoursPerWeek: 12.8,
      durationWeeks: 8,
      savedWeeks: 4,
      savedShare: 1 / 3,
      isMinimumForDeadline: false,
    });
  });

  it("names nothing at all when the payload names nothing", () => {
    // No declared capacity to state an answer in; no measured counterfactual;
    // a counterfactual that buys nothing. None of these may produce a figure.
    expect(reviewCapacityScenario(plan({ capacityWait: AMPLE_REVIEW_RELIEF }), null)).toBeNull();
    expect(reviewCapacityScenario(plan({ capacityWait: AMPLE_REVIEW_RELIEF }), 0)).toBeNull();
    expect(
      reviewCapacityScenario(
        plan({ capacityWait: { ...AMPLE_REVIEW_RELIEF, moreReviewCapacity: undefined } }),
        3.2,
      ),
    ).toBeNull();
    expect(
      reviewCapacityScenario(
        plan({
          capacityWait: {
            ...AMPLE_REVIEW_RELIEF,
            moreReviewCapacity: { multiplier: 4, durationWeeks: 12, savedWeeks: 0, savedShare: 0 },
          },
        }),
        3.2,
      ),
    ).toBeNull();
    expect(reviewCapacityScenario(plan(), 3.2)).toBeNull();
  });

  it("gives the hero and the board the identical capacity for the same plan", () => {
    // The board reads this directly; the hero reads it through the lever.
    // Whatever the payload, the two figures are the same object's field.
    for (const capacityWait of [MINIMUM_MEETS_DEADLINE, AMPLE_REVIEW_RELIEF]) {
      const subject = plan({ capacityWait });
      const boardCapacity = reviewCapacityScenario(subject, 3.2)!.hoursPerWeek;
      const heroProposed = leverOf(
        overTargetAction(subject, [DEADLINE], context({ reviewerBound: true })),
        "review-capacity",
      ).proposed;
      expect(heroProposed.startsWith(`${boardCapacity} h/week`)).toBe(true);
    }
  });
});
