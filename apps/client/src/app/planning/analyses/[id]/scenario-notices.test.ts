import { describe, expect, it } from "vitest";

import { assumptionGlossaryTerms, capacityWaitNotice } from "./scenario-notices";

const basePlan = {
  warnings: [] as string[],
  schedule: [] as Array<{ waitedForResources: boolean }>,
};

describe("capacityWaitNotice (ux-c2-05 compact markers)", () => {
  it("marks reviewer-bound plans from the engine's typed signal", () => {
    const plan = {
      ...basePlan,
      capacityWait: {
        totalWaitWeeks: 3,
        reviewWaitWeeks: 2.5,
        waitingPacketCount: 3,
        reviewWaitingPacketCount: 2,
        reviewerBound: true,
      },
    };
    expect(capacityWaitNotice(plan as never)).toBe("Includes capacity wait time.");
  });

  it("marks resource-contention schedules distinctly", () => {
    const plan = {
      ...basePlan,
      capacityWait: {
        totalWaitWeeks: 1.2,
        reviewWaitWeeks: 0,
        waitingPacketCount: 2,
        reviewWaitingPacketCount: 0,
        reviewerBound: false,
      },
    };
    expect(capacityWaitNotice(plan as never)).toBe(
      "Includes capacity wait time from competing resource demand.",
    );
  });

  it("stays silent when the typed facts report no wait, whatever the warnings say", () => {
    // The prose path put "Includes capacity wait time" on every card of a
    // plan whose warnings merely MENTIONED review capacity, including plans
    // with no wait in the schedule at all.
    const plan = {
      ...basePlan,
      warnings: [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does.",
      ],
      capacityWait: {
        totalWaitWeeks: 0,
        reviewWaitWeeks: 0,
        waitingPacketCount: 0,
        reviewWaitingPacketCount: 0,
        reviewerBound: false,
      },
    };
    expect(capacityWaitNotice(plan as never)).toBeUndefined();
  });

  it("stays silent on a review-limited plan whose schedule contains no wait", () => {
    // Since `reviewerBound` became a counterfactual, a plan can be entirely
    // limited by review capacity and still queue nowhere: on a dependency
    // chain review sits ON the critical path. "Includes capacity wait time"
    // would then be describing time the schedule does not contain, so the
    // marker follows the WAITS and the bottleneck sentence follows the
    // counterfactual.
    const plan = {
      ...basePlan,
      capacityWait: {
        totalWaitWeeks: 0,
        reviewWaitWeeks: 0,
        waitingPacketCount: 0,
        reviewWaitingPacketCount: 0,
        moreReviewCapacity: { multiplier: 4, durationWeeks: 7.3, savedWeeks: 16.6, savedShare: 0.69 },
        reviewConstrainedPacketIds: ["W1", "W2"],
        reviewerBound: true,
      },
    };
    expect(capacityWaitNotice(plan as never)).toBeUndefined();
  });

  it("falls back to warnings and schedule flags on payloads without the typed facts", () => {
    expect(
      capacityWaitNotice({
        ...basePlan,
        warnings: ["Timeline is reviewer-bound, not effort-bound: review capacity delays packets."],
      } as never),
    ).toBe("Includes capacity wait time.");
    expect(
      capacityWaitNotice({ ...basePlan, schedule: [{ waitedForResources: true }] } as never),
    ).toBe("Includes capacity wait time from competing resource demand.");
  });

  it("returns nothing for clear plans", () => {
    expect(capacityWaitNotice(basePlan as never)).toBeUndefined();
  });
});

describe("assumptionGlossaryTerms (ux-c2-04 / MB-13)", () => {
  const AI_COST_LINE =
    "AI cost for 3 work items: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9.";
  const COORDINATION_LINE =
    "Coordination overhead: k=0.05 across 4 people at avg $111/h.";
  const REWORK_LINE = "Rework probability 0.15 assumed for unfamiliar work.";

  it("defines only coordination terms when no AI-cost assumption is shown", () => {
    // The demo 16-week analysis's exact shape: recommended plan uses no
    // AI, so the ledger has rework + coordination rows only.
    const terms = assumptionGlossaryTerms([REWORK_LINE, COORDINATION_LINE]);
    expect(terms).toEqual([
      "k — the coordination-cost constant applied per pair of collaborators",
    ]);
  });

  it("defines the AI-cost terms when the AI-cost line is present", () => {
    const terms = assumptionGlossaryTerms([AI_COST_LINE, COORDINATION_LINE]);
    expect(terms).toEqual([
      "retry factor — extra generation attempts priced in (1 ÷ model reliability)",
      "model reliability — the assumed share of agent output usable without a retry",
      "k — the coordination-cost constant applied per pair of collaborators",
      "30k / 15k — thousands of tokens",
    ]);
  });

  it("returns nothing when no defined term appears", () => {
    expect(assumptionGlossaryTerms([REWORK_LINE])).toEqual([]);
    expect(assumptionGlossaryTerms([])).toEqual([]);
  });

  it("does not treat ordinary words containing 'k' as the constant", () => {
    expect(assumptionGlossaryTerms(["Work is chunked into weekly packets."])).toEqual([]);
  });
});
