/**
 * The review-capacity LEVER contract: the scenario the product recommends
 * has to be a scenario the engine actually measured.
 *
 * THE DEFECT (evaluator, rescue pass; reproduced on the rendered app at
 * :3111). The hero's next action offered "add review capacity beyond the 3.2
 * h/week declared" and scored that offer against `capacityWait
 * .moreReviewCapacity` — the engine's FIXED 4x re-run. One sentence, two
 * scenarios. Applied literally on a plan 10.5 weeks past a 10-week deadline:
 *
 *   declared   3.2 h/wk -> 20.50 weeks  the plan as it stands
 *   declared   3.3 h/wk -> 20.01 weeks  "beyond the 3.2 declared" — still ~10 weeks late
 *   declared  12.8 h/wk ->  9.00 weeks  4x — inside the deadline
 *   declared    32 h/wk ->  7.50 weeks  no longer reviewer-bound
 *   declared   200 h/wk ->  6.66 weeks  past the useful limit; another constraint binds
 *
 * The arithmetic was right and the sentence was wrong. This file pins the
 * fact the corrected wording rests on: `moreReviewCapacity.durationWeeks` is
 * the duration of THIS plan when `multiplier x` the declared capacity is
 * actually declared — so naming that capacity and that duration together is
 * one scenario, not two.
 */
import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import type { PolicyContext } from "./policy";
import { generateScenarios, withDeclaredReviewCapacity, type ScenarioInputs } from "./scenario";
import { REVIEW_RELIEF_MULTIPLIER } from "./timeline";
import type { WorkPacket } from "./types";

const mids = (headcount: number): ResourceProfile => ({
  label: "Mid-level engineers", type: "engineer", level: "mid", headcount,
  availabilityPct: 0.9, allocationPct: 0.9, maxConcurrency: 4,
  hourlyCostUsd: { optimistic: 80, expected: 95, pessimistic: 115 },
  skills: ["typescript"],
});

/** The whole review rotation: 4 h/wk x 1 head x 0.8 availability = 3.2. */
const staff: ResourceProfile = {
  label: "Staff engineer (review rotation)", type: "engineer", level: "staff", headcount: 1,
  availabilityPct: 0.8, allocationPct: 0.1, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 130, expected: 150, pessimistic: 175 },
  skills: ["typescript"], mentorHoursPerWeek: 4, reviewHoursPerWeek: 4,
};

const aiAgents: ResourceProfile = {
  label: "Coding agents", type: "ai_agent", level: "na", headcount: 4,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 4, skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: ["coding"], reliability: 0.9 },
};

function packet(
  id: string,
  { deps = [] as string[], hours = 80, aiSuitability = 0.8 } = {},
): WorkPacket {
  return {
    id, taskRefs: [id], category: "backend",
    effortHours: { optimistic: hours / 2, expected: hours, pessimistic: hours * 1.75 },
    aiSuitability, requiredSkills: [], securitySensitivity: "none", dependencies: deps,
  };
}

/** The fixture org's declared review capacity. */
const DECLARED_BASE = 3.2;

/** Roomy targets: this file is about the SCHEDULE, not about plan rejection. */
const policy: PolicyContext = {
  riskTolerance: "medium",
  allowAiOnSecuritySensitive: false,
  budgetUsd: 5_000_000,
  deadlineWeeks: 400,
  mentorHoursPerWeekAvailable: 3.2,
  reviewerHoursPerWeekAvailable: DECLARED_BASE,
  reviewCapacityDeclared: true,
  maxSupportedInterns: 0,
  prohibitedDataDetected: false,
};

/** AI-led shape: agents build, one staff engineer reviews everything. */
const AI_SHAPE: ScenarioInputs = {
  packets: Array.from({ length: 6 }, (_, i) => packet(`W${i + 1}`)),
  profiles: [mids(2), staff, aiAgents],
  aiPricing: { inputPer1M: 2, outputPer1M: 10 },
  policy,
};

/**
 * ...and the all-human shape the evaluator also reproduced on: ample build
 * capacity on a dependency chain, so nothing ever QUEUES at review and
 * review time lands directly on the critical path instead.
 */
const HUMAN_SHAPE: ScenarioInputs = {
  packets: Array.from({ length: 6 }, (_, i) =>
    packet(`W${i + 1}`, { deps: i > 0 ? [`W${i}`] : [], hours: 40, aiSuitability: 0.1 }),
  ),
  profiles: [mids(6), staff],
  aiPricing: null,
  policy,
};

/** The named plan at a given declared review capacity. */
function planAt(base: ScenarioInputs, declared: number, planId: string) {
  const set = generateScenarios(withDeclaredReviewCapacity(base, declared));
  const entry = [...set.candidates, ...set.rejected].find((each) => each.plan.id === planId);
  expect(entry, `plan ${planId} missing at ${declared} declared review h/week`).toBeDefined();
  return entry!;
}

/** The same shape with a real deadline target in force. */
function withDeadline(base: ScenarioInputs, deadlineWeeks: number): ScenarioInputs {
  return { ...base, policy: { ...base.policy, deadlineWeeks } };
}

/** True when the engine reported a deadline overage on this plan. */
function missesDeadline(entry: ReturnType<typeof planAt>): boolean {
  return (entry.policy.targetOverages ?? []).some((overage) => overage.target === "deadline");
}

describe.each([
  ["AI-led staffing", AI_SHAPE, "ai_heavy@1"],
  ["all-human staffing on a dependency chain", HUMAN_SHAPE, "engineer_only@1"],
])("the counterfactual the lever quotes — %s", (_label, shape, planId) => {
  it("re-runs at multiplier x the DECLARED capacity, and reports that run's own duration", () => {
    // The claim the corrected wording makes: "raise review capacity from 3.2
    // to 12.8 h/week and this plan finishes in about N". N has to be the
    // duration the engine produces when 12.8 is genuinely declared — not a
    // saving subtracted from an unnamed increase.
    const atBase = planAt(shape, DECLARED_BASE, planId);
    const measured = atBase.timeline.capacityWait.moreReviewCapacity;
    expect(measured.multiplier).toBe(REVIEW_RELIEF_MULTIPLIER);
    // The lever is only offered where this signal is on.
    expect(atBase.timeline.capacityWait.reviewerBound).toBe(true);

    const proposed = DECLARED_BASE * REVIEW_RELIEF_MULTIPLIER;
    const atProposed = planAt(shape, proposed, planId);
    expect(atProposed.timeline.durationWeeks.expected).toBeCloseTo(measured.durationWeeks, 1);
    // ...and the saving the row subtracts is the same arithmetic, not a
    // second estimate.
    expect(measured.durationWeeks + measured.savedWeeks).toBeCloseTo(
      atBase.timeline.durationWeeks.expected,
      1,
    );
  });

  it("is NOT what a bare increase beyond the declared figure buys", () => {
    // The defect, as arithmetic: 3.3 h/week is "beyond the 3.2 declared",
    // and it lands nowhere near the counterfactual the old sentence quoted.
    const atBase = planAt(shape, DECLARED_BASE, planId);
    const measured = atBase.timeline.capacityWait.moreReviewCapacity;
    const barelyMore = planAt(shape, DECLARED_BASE + 0.1, planId);
    const savedByBarelyMore =
      atBase.timeline.durationWeeks.expected - barelyMore.timeline.durationWeeks.expected;
    expect(savedByBarelyMore).toBeLessThan(measured.savedWeeks / 2);
  });
});

describe("review capacity across the range a customer might declare", () => {
  const PLAN_ID = "ai_heavy@1";
  /** 3.2 declared, 4x that, an order up, two orders up, and past the limit. */
  const CAPACITIES = [DECLARED_BASE, 12.8, 32, 200, 900];

  const durationAt = new Map(
    CAPACITIES.map((declared) => [
      declared,
      planAt(AI_SHAPE, declared, PLAN_ID).timeline.durationWeeks.expected,
    ]),
  );

  it("never gets longer as capacity rises, and stops helping past the useful limit", () => {
    let previous = Number.POSITIVE_INFINITY;
    for (const declared of CAPACITIES) {
      expect(durationAt.get(declared)!, `${declared} h/week`).toBeLessThanOrEqual(previous + 0.011);
      previous = durationAt.get(declared)!;
    }
    // 3.2 -> 32 buys real time...
    expect(durationAt.get(DECLARED_BASE)! - durationAt.get(32)!).toBeGreaterThan(0.5);
    // ...and past that another constraint binds: 200 -> 900 h/week — the most the
    // product accepts — buys effectively nothing. "More reviewers" is not an
    // unbounded lever, and a surface must not imply that it is.
    expect(durationAt.get(200)! - durationAt.get(900)!).toBeLessThan(0.05);
  });

  it("stops reporting itself as reviewer-bound once capacity is no longer what binds", () => {
    expect(planAt(AI_SHAPE, DECLARED_BASE, PLAN_ID).timeline.capacityWait.reviewerBound).toBe(true);
    for (const declared of [32, 200, 900]) {
      expect(
        planAt(AI_SHAPE, declared, PLAN_ID).timeline.capacityWait.reviewerBound,
        `${declared} h/week`,
      ).toBe(false);
    }
  });

  it("has a minimum capacity that meets a given deadline, and it is genuinely minimal", () => {
    // The question behind the lever: "how much review capacity do I need?"
    // A deadline between the 3.2 and the 200 duration must be met by some
    // capacity in the range and missed by every smaller one on the grid.
    const target = (durationAt.get(DECLARED_BASE)! + durationAt.get(200)!) / 2;
    const ordered = [...CAPACITIES].sort((a, b) => a - b);
    const minimum = ordered.find((declared) => durationAt.get(declared)! <= target);
    expect(minimum, `no capacity in ${ordered.join(", ")} reaches ${target}`).toBeDefined();
    for (const declared of ordered) {
      if (declared >= minimum!) break;
      expect(durationAt.get(declared)!, `${declared} h/week`).toBeGreaterThan(target);
    }
  });

  it("changes no cost line the work buys, and never raises the total", () => {
    // What the lever's "Cost" field promises: the same items, hours, review
    // work and AI spend at any review capacity — so a shorter schedule
    // cannot make the plan more expensive. Only the time-scaled coordination
    // overhead moves, and it moves DOWN, which is why the field says "no
    // increase" rather than "identical".
    const atBase = planAt(AI_SHAPE, DECLARED_BASE, PLAN_ID);
    let previousTotal = atBase.cost.total.expected;
    for (const declared of CAPACITIES) {
      const entry = planAt(AI_SHAPE, declared, PLAN_ID);
      for (const line of ["labor", "reviewer", "rework", "ai"] as const) {
        expect(entry.cost[line].expected, `${line} at ${declared} h/week`).toBeCloseTo(
          atBase.cost[line].expected,
          6,
        );
      }
      expect(entry.cost.total.expected, `total at ${declared} h/week`).toBeLessThanOrEqual(
        previousTotal + 1e-6,
      );
      previousTotal = entry.cost.total.expected;
    }
    expect(planAt(AI_SHAPE, 200, PLAN_ID).cost.coordination.expected).toBeLessThan(
      atBase.cost.coordination.expected,
    );
  });
});

/**
 * THE THIRD DEFECT, and the field that fixes it.
 *
 * Naming the 4x point was truthful and OVER-PRESCRIBED: on this plan against
 * a 10-week deadline it asks for 12.8 h/week when 5.4 meets the deadline —
 * four extra hours of review rotation a week, indefinitely, that the deadline
 * never required. `capacityWait.reviewCapacityToMeetDeadline` is the engine's
 * own answer to "how much do I actually need?", bisected on the same
 * expected-pass re-run, on the 0.1 h/week grid the product's input accepts.
 *
 * What this file pins is the only thing that makes the recommendation
 * trustworthy: the named capacity, DECLARED FOR REAL and recomputed end to
 * end, meets the deadline — and one 0.1 h/week increment below it does not.
 */
describe("the minimum review capacity that meets the deadline", () => {
  const PLAN_ID = "ai_heavy@1";
  /** The plan runs ~16 weeks at the declared 3.2 h/week, so 10 is a miss. */
  const DEADLINE_WEEKS = 10;

  const atBase = planAt(withDeadline(AI_SHAPE, DEADLINE_WEEKS), DECLARED_BASE, PLAN_ID);
  const minimum = atBase.timeline.capacityWait.reviewCapacityToMeetDeadline;

  it("names a capacity the customer can actually type, below the 4x the old lever quoted", () => {
    expect(missesDeadline(atBase), "the base plan must miss the deadline").toBe(true);
    expect(minimum, `no minimum found for a ${DEADLINE_WEEKS}-week deadline`).not.toBeNull();
    // On the 0.1 h/week grid the Edit-inputs field steps in — never 5.437.
    expect(Math.round(minimum!.hoursPerWeek * 10) / 10).toBe(minimum!.hoursPerWeek);
    // Above what is declared (it has to be an increase to be a lever)...
    expect(minimum!.hoursPerWeek).toBeGreaterThan(DECLARED_BASE);
    // ...and BELOW the fixed 4x point, which is the whole point: the old
    // wording asked for more capacity than the deadline needed.
    expect(minimum!.hoursPerWeek).toBeLessThan(
      DECLARED_BASE * atBase.timeline.capacityWait.moreReviewCapacity.multiplier,
    );
    // Never above the largest capacity the product itself accepts.
    expect(minimum!.hoursPerWeek).toBeLessThanOrEqual(1000);
  });

  it("MEETS the deadline when actually declared — and one increment below does NOT", () => {
    // The claim, tested the way a customer would test it: type the number in
    // and recompute. Not the counterfactual — the whole engine, end to end.
    const atMinimum = planAt(withDeadline(AI_SHAPE, DEADLINE_WEEKS), minimum!.hoursPerWeek, PLAN_ID);
    expect(atMinimum.timeline.durationWeeks.expected).toBeCloseTo(minimum!.durationWeeks, 1);
    expect(atMinimum.timeline.durationWeeks.expected).toBeLessThanOrEqual(DEADLINE_WEEKS);
    expect(missesDeadline(atMinimum), `${minimum!.hoursPerWeek} h/week must meet it`).toBe(false);

    // ...and minimality, which is the half a "the least that meets it" claim
    // actually rests on: 0.1 h/week less is still late.
    const oneIncrementBelow = Math.round((minimum!.hoursPerWeek - 0.1) * 10) / 10;
    const atBelow = planAt(withDeadline(AI_SHAPE, DEADLINE_WEEKS), oneIncrementBelow, PLAN_ID);
    expect(atBelow.timeline.durationWeeks.expected).toBeGreaterThan(DEADLINE_WEEKS);
    expect(missesDeadline(atBelow), `${oneIncrementBelow} h/week must still miss it`).toBe(true);
  });

  it("holds across the range a customer might declare, including past the useful limit", () => {
    // The five capacities the lever has to be honest at: the declared figure,
    // the minimum, an order up, two orders up, and past the point where more
    // reviewers stop buying time because another constraint binds.
    const sweep = [DECLARED_BASE, minimum!.hoursPerWeek, 32, 200, 900];
    const results = sweep.map((declared) => ({
      declared,
      entry: planAt(withDeadline(AI_SHAPE, DEADLINE_WEEKS), declared, PLAN_ID),
    }));

    // Only the declared figure misses; everything from the minimum up meets.
    expect(missesDeadline(results[0].entry)).toBe(true);
    for (const { declared, entry } of results.slice(1)) {
      expect(missesDeadline(entry), `${declared} h/week`).toBe(false);
    }

    // Every capacity at or above the minimum reports a minimum of its own
    // that is AT MOST what it already declares — nothing above the declared
    // figure is ever demanded of a plan that already meets its deadline, so
    // no surface can render "raise review capacity from 200 to 200".
    for (const { declared, entry } of results.slice(1)) {
      const own = entry.timeline.capacityWait.reviewCapacityToMeetDeadline;
      expect(own, `${declared} h/week`).not.toBeNull();
      expect(own!.hoursPerWeek, `${declared} h/week`).toBeLessThanOrEqual(declared + 1e-9);
    }

    // Past the useful limit more capacity buys nothing: 200 -> 900 h/week is
    // effectively the same schedule, so a lever that kept promising time
    // there would be promising time nobody can buy.
    const durations = new Map(
      results.map(({ declared, entry }) => [declared, entry.timeline.durationWeeks.expected]),
    );
    expect(durations.get(200)! - durations.get(900)!).toBeLessThan(0.05);
  });

  it("returns null rather than extrapolating when no capacity reaches the deadline", () => {
    // 5 weeks is below what this plan reaches at ANY review capacity the
    // product accepts (the AI lane binds long before that). The honest answer
    // is "there isn't one" — never a bigger number nobody could enter.
    const impossible = planAt(withDeadline(AI_SHAPE, 5), DECLARED_BASE, PLAN_ID);
    expect(impossible.timeline.capacityWait.reviewCapacityToMeetDeadline).toBeNull();
    // ...and the ceiling really is out of reach, not merely unsearched.
    expect(planAt(withDeadline(AI_SHAPE, 5), 1000, PLAN_ID).timeline.durationWeeks.expected)
      .toBeGreaterThan(5);
  });

  it("asks for no increase at all on a plan that already meets its deadline", () => {
    // The floor of the search is what the org already declares: lowering
    // review capacity is not a lever this product offers, so a plan inside
    // its deadline reports the declared figure itself rather than the
    // smallest capacity that would have done.
    const roomy = planAt(withDeadline(AI_SHAPE, 400), DECLARED_BASE, PLAN_ID);
    expect(missesDeadline(roomy)).toBe(false);
    const min = roomy.timeline.capacityWait.reviewCapacityToMeetDeadline;
    expect(min).not.toBeNull();
    expect(min!.hoursPerWeek).toBeCloseTo(DECLARED_BASE, 6);
    expect(min!.durationWeeks).toBeCloseTo(roomy.timeline.durationWeeks.expected, 2);
  });

  it("names no capacity when there is no deadline or no declared capacity to scale", () => {
    // Nothing to answer against: the engine states no minimum rather than
    // inventing a target or a unit.
    const noDeadline = { ...AI_SHAPE, policy: { ...AI_SHAPE.policy, deadlineWeeks: null } };
    expect(
      planAt(noDeadline, DECLARED_BASE, PLAN_ID).timeline.capacityWait
        .reviewCapacityToMeetDeadline,
    ).toBeNull();

    const undeclared: ScenarioInputs = {
      ...withDeadline(AI_SHAPE, DEADLINE_WEEKS),
      policy: {
        ...withDeadline(AI_SHAPE, DEADLINE_WEEKS).policy,
        reviewCapacityDeclared: false,
      },
    };
    const set = generateScenarios(undeclared);
    const entry = [...set.candidates, ...set.rejected].find((each) => each.plan.id === PLAN_ID);
    expect(entry!.timeline.capacityWait.reviewCapacityToMeetDeadline).toBeNull();
  });
});
