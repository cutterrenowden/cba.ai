// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type AnalysisResponse,
  type PublicExecutionPlan,
  type PublicPlanPhase,
} from "@cba/contracts";

import { OutcomeSummary, OwnersAndAiResponsibilities, PlanDecision } from "./OutcomeSummary";

const t = (optimistic: number, expected: number, pessimistic: number) => ({
  optimistic,
  expected,
  pessimistic,
});

function analysis(): AnalysisResponse {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  return AnalysisResponseSchema.parse(fixture.data);
}

function plan(id = "balanced_hybrid@0.7"): PublicExecutionPlan {
  return analysis().scenarioSet.candidates.find((candidate) => candidate.id === id)!;
}

/** The engine's typed signal for "this schedule queues at review". */
const REVIEW_QUEUE = {
  totalWaitWeeks: 3.2,
  reviewWaitWeeks: 2.8,
  waitingPacketCount: 3,
  reviewWaitingPacketCount: 2,
  moreReviewCapacity: { multiplier: 4, durationWeeks: 4, savedWeeks: 4.5, savedShare: 0.53 },
  reviewConstrainedPacketIds: ["PORT-101", "PORT-102"],
  reviewerBound: true,
};

/** Waits exist, but they are execution contention — nothing queues at review. */
const NO_QUEUE = {
  totalWaitWeeks: 1.4,
  reviewWaitWeeks: 0,
  waitingPacketCount: 2,
  reviewWaitingPacketCount: 0,
  moreReviewCapacity: { multiplier: 4, durationWeeks: 8.3, savedWeeks: 0.2, savedShare: 0.02 },
  reviewConstrainedPacketIds: [],
  reviewerBound: false,
};

/**
 * Review capacity binding WITHOUT queueing: on a dependency chain each review
 * starts the instant its item finishes, so the schedule never queues while
 * review time sits on the critical path. The wait-ratio signal read this as
 * "not reviewer-bound" on plans review scarcity had stretched many times over
 * (evaluator panel: 1 h/week turned an 8-week plan into 19 weeks 1 day, and
 * the hero blamed the "Foundation" phase).
 */
const REVIEW_ON_CRITICAL_PATH = {
  totalWaitWeeks: 0,
  reviewWaitWeeks: 0,
  waitingPacketCount: 0,
  reviewWaitingPacketCount: 0,
  moreReviewCapacity: { multiplier: 4, durationWeeks: 7.3, savedWeeks: 16.6, savedShare: 0.69 },
  reviewConstrainedPacketIds: ["PORT-101", "PORT-102", "PORT-103"],
  reviewerBound: true,
};

function phases(): PublicPlanPhase[] {
  return [
    {
      index: 0,
      name: "Foundation",
      startWeek: 0,
      finishWeek: 2.4,
      packetIds: ["PORT-101"],
      dependsOnPhaseIndexes: [],
      humanRoles: ["Senior engineers"],
      aiAssisted: false,
      cost: t(2000, 4000, 7000),
      parallelWithPrevious: false,
      risks: [],
    },
    {
      index: 1,
      name: "Build — backend",
      startWeek: 2.4,
      finishWeek: 6.87,
      packetIds: ["PORT-102", "PORT-103"],
      dependsOnPhaseIndexes: [0],
      humanRoles: ["Senior engineers", "Staff engineer (review rotation)"],
      aiAssisted: true,
      aiNote: "AI-assisted: implementation and tests for 2 items (human review required)",
      cost: t(3732.9, 5952.87, 10592.31),
      parallelWithPrevious: false,
      risks: [],
    },
  ];
}

const ITEM_TITLES = {
  "PORT-101": "Auth migration",
  "PORT-102": "Billing portal",
  "PORT-103": "Usage dashboard",
};

/**
 * The stored capacity context every analysis the current engine produces
 * carries: the review capacity it was actually SCHEDULED against. The
 * review-capacity lever may only name "4x the declared figure" when this is
 * present — on a legacy row without it the hero falls back to the workspace
 * ceiling, which need not be the number the engine ran.
 */
const CAPACITY_CONTEXT = {
  reviewerHoursPerWeekAvailable: 3.2,
  reviewCapacityDeclared: true,
  mentorHoursPerWeekAvailable: 6.4,
  maxSupportedInterns: 1,
};

/**
 * The recommendation as the page composes it: the plan summary, the
 * owners-and-AI statement the phase timeline carries, and the
 * cost/completion/next-action panel. They were one component until the
 * information-order pass split them across three places on the page; every
 * assertion below is about the SENTENCES, which is why the helper renders
 * all three rather than each test naming a part.
 */
function renderHero(
  planOverrides: Partial<PublicExecutionPlan> = {},
  heroProps: Partial<React.ComponentProps<typeof PlanDecision>> = {},
) {
  const base = analysis();
  const props = {
    analysis: { ...base, capacityContext: base.capacityContext ?? CAPACITY_CONTEXT },
    plan: { ...plan(), ...planOverrides },
    capacityReviewHoursPerWeek: null,
    itemTitles: ITEM_TITLES,
    ...heroProps,
  };
  return render(
    <>
      <OutcomeSummary {...props} />
      <OwnersAndAiResponsibilities plan={props.plan} />
      <PlanDecision {...props} />
    </>,
  );
}

describe("OutcomeSummary recommended-approach hero", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("derives the approach from the template family", () => {
    renderHero();
    expect(
      screen.getByRole("heading", {
        name: "Recommended approach: Human-led delivery with AI-assisted implementation",
      }),
    ).toBeInTheDocument();
  });

  it("names human-led security when policy keeps items human-owned", () => {
    // PORT-101 is the fixture's only entirely human-owned item — the shape a
    // policy-restricted item actually has (a partial AI share is not
    // human-owned, so it can never carry this reason).
    renderHero({ humanOwnershipReasons: { "PORT-101": "policy_restricted" } });
    expect(
      screen.getByRole("heading", {
        name: "Recommended approach: Human-led architecture and security with AI-assisted implementation",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/“Auth migration” — kept human-owned under the AI usage policy/),
    ).toBeInTheDocument();
  });

  it("names human-owned work even when no policy reroute took it from AI", () => {
    // An AI plan that leaves an item to engineers on suitability grounds must
    // still say WHICH item — the customer cannot otherwise tell what the
    // engineers are for — and must not dress suitability up as policy.
    renderHero({ humanOwnershipReasons: { "PORT-101": "low_ai_suitability" } });
    expect(
      screen.getByText(
        /“Auth migration” — kept human-owned because it is a poor fit for AI generation/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/under the AI usage policy/)).not.toBeInTheDocument();
  });

  it("falls back to the policy-reroute list on payloads stored before the reason existed", () => {
    // Legacy analyses carry no canonical reason; the reroute list is what
    // they were rendered with at the time, and it still means "policy".
    renderHero({ humanOwnershipReasons: undefined, policyReroutedPacketIds: ["PORT-101"] });
    expect(
      screen.getByText(/“Auth migration” — kept human-owned under the AI usage policy/),
    ).toBeInTheDocument();
  });

  it("derives an engineer-led approach and an all-human AI line", () => {
    render(
      <>
        <OutcomeSummary
          analysis={analysis()}
          plan={plan("engineer_only@1")}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />
        <OwnersAndAiResponsibilities plan={plan("engineer_only@1")} />
      </>,
    );
    expect(
      screen.getByRole("heading", { name: "Recommended approach: Engineer-led delivery" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/none — implementation in this plan is all-human/),
    ).toBeInTheDocument();
  });

  it("says what happens first and next from the derived phases", () => {
    renderHero({ phases: phases() });
    expect(screen.getByText(/Foundation — “Auth migration”\./)).toBeInTheDocument();
    expect(screen.getByText(/Build — backend\./)).toBeInTheDocument();
    expect(screen.getByText(/Senior engineers, Staff engineer \(review rotation\)\./)).toBeInTheDocument();
  });

  describe("the phase sentence agrees with the phases' own parallel flags", () => {
    const named = (
      name: string,
      index: number,
      overrides: Partial<PublicPlanPhase> = {},
    ): PublicPlanPhase => ({
      ...phases()[1],
      index,
      name,
      dependsOnPhaseIndexes: [index - 1],
      parallelWithPrevious: false,
      ...overrides,
    });

    it("uses ‘then’ for a sequential run", () => {
      renderHero({
        phases: [phases()[0], named("Build — backend", 1), named("Build — frontend", 2)],
      });
      expect(screen.getByText(/Build — backend, then Build — frontend\./)).toBeInTheDocument();
      expect(screen.queryByText(/in parallel/)).not.toBeInTheDocument();
    });

    it("says ‘in parallel’ for phases the engine marks as genuinely concurrent", () => {
      // The contradiction the panel reported: the sentence said "A, then B,
      // then C" while the timeline below labelled the same phases "Runs in
      // parallel with the previous phase".
      renderHero({
        phases: [
          phases()[0],
          named("Build — backend", 1),
          named("Build — frontend", 2, { dependsOnPhaseIndexes: [0], parallelWithPrevious: true }),
          named("Verification & rollout", 3, { dependsOnPhaseIndexes: [2] }),
        ],
      });
      expect(
        screen.getByText(
          /Build — backend and Build — frontend in parallel, then Verification & rollout\./,
        ),
      ).toBeInTheDocument();
    });

    it("still reads as a sequence when a stored flag contradicts the dependency list", () => {
      renderHero({
        phases: [
          phases()[0],
          named("Build — backend", 1, { parallelWithPrevious: true }),
          named("Build — frontend", 2, { parallelWithPrevious: true }),
        ],
      });
      expect(screen.getByText(/Build — backend, then Build — frontend\./)).toBeInTheDocument();
      expect(screen.queryByText(/in parallel/)).not.toBeInTheDocument();
    });
  });

  it("names the critical-path phase as the main bottleneck", () => {
    renderHero({ phases: phases() });
    expect(
      screen.getByText(
        /The “Build — backend” phase — it carries the critical path, so delays there move the end date\./,
      ),
    ).toBeInTheDocument();
  });

  it("calls out staff review capacity as the bottleneck on reviewer-bound plans", () => {
    renderHero({ phases: phases(), capacityWait: REVIEW_QUEUE });
    expect(
      screen.getByText(/Staff-engineer review capacity — AI output waits for human review\./),
    ).toBeInTheDocument();
  });

  it("never claims a review bottleneck from warning prose alone", () => {
    // The regression the whole evaluator panel hit: detection matched
    // /review capacity/ against the warning list, so a warning SAYING
    // capacity was ample produced a review-capacity bottleneck — and the
    // "add review capacity" fix beneath it changed nothing when applied.
    renderHero({
      phases: phases(),
      capacityWait: { ...NO_QUEUE },
      warnings: [
        "Timeline is reviewer-bound, not effort-bound: review capacity delays items more than execution does.",
        "Review capacity comfortably covers this plan; resource contention is elsewhere.",
      ],
    });
    expect(screen.queryByText(/Staff-engineer review capacity/)).not.toBeInTheDocument();
    expect(screen.queryByText(/add review capacity/)).not.toBeInTheDocument();
  });

  it("names review capacity when it binds by consuming the critical path, not by queueing", () => {
    // Nothing queues here, so every wait figure is zero — and review capacity
    // is still what sets the date. The sentence must say which of the two is
    // happening rather than describing a queue the schedule does not contain.
    renderHero({ phases: phases(), capacityWait: REVIEW_ON_CRITICAL_PATH });
    expect(
      screen.getByText(
        /Staff-engineer review capacity — reviewing the AI output, not building it, sets this schedule\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/AI output waits for human review/)).not.toBeInTheDocument();
    // ...and it never blames a phase for a constraint that is not the phase's.
    expect(screen.queryByText(/carries the critical path/)).not.toBeInTheDocument();
  });

  it("claims no review bottleneck on a payload with no capacity-wait facts", () => {
    // Absence of the typed signal means "not known to queue", never "assume
    // it does" — stored payloads predate the field.
    renderHero({ phases: phases(), capacityWait: undefined });
    expect(screen.queryByText(/Staff-engineer review capacity/)).not.toBeInTheDocument();
  });

  it("wording for an all-human plan never blames AI output for the review wait", () => {
    // The reviewer-bound condition is real on all-human plans too — the
    // sentence must describe the work this plan actually contains, or it
    // contradicts the "AI's role: none" line two sentences above.
    const allHuman = { ...plan("engineer_only@1"), capacityWait: REVIEW_QUEUE };
    render(
      <>
        <OwnersAndAiResponsibilities plan={allHuman} />
        <PlanDecision
          analysis={analysis()}
          plan={allHuman}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />
      </>,
    );
    expect(screen.getByText(/none — implementation in this plan is all-human/)).toBeInTheDocument();
    expect(
      screen.getByText(
        /Staff-engineer review capacity — finished engineering work waits for staff review\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/AI output waits for human review/)).not.toBeInTheDocument();
  });

  it("points a reviewer at the review queue when a decision is pending", () => {
    renderHero({}, { canApprove: true });
    expect(
      screen.getByText(/Approve or reject this plan in the review queue\./),
    ).toBeInTheDocument();
  });

  it("never tells a viewer who cannot approve to approve or reject", () => {
    // Same permission the review panel gates itself on: a manager reading
    // "Approve or reject this plan" while the panel below says only a
    // reviewer or admin can, was the page contradicting itself.
    renderHero({}, { canApprove: false });
    expect(screen.queryByText(/Approve or reject this plan/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /Send this to a reviewer or admin for approval — your role cannot approve or reject an analysis\./,
      ),
    ).toBeInTheDocument();
  });

  it("prioritizes confirming AI-usage inputs when validation is unresolved", () => {
    const base = plan();
    renderHero({
      aiUsage: {
        workload: {
          agents: 2,
          activeHoursPerDay: 8,
          workingDays: 25,
          agentHours: 400,
          loops: 3200,
          tokensByType: {
            uncachedInput: t(1, 1, 1),
            cachedRead: t(1, 1, 1),
            cacheWrite: t(1, 1, 1),
            tool: t(1, 1, 1),
            output: t(1, 1, 1),
          },
          totalTokens: t(5, 5, 5),
        },
        cost: {
          byType: {},
          providerTotal: t(100, 200, 400),
          internalComputeUsd: t(0, 0, 0),
          subscriptionAllocationUsd: t(0, 0, 0),
          attributedTotal: t(100, 200, 400),
          incrementalTotal: t(100, 200, 400),
        },
        modelMix: [{ modelId: base.aiModelId ?? "claude-sonnet-4-5", share: 1 }],
        assumptions: [],
        validation: { status: "unresolved", revisions: 3, unresolved: ["a burn rate"] },
      },
    });
    expect(
      screen.getByText(/Confirm the AI usage inputs .* so the AI estimate can be validated\./),
    ).toBeInTheDocument();
  });

  const DEADLINE_OVERAGE = {
    target: "deadline" as const,
    limitValue: 6,
    actualValue: 6.87,
    overBy: 0.87,
    overPct: 0.145,
    unit: "weeks" as const,
  };

  it("offers the lever with numbers when a full-scope plan exceeds a target", () => {
    renderHero({
      scopePct: 1,
      deferredPacketIds: [],
      withinTargets: false,
      targetOverages: [DEADLINE_OVERAGE],
    });
    // The requirement is 6.87 weeks. This previously named "6 weeks and 4
    // working days" (6.8) — the nearest working day, but BELOW what is
    // needed, so entering it left the plan over target. The lever now names
    // the next whole working day at or above the requirement.
    expect(
      screen.getByText(/extend the deadline by about 1 week \(to 7 weeks\)/),
    ).toBeInTheDocument();
    // Scope is still a real route on a full-scope plan — offered without a
    // promise attached, because the payload cannot say how far it closes.
    expect(screen.getByText(/Reducing scope is the other route/)).toBeInTheDocument();
  });

  it("does not offer 'reduce scope' on a plan whose scope is already reduced", () => {
    // The engine already cut this plan to 70%; offering the lever it just
    // spent was the only next action a customer was given.
    renderHero({
      scopePct: 0.7,
      deferredPacketIds: ["PORT-103"],
      withinTargets: false,
      targetOverages: [DEADLINE_OVERAGE],
    });
    expect(screen.queryByText(/, or reduce scope,/)).not.toBeInTheDocument();
    expect(
      screen.getByText(/extend the deadline by about 1 week \(to 7 weeks\)/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /already delivers ~70% of the backlog \(1 item deferred\), so that lever is spent/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/accept the overage/)).toBeInTheDocument();
  });

  it("names review capacity as a remaining lever, justified by the wait, on a queueing plan", () => {
    renderHero(
      {
        scopePct: 0.7,
        deferredPacketIds: ["PORT-103"],
        withinTargets: false,
        targetOverages: [DEADLINE_OVERAGE],
        capacityWait: REVIEW_QUEUE,
      },
      { capacityReviewHoursPerWeek: 3.2 },
    );
    // ONE scenario: the capacity the engine re-ran at (4 × 3.2), never an
    // open-ended "beyond the declared figure" scored against a hidden 4x.
    expect(
      screen.getByText(/raise review capacity from 3\.2 to 12\.8 h\/week/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/add review capacity beyond/)).not.toBeInTheDocument();
    // The justification must be the WAIT, not a demand-vs-declared
    // comparison whose own numbers refute it ("review demand is ~2.9 h/week
    // against 8 h/week declared, and its schedule queues for it").
    expect(
      screen.getAllByText(/items sit finished and waiting for a reviewer/).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/review demand is ~/)).not.toBeInTheDocument();
  });

  it("shows current, proposed, completion, deadline, cost and verdict for every lever", () => {
    // The six fields the reader needs before acting, on each lever, from the
    // ONE scenario that lever names.
    renderHero(
      {
        scopePct: 0.7,
        deferredPacketIds: ["PORT-103"],
        withinTargets: false,
        targetOverages: [DEADLINE_OVERAGE],
        capacityWait: REVIEW_QUEUE,
      },
      { capacityReviewHoursPerWeek: 3.2 },
    );
    for (const label of [
      "Now:",
      "Change to:",
      "Then finishes in:",
      "Deadline:",
      "Cost:",
      "Meets every target:",
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThanOrEqual(2);
    }
    expect(screen.getByText("Extend the deadline")).toBeInTheDocument();
    expect(screen.getByText("Raise review capacity")).toBeInTheDocument();
    expect(screen.getByText("3.2 h/week declared")).toBeInTheDocument();
    expect(
      screen.getByText("12.8 h/week — the capacity this plan was re-run at"),
    ).toBeInTheDocument();
    // The counterfactual's OWN duration (4 weeks), and what it does to the
    // 6-week deadline — the two numbers the old sentence never printed.
    expect(screen.getByText(/about 4 weeks, down from about/)).toBeInTheDocument();
    expect(
      screen.getByText("meets the 6-week deadline with 2 weeks to spare"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Yes — every target met").length).toBeGreaterThanOrEqual(1);
    // Durations stay in working days everywhere on the board.
    expect(document.body.textContent).not.toMatch(/\d+\.\d+\s*(weeks?|w)\b/);
  });

  it("does not offer review capacity as a lever when raising it would not move the date", () => {
    renderHero(
      {
        scopePct: 0.7,
        deferredPacketIds: ["PORT-103"],
        withinTargets: false,
        targetOverages: [DEADLINE_OVERAGE],
        capacityWait: NO_QUEUE,
      },
      { capacityReviewHoursPerWeek: 40 },
    );
    expect(screen.getByText(/extend the deadline by/)).toBeInTheDocument();
    expect(screen.queryByText(/review capacity/)).not.toBeInTheDocument();
    expect(screen.queryByText("Raise review capacity")).not.toBeInTheDocument();
  });

  it("justifies the lever with what more capacity buys when nothing queues", () => {
    // The queue is the evidence where one exists. Where review sits on the
    // critical path instead, the lever must still carry evidence rather than
    // being offered bare — and it must not describe waiting that the schedule
    // does not contain.
    renderHero(
      {
        scopePct: 0.7,
        deferredPacketIds: ["PORT-103"],
        withinTargets: false,
        // A deadline far enough out of reach that even the measured
        // capacity misses it — the case the lever must not overstate.
        targetOverages: [{ ...DEADLINE_OVERAGE, limitValue: 3, overBy: 3.87, overPct: 1.29 }],
        capacityWait: {
          ...REVIEW_ON_CRITICAL_PATH,
          // Consistent with a ~6.87-week plan: 4x review capacity takes 1.37
          // weeks (20%) off it, which is reviewer-bound and still late.
          moreReviewCapacity: {
            multiplier: 4,
            durationWeeks: 5.5,
            savedWeeks: 1.37,
            savedShare: 0.2,
          },
        },
      },
      { capacityReviewHoursPerWeek: 1 },
    );
    expect(screen.getByText(/raise review capacity from 1 to 4 h\/week/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(
        /review sits on this plan's critical path, so the schedule waits on it however the hours average out/,
      ).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/sit finished and waiting for a reviewer/)).not.toBeInTheDocument();
    // 4 h/week is not enough here — said plainly, and paired with the
    // deadline that capacity actually reaches rather than overstated.
    expect(
      screen.getByText(
        /No review-capacity increase this plan measures meets the 3-week deadline on its own: at 4 h\/week it still finishes in about 5 weeks and 3 working days\./,
      ),
    ).toBeInTheDocument();
    // ...and the pair is only named because it genuinely beats extending
    // the deadline alone (7 weeks vs 5 weeks and 3 working days).
    expect(
      screen.getByText(
        /Combined with a deadline of 5 weeks and 3 working days it holds together — about 1 week and 2 working days sooner than extending the deadline alone\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No — still about 2 weeks and 3 working days late"),
    ).toBeInTheDocument();
  });

  describe("estimate provenance", () => {
    /** Evidence with `defaulted` items, as the engine reports it. */
    function withDefaultedEstimates(defaulted: number, declared: number) {
      const base = analysis();
      return {
        ...base,
        evidence: {
          standing: "provisional" as const,
          basis: "Estimates for items: defaulted.",
          effortSources: { declared, storyPoints: 0, defaulted, unknown: 0 },
          profileSources: { llmInferred: 0, declared: 0, defaulted },
          calibration: { calibrated: false, loggedOutcomes: 1 },
          reviewCapacityDeclared: true,
          robustness: "flips" as const,
          flipSummary: null,
          confirmBeforeApproval: [],
        },
      };
    }

    it("marks cost and timeline as default-derived when items had no estimate", () => {
      render(
        <PlanDecision
          analysis={withDefaultedEstimates(4, 0)}
          plan={plan()}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />,
      );
      expect(
        screen.getByText(
          /4 of 4 work items arrived with no effort estimate and were sized at a default/,
        ),
      ).toBeInTheDocument();
      // The stat strip carries the marker too — the ranges are the figures
      // a reader lifts into a spreadsheet.
      expect(
        screen.getAllByText("Provisional — rests on default item sizes"),
      ).toHaveLength(2);
      // A provenance label, never a numeric confidence score.
      expect(screen.queryByText(/confidence/i)).not.toBeInTheDocument();
    });

    it("stays silent when every item carried a submitted estimate", () => {
      render(
        <PlanDecision
          analysis={withDefaultedEstimates(0, 4)}
          plan={plan()}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />,
      );
      expect(screen.queryByText(/sized at a default/)).not.toBeInTheDocument();
      expect(
        screen.queryByText("Provisional — rests on default item sizes"),
      ).not.toBeInTheDocument();
    });
  });

  describe("why this plan", () => {
    it("names the badge the recommended plan holds among the plans compared", () => {
      renderHero();
      expect(screen.getByText(/It is the fastest of the 8 plans compared\./)).toBeInTheDocument();
    });

    it("says it was the only plan meeting every target when that is what happened", () => {
      const base = analysis();
      const recommended = plan();
      render(
        <OutcomeSummary
          analysis={{
            ...base,
            scenarioSet: {
              ...base.scenarioSet,
              named: {},
              candidates: base.scenarioSet.candidates.map((candidate) => ({
                ...candidate,
                withinTargets: candidate.id === recommended.id,
              })),
            },
          }}
          plan={{ ...recommended, withinTargets: true }}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />,
      );
      expect(
        screen.getByText(/It is the only one of the 8 plans compared that meets every target\./),
      ).toBeInTheDocument();
    });

    it("states the like-for-like trade when the plan wins no single measure", () => {
      render(
        <OutcomeSummary
          analysis={analysis()}
          plan={plan("engineer_only@0.7")}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />,
      );
      const why = screen.getByText(/Chosen on balance rather than on any single measure/);
      expect(why).toHaveTextContent(/costs \$8,296 less/);
      expect(why).toHaveTextContent(/finishes about 1 week and 2 working days sooner/);
      expect(why).toHaveTextContent(/risk \(low here\)/);
    });

    it("credits leading its like-for-like peers when it holds no global badge", () => {
      // Badges compare EVERY plan including reduced-scope ones, so a
      // full-scope pick often holds none while still leading the plans
      // that deliver the same work. The hero must still answer "why".
      const base = analysis();
      const recommended = plan("balanced_hybrid@1");
      render(
        <OutcomeSummary
          analysis={{ ...base, scenarioSet: { ...base.scenarioSet, named: {} } }}
          plan={{
            ...recommended,
            cost: { ...recommended.cost, total: { optimistic: 1, expected: 1, pessimistic: 1 } },
            durationWeeks: { optimistic: 1, expected: 1, pessimistic: 1 },
          }}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />,
      );
      expect(
        screen.getByText(
          /No other plan that delivers this scope costs less or finishes sooner — it leads the 4 like-for-like plans on both\./,
        ),
      ).toBeInTheDocument();
    });

    it("says so when no other plan delivers the same scope", () => {
      const base = analysis();
      const recommended = plan();
      render(
        <OutcomeSummary
          analysis={{
            ...base,
            scenarioSet: {
              ...base.scenarioSet,
              named: {},
              candidates: [recommended, plan("engineer_only@1")],
            },
          }}
          plan={recommended}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />,
      );
      expect(
        screen.getByText(/It is the only plan that delivers this much of the backlog/),
      ).toBeInTheDocument();
    });

    it("always answers 'why this plan' for every candidate in the fixture", () => {
      // The hero's rationale line is asserted by the e2e suite; it must
      // never silently disappear for a legitimate recommendation.
      for (const candidate of analysis().scenarioSet.candidates) {
        document.body.innerHTML = "";
        render(
          <OutcomeSummary
            analysis={analysis()}
            plan={candidate}
            capacityReviewHoursPerWeek={null}
            itemTitles={ITEM_TITLES}
          />,
        );
        expect(
          screen.queryByText(/^Why this plan:/),
          `no rationale rendered for ${candidate.id}`,
        ).toBeInTheDocument();
      }
    });

    it("admits a close call instead of inventing a reason", () => {
      const base = analysis();
      const recommended = plan();
      const twin = {
        ...plan("engineer_only@0.7"),
        cost: recommended.cost,
        durationWeeks: recommended.durationWeeks,
        scopePct: recommended.scopePct,
      };
      render(
        <OutcomeSummary
          analysis={{
            ...base,
            scenarioSet: { ...base.scenarioSet, named: {}, candidates: [recommended, twin] },
          }}
          plan={recommended}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />,
      );
      expect(
        screen.getByText(
          /land within a few percent of each other on cost and time, so this is a close call rather than a clear winner/,
        ),
      ).toBeInTheDocument();
    });
  });

  describe("deferred work disclosure", () => {
    it("names deferred items in prose, not only in the scope stat", () => {
      renderHero({ scopePct: 0.7, deferredPacketIds: ["PORT-103"] });
      const sentence = screen.getByText(/deferred out of this plan/);
      expect(sentence).toHaveTextContent(/“Usage dashboard”/);
      expect(sentence).toHaveTextContent(/not in any cost or timeline figure above/);
    });

    it("says so when the deferred work is security-labeled", () => {
      // Silence here reads as "handled": the item is not human-owned, it is
      // simply not being delivered.
      const base = analysis();
      render(
        <OutcomeSummary
          analysis={{
            ...base,
            sensitivityFindings: [
              {
                key: "PORT-102",
                title: "Billing portal",
                declared: "low",
                assessed: "high",
                evidence: [],
                rationale: "Handles payment credentials.",
              },
            ],
          }}
          plan={{ ...plan(), scopePct: 0.7, deferredPacketIds: ["PORT-102"] }}
          capacityReviewHoursPerWeek={null}
          itemTitles={ITEM_TITLES}
        />,
      );
      expect(
        screen.getByText(
          /includes security-labeled work \(“Billing portal”\): deferring it means shipping without it, not handling it elsewhere/,
        ),
      ).toBeInTheDocument();
    });

    it("stays silent on a full-scope plan", () => {
      renderHero({ scopePct: 1, deferredPacketIds: [] });
      expect(screen.queryByText(/deferred out of this plan/)).not.toBeInTheDocument();
    });

    /**
     * The scope stat states what the plan DELIVERS, not the target it was
     * generated at. Scope is met by deferring whole items, which almost
     * never lands on the requested percentage: a plan generated at a 70%
     * target that could only defer one small item delivers ~82%, and
     * printing "Delivers ~70% of the backlog" next to a one-item deferral
     * list was a claim the same panel disproved two lines below.
     */
    it("states the share actually delivered, not the scope target", () => {
      renderHero({
        scopePct: 0.7,
        deferredPacketIds: ["PORT-103"],
        deliveredEffortShare: 0.82,
      });
      const stat = screen.getByText(/of the backlog by effort/);
      expect(stat).toHaveTextContent(/about 82% of the backlog by effort/);
      expect(stat).toHaveTextContent(/Defers: Usage dashboard/);
      expect(screen.queryByText(/about 70% of the backlog by effort/)).not.toBeInTheDocument();
      // Item counts come from the same selection.
      expect(stat).toHaveTextContent(/Delivers \d+ of \d+ items/);
    });

    it("falls back to the target on payloads stored before the share existed", () => {
      renderHero({ scopePct: 0.7, deferredPacketIds: ["PORT-103"] });
      expect(screen.getByText(/about 70% of the backlog by effort/)).toBeInTheDocument();
    });

    it("reads 'Full backlog' whenever nothing was actually deferred", () => {
      // A declared target that no whole item could meet leaves the full
      // backlog in the plan; the stat must not imply a cut that never
      // happened just because the target was below 1.
      renderHero({ scopePct: 0.9, deferredPacketIds: [], deliveredEffortShare: 1 });
      expect(screen.getByText("Full backlog")).toBeInTheDocument();
      expect(screen.queryByText(/of the backlog by effort/)).not.toBeInTheDocument();
    });
  });

  it("answers 'what stays human' on a plan where nothing does", () => {
    const base = plan();
    render(
      <OutcomeSummary
        analysis={analysis()}
        plan={{
          ...base,
          policyReroutedPacketIds: [],
          assignments: base.assignments.map((assignment) => ({
            ...assignment,
            executionMode: "ai_generation" as const,
          })),
        }}
        capacityReviewHoursPerWeek={null}
        itemTitles={ITEM_TITLES}
      />,
    );
    expect(
      screen.getByText(
        /no in-scope item is human-built — every one has an AI share, and people direct, review, and sign off on the output\./,
      ),
    ).toBeInTheDocument();
  });

  describe("review capacity strip", () => {
    it("quotes the figure it is given and marks a version override", () => {
      renderHero(
        {},
        { capacityReviewHoursPerWeek: 2.8, capacityReviewIsVersionOverride: true },
      );
      expect(screen.getByText(/of 2\.8 h\/week available \(this version's override\)/)).toBeInTheDocument();
      expect(screen.queryByText(/of 3\.2 h\/week/)).not.toBeInTheDocument();
    });

    it("omits the override note when no override applied", () => {
      renderHero({}, { capacityReviewHoursPerWeek: 3.2 });
      expect(screen.getByText(/of 3\.2 h\/week available/)).toBeInTheDocument();
      expect(screen.queryByText(/this version's override/)).not.toBeInTheDocument();
    });
  });
});
