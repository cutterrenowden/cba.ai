// @vitest-environment jsdom
/**
 * Capacity board coherence (audit BL-17): one precision rule matching the
 * engine's own round2 prose, honest unit labels (register BLR-06), metric
 * scopes named (BLR-04), and the visible review-rotation derivation
 * (BLR-05). Rendering-level assertions use the same fixture shapes the
 * page receives from the contracts.
 */
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type PublicExecutionPlan,
} from "@cba/contracts";

import {
  AiAssistedWorkPanel,
  BottleneckList,
  InternPlanningCard,
  PeopleCapacitySection,
  ReviewHeadroomCard,
  ReviewerCapacityCard,
  aiResourceLine,
  bindingConstraintLabel,
  formatCapacityHours,
  formatPlanReviewHours,
  mentorDerivationLine,
  planReviewBottleneckLine,
  planReviewHoursPerWeek,
  projectPlanHours,
  reviewerDerivationLine,
  reviewerDistinctionLine,
  reviewerTotalWorkingLine,
  type ProjectedLoad,
} from "./capacity-sections";

afterEach(() => {
  document.body.innerHTML = "";
});

/** Build-only projection entries, for the cases that predate review load. */
function load(entries: Array<[string, number]>): Map<string, ProjectedLoad> {
  return new Map(
    entries.map(([label, hours]) => [label, { buildHoursPerWeek: hours, reviewHoursPerWeek: 0 }]),
  );
}

/** A contract-valid candidate plan, overridable field by field. */
function plan(overrides: Partial<PublicExecutionPlan> = {}): PublicExecutionPlan {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  const base = AnalysisResponseSchema.parse(fixture.data).scenarioSet.candidates[0];
  return { ...base, ...overrides };
}

/**
 * Pass-4 vocabulary gate. Four evaluators independently flagged the
 * capacity board's internal words as the first thing a customer sees, so
 * the ban is asserted mechanically rather than trusted to review: any
 * future edit that reintroduces one of these fails here.
 *
 * "AI effort-hours" is banned as a UNIT label; the word "hours" alone is
 * obviously fine, which is why the entries are phrases.
 *
 * Pass 5 extends the list with the two engine terms the new review-load and
 * policy-routing copy works in: the board now reads review chains and
 * AI-suitability scores, and must keep saying "reviewing on this plan" and
 * "a poor fit for AI generation" instead.
 */
const BANNED_VOCABULARY = [
  "absorption",
  "packet",
  "plan shape",
  "composition template",
  "flip threshold",
  "evidence standing",
  "recompute lineage",
  "feasib",
  "binder",
  "envelope",
  "orchestration",
  "ai effort-hour",
  "review chain",
  "ai suitability",
];

function expectNoInternalVocabulary(): void {
  const text = document.body.textContent?.toLowerCase() ?? "";
  for (const term of BANNED_VOCABULARY) {
    expect(text, `internal vocabulary "${term}" is visible`).not.toContain(term);
  }
}

describe("formatCapacityHours (BLR-07: one precision per card)", () => {
  it("prints the engine's round2 representation verbatim", () => {
    expect(formatCapacityHours(4.15)).toBe("4.15");
    expect(formatCapacityHours(3.2)).toBe("3.2");
    expect(formatCapacityHours(0.95)).toBe("0.95");
    expect(formatCapacityHours(704)).toBe("704");
  });
});

describe("formatPlanReviewHours (pass-5 P1: one rounding for one quantity)", () => {
  it("matches the precision the plan summary prints review load at", () => {
    // 35.6 review hours over 11.88 weeks: "~3 h/week" on the plan summary
    // and "2.46" on the board was the same number, twice reported wrong.
    expect(formatPlanReviewHours(35.6 / 11.88)).toBe("3");
    expect(formatPlanReviewHours(5 / 1.75)).toBe("2.9");
    expect(formatPlanReviewHours(0)).toBe("0");
  });
});

describe("projectPlanHours (pass-5 P1: reviewers are staffed too)", () => {
  function twoItemPlan(): PublicExecutionPlan {
    const base = plan();
    return plan({
      durationWeeks: { optimistic: 3, expected: 4, pessimistic: 6 },
      resources: [
        { ref: "agents", label: "Coding agents", type: "ai_agent", level: "na", quantity: 4 },
        { ref: "eng", label: "Mid-level engineers", type: "engineer", level: "mid", quantity: 1 },
        {
          ref: "rev",
          label: "Staff engineer (review rotation)",
          type: "reviewer",
          level: "staff",
          quantity: 1,
        },
      ],
      packets: [
        { ...base.packets[0], id: "w1", effortHours: { optimistic: 20, expected: 40, pessimistic: 60 } },
        { ...base.packets[0], id: "w2", effortHours: { optimistic: 10, expected: 20, pessimistic: 30 } },
      ],
      assignments: [
        { packetId: "w1", resourceRef: "agents", share: 1, executionMode: "ai_generation" },
        { packetId: "w2", resourceRef: "eng", share: 1, executionMode: "human" },
      ],
      reviewChains: {
        w1: [
          { resourceRef: "rev", hours: { optimistic: 4, expected: 8, pessimistic: 12 }, kind: "code_review" },
        ],
        w2: [
          { resourceRef: "rev", hours: { optimistic: 2, expected: 4, pessimistic: 6 }, kind: "code_review" },
        ],
      },
    });
  }

  it("counts review-chain hours, so a review-only resource is not zero", () => {
    const projected = projectPlanHours(twoItemPlan());
    expect(projected.get("Staff engineer (review rotation)")).toEqual({
      buildHoursPerWeek: 0,
      reviewHoursPerWeek: 3, // (8 + 4) / 4 weeks
    });
    expect(projected.get("Mid-level engineers")).toEqual({
      buildHoursPerWeek: 5, // 20 / 4 weeks
      reviewHoursPerWeek: 0,
    });
  });

  it("planReviewHoursPerWeek covers every item, or only the ids asked for", () => {
    const p = twoItemPlan();
    expect(planReviewHoursPerWeek(p)).toBe(3);
    expect(planReviewHoursPerWeek(p, new Set(["w1"]))).toBe(2);
  });
});

describe("reviewerDerivationLine (BLR-05)", () => {
  it("shows the engine's review-hours multiplication", () => {
    expect(
      reviewerDerivationLine({
        label: "Staff engineer (review rotation)",
        headcount: 1,
        reviewHoursPerWeek: 4,
        availabilityPct: 0.8,
        allocationPct: 0,
      }),
    ).toBe(
      "Staff engineer (review rotation): 1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk",
    );
  });
});

describe("mentorDerivationLine (04-cto-v2-N3: the last un-derived capacity number)", () => {
  it("shows the engine's mentor-hours multiplication", () => {
    expect(
      mentorDerivationLine({
        label: "Staff engineer (review rotation)",
        headcount: 1,
        mentorHoursPerWeek: 8,
        availabilityPct: 0.8,
      }),
    ).toBe(
      "Staff engineer (review rotation): 1 × 8 mentor h/wk × 80% availability = 6.4 h/wk",
    );
  });
});

describe("InternPlanningCard (BLR-06: total hours, not hrs/wk)", () => {
  const internPlanning = {
    mentorHoursPerWeekAvailable: 6.4,
    supportedByMentorCapacity: 1,
    internSuitableHours: 704,
    supportedByWorkVolume: 4,
    recommendedInternRange: [1, 1] as [number, number],
    notes: [],
  };

  it("labels intern-suitable work as total hours over all synced work", () => {
    render(<InternPlanningCard internPlanning={internPlanning} />);
    expect(
      screen.getByText(
        /Intern-suitable work available: 704 hrs \(total across all synced work\)/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/704.*hrs\/wk/)).not.toBeInTheDocument();
  });

  it("keeps BOTH intern bounds while naming what the work-volume bound counts", () => {
    render(<InternPlanningCard internPlanning={internPlanning} />);
    // Pass-2 fix preserved: mentor bound AND work-volume bound, plus which
    // one wins. Pass 4 only replaces the dangling "this backlog's".
    expect(
      screen.getByText(
        /Mentor capacity supports at most 1 intern; the intern-suitable work synced into this workspace supports at most 4\. The effective limit is the smaller of the two\./,
      ),
    ).toBeInTheDocument();
  });
});

describe("bindingConstraintLabel (plain words for the engine enum)", () => {
  it("maps known constraints to customer language", () => {
    expect(bindingConstraintLabel("reviewer_capacity")).toBe("review capacity");
    expect(bindingConstraintLabel("mentor_capacity")).toBe("mentor capacity");
    expect(bindingConstraintLabel("resource_over_allocation")).toBe(
      "people already committed elsewhere",
    );
  });

  it("names the ceiling's OTHER enum value, which leaked as a raw token", () => {
    // "Binding constraint: ai suitable work volume" (evaluator panel P3).
    expect(bindingConstraintLabel("ai_suitable_work_volume")).toBe(
      "how much of the work is a fit for AI, not review capacity",
    );
  });

  it("degrades to a de-snake-cased token for unknown future values", () => {
    expect(bindingConstraintLabel("some_new_limit")).toBe("some new limit");
  });
});

describe("aiResourceLine (P2: agents in the roster, never as headcount)", () => {
  it("states an agent count and per-token pricing, with no hours or salary", () => {
    expect(
      aiResourceLine({ label: "Coding agents", agentCount: 4, pricedPerToken: true }),
    ).toBe("Coding agents — 4 agents, priced per token, not paid by the hour");
  });

  it("singularizes one agent and copes with an unknown count", () => {
    expect(aiResourceLine({ label: "Review agent", agentCount: 1, pricedPerToken: true })).toBe(
      "Review agent — 1 agent, priced per token, not paid by the hour",
    );
    expect(aiResourceLine({ label: "Coding agents", pricedPerToken: true })).toBe(
      "Coding agents — agents, priced per token, not paid by the hour",
    );
  });

  it("leads with what THIS plan staffs, keeping the workspace roster behind it", () => {
    // The board printed "Coding agents — 4 agents" beside a plan whose own
    // staffing line read "Coding agents × 2" (evaluator panel).
    expect(
      aiResourceLine({
        label: "Coding agents",
        agentCount: 4,
        staffedByPlan: 2,
        pricedPerToken: true,
      }),
    ).toBe(
      "Coding agents — 2 of 4 agents staffed by this plan, priced per token, not paid by the hour",
    );
  });
});

describe("ReviewerCapacityCard (BLR-04: metric scopes named)", () => {
  const derivation = [
    {
      label: "Staff engineer (review rotation)",
      headcount: 1,
      reviewHoursPerWeek: 4,
      availabilityPct: 0.8,
      allocationPct: 0.5,
    },
    { label: "Coding agents", headcount: 4, reviewHoursPerWeek: 0, availabilityPct: 1, allocationPct: 0 },
  ];
  const reviewer = {
    availableHoursPerWeek: 3.2,
    requiredHoursPerWeek: 0,
    maxAiPacketsPerWeek: 1,
  };

  it("names the committed-plans basis and keeps the visible derivations", () => {
    render(<ReviewerCapacityCard reviewer={reviewer} derivation={derivation} />);
    expect(screen.getByText("Required by committed plans (hrs/wk)")).toBeInTheDocument();
    // Only profiles that contribute review hours appear in the derivation.
    expect(
      screen.getByText(/1 × 4 dedicated review h\/wk × 80% availability = 3\.2 h\/wk/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Coding agents:/)).not.toBeInTheDocument();
    // Total-working vs formal-review distinction (rescue pass 2): the "32
    // h/wk vs 3.2 review h/wk" contradiction resolves by naming both bases.
    expect(
      screen.getByText(/total for planned work 16 h\/wk · of which formal review budget 3\.2 h\/wk/),
    ).toBeInTheDocument();
  });

  it("P1: states the AI throughput limit in work items, not packets", () => {
    render(<ReviewerCapacityCard reviewer={reviewer} derivation={derivation} />);
    expect(screen.getByText("Max AI work items/wk")).toBeInTheDocument();
    expect(
      screen.getByText(
        /The most AI-built work items your review rotation can accept in a week\./,
      ),
    ).toBeInTheDocument();
    // The quantity survives the rewording.
    expect(screen.getByText("1")).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("P2: carries its scope label with and without a plan on screen", () => {
    const { rerender } = render(
      <ReviewerCapacityCard reviewer={reviewer} scope="workspace" planProjected={false} />,
    );
    expect(screen.getByText("Workspace-wide (all synced work)")).toBeInTheDocument();
    rerender(<ReviewerCapacityCard reviewer={reviewer} scope="workspace" planProjected />);
    expect(
      screen.getByText("Workspace-wide (all synced work) — not this plan"),
    ).toBeInTheDocument();
  });

  it("names the declared review capacity its figures are measured against", () => {
    // The board measured a version's plan against the WORKSPACE profiles and
    // reported "232% — over the declared review budget" on a version that had
    // itself raised that budget (evaluator panel). Following the version is
    // the fix; saying so on the card is what keeps it readable.
    render(
      <ReviewerCapacityCard
        reviewer={reviewer}
        scope="workspace"
        planProjected
        capacityBasis="Measured against this analysis's declared review capacity, 12 h/wk — the workspace profiles declare 3.2 h/wk."
      />,
    );
    expect(
      screen.getByText(
        /Measured against this analysis's declared review capacity, 12 h\/wk — the workspace profiles declare 3\.2 h\/wk\./,
      ),
    ).toBeInTheDocument();
    // The scope label still says what the WORK on this card covers.
    expect(
      screen.getByText("Workspace-wide (all synced work) — not this plan"),
    ).toBeInTheDocument();
  });

  // -------------------------------------------------------------------
  // Pass-7 P1. A version's declared AGGREGATE was pushed back through the
  // engine's split and printed as if it were a profile input, which
  // rendered review weeks that cannot exist: "1 × 250 dedicated review
  // h/wk × 80% availability = 200 h/wk", and "total for planned work 32
  // h/wk · of which formal review budget 200 h/wk" (evaluator panel).
  // -------------------------------------------------------------------
  it("P1: presents a declared aggregate as a declaration, never as a derivation", () => {
    render(
      <ReviewerCapacityCard
        reviewer={{ availableHoursPerWeek: 200, requiredHoursPerWeek: 0, maxAiPacketsPerWeek: 66 }}
        derivation={derivation}
        scope="workspace"
        planProjected
        declaredOverride={{ hoursPerWeek: 200, profileHoursPerWeek: 3.2 }}
      />,
    );
    const body = document.body.textContent ?? "";
    // No back-derived per-profile input, and no per-person 200 h/wk budget.
    expect(body).not.toMatch(/250 dedicated review h\/wk/);
    expect(body).not.toMatch(/of which formal review budget 200 h\/wk/);
    // The override is stated plainly...
    expect(
      screen.getByText(
        /This analysis declares 200 h\/wk of review capacity for the whole rotation/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no per-person review budget follows from it/),
    ).toBeInTheDocument();
    // ...and the profile derivation still SHOWS ITS WORKING, labeled as the
    // figure this analysis overrode.
    expect(
      screen.getByText(
        /What the workspace profiles derive on their own — 3\.2 h\/wk, overridden here:/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/1 × 4 dedicated review h\/wk × 80% availability = 3\.2 h\/wk/),
    ).toBeInTheDocument();
    // The real per-person quantity survives; only the fabricated one is gone.
    expect(
      screen.getByText("Staff engineer (review rotation): total for planned work 16 h/wk"),
    ).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("keeps the un-overridden derivation exactly as it was", () => {
    render(<ReviewerCapacityCard reviewer={reviewer} derivation={derivation} />);
    expect(screen.getByText("How the available hours are derived:")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Staff engineer (review rotation): 1 × 4 dedicated review h/wk × 80% availability = 3.2 h/wk",
      ),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/overridden here/);
  });
});

describe("reviewerDistinctionLine", () => {
  it("separates total working hours from the formal review budget", () => {
    expect(
      reviewerDistinctionLine({
        label: "Senior engineers",
        headcount: 2,
        reviewHoursPerWeek: 0,
        availabilityPct: 0.8,
        allocationPct: 0.5,
      }),
    ).toBe(
      "Senior engineers: total for planned work 32 h/wk · of which formal review budget 0 h/wk",
    );
  });

  it("reviewerTotalWorkingLine keeps the real quantity when no per-person budget exists", () => {
    expect(
      reviewerTotalWorkingLine({
        label: "Senior engineers",
        headcount: 2,
        reviewHoursPerWeek: 0,
        availabilityPct: 0.8,
        allocationPct: 0.5,
      }),
    ).toBe("Senior engineers: total for planned work 32 h/wk");
  });
});

describe("PeopleCapacitySection (rescue pass 2)", () => {
  const engineerRow = {
    label: "Mid-level engineers",
    resourceType: "engineer" as const,
    roleLevel: "mid" as const,
    availableHoursPerWeek: 61.2,
    assignedHoursPerWeek: 0,
    utilization: 0,
    flag: "under_utilized" as const,
  };
  const aiRow = {
    label: "Coding agents",
    resourceType: "ai_agent" as const,
    roleLevel: "na" as const,
    availableHoursPerWeek: 160,
    assignedHoursPerWeek: 0,
    utilization: 0,
    flag: "under_utilized" as const,
  };

  const aiResources = [
    { label: "Coding agents", agentCount: 4, pricedPerToken: true },
  ];

  it("without a projection: availability overview, no 0% rows, no AI-as-labor rows", () => {
    render(
      <PeopleCapacitySection utilization={[engineerRow, aiRow]} projection={null} planGoal={null} />,
    );
    expect(screen.getAllByText("Mid-level engineers").length).toBeGreaterThan(0);
    // AI agents never render as people capacity.
    expect(screen.queryByText("Coding agents")).not.toBeInTheDocument();
    expect(screen.queryByText(/0\s?%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Underutilized/)).not.toBeInTheDocument();
    expect(screen.getByText(/No plan is being projected/)).toBeInTheDocument();
  });

  it("P2: the bare roster discloses the AI resource and why it is not a table row", () => {
    render(
      <PeopleCapacitySection
        utilization={[engineerRow, aiRow]}
        projection={null}
        planGoal={null}
        aiResources={aiResources}
      />,
    );
    expect(screen.getByText("AI resources — not headcount")).toBeInTheDocument();
    expect(
      screen.getByText("Coding agents — 4 agents, priced per token, not paid by the hour"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no weekly hours to allocate and no salary/),
    ).toBeInTheDocument();
    // The pass-2 fix holds: agents still contribute no hrs/wk availability
    // figure anywhere in this section.
    expect(screen.queryByText(/160/)).not.toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("P2: the projected roster discloses the AI resource too", () => {
    render(
      <PeopleCapacitySection
        utilization={[engineerRow, aiRow]}
        projection={load([["Mid-level engineers", 30.6]])}
        planGoal="Portal rebuild"
        aiResources={aiResources}
      />,
    );
    expect(screen.getByText("AI resources — not headcount")).toBeInTheDocument();
    expect(
      screen.getByText("Coding agents — 4 agents, priced per token, not paid by the hour"),
    ).toBeInTheDocument();
  });

  it("omits the AI note entirely when the workspace declares no agents", () => {
    render(
      <PeopleCapacitySection utilization={[engineerRow]} projection={null} planGoal={null} />,
    );
    expect(screen.queryByText("AI resources — not headcount")).not.toBeInTheDocument();
  });

  it("P2: agents still show when the workspace has declared no people at all", () => {
    render(
      <PeopleCapacitySection
        utilization={[aiRow]}
        projection={null}
        planGoal={null}
        aiResources={aiResources}
      />,
    );
    expect(screen.getByText("No people configured yet")).toBeInTheDocument();
    expect(
      screen.getByText("Coding agents — 4 agents, priced per token, not paid by the hour"),
    ).toBeInTheDocument();
  });

  it("with a projection: assigned people show projected hours; the rest list compactly", () => {
    render(
      <PeopleCapacitySection
        utilization={[
          engineerRow,
          { ...engineerRow, label: "Senior engineers", roleLevel: "senior" as const, availableHoursPerWeek: 32 },
          aiRow,
        ]}
        projection={load([["Mid-level engineers", 30.6]])}
        planGoal="Portal rebuild"
      />,
    );
    expect(screen.getAllByText("People on the proposed plan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Building on this plan (hrs/wk)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("50%").length).toBeGreaterThan(0);
    expect(screen.getByText(/Senior engineers — 32 hrs\/wk available/)).toBeInTheDocument();
    expect(screen.getByText(/not yet adopted/)).toBeInTheDocument();
  });

  // ---------------------------------------------------------------------
  // Rescue pass 6 (evaluator panel, both reviewers): the board projected a
  // specific plan while describing the WORKSPACE. A plan listing "Mid-level
  // engineers × 1" and charging $2,964 of their labor was filed under
  // "available, not assigned by this plan" at the workspace's 61.2 h/wk.
  // ---------------------------------------------------------------------
  it("never files a person the plan STAFFS under 'available, not assigned'", () => {
    render(
      <PeopleCapacitySection
        utilization={[engineerRow, aiRow]}
        // Staffed for supervision: no implementation assignment reaches them,
        // so the projection has nothing to attribute.
        projection={new Map()}
        planGoal="Portal rebuild"
        staffedByPlan={new Map([["Mid-level engineers", 1]])}
        headcountByLabel={new Map([["Mid-level engineers", 3]])}
      />,
    );
    expect(
      screen.queryByText(/Mid-level engineers — 61\.2 hrs\/wk available/),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText("Staffed by this plan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1 of 3 people").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/staffed by this plan with no implementation work booked/),
    ).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("sizes availability and utilization by the heads the plan staffs, not the workspace's", () => {
    render(
      <PeopleCapacitySection
        utilization={[engineerRow]}
        // 20.4 h/wk is one of three mid-level engineers; 10.2 of that is 50%.
        projection={load([["Mid-level engineers", 10.2]])}
        planGoal="Portal rebuild"
        staffedByPlan={new Map([["Mid-level engineers", 1]])}
        headcountByLabel={new Map([["Mid-level engineers", 3]])}
      />,
    );
    expect(screen.getAllByText("Available to this plan (hrs/wk)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("20.4").length).toBeGreaterThan(0);
    expect(screen.queryByText("61.2")).not.toBeInTheDocument();
    // Against the workspace's 61.2 the same load would have read 17%.
    expect(screen.getAllByText("50%").length).toBeGreaterThan(0);
  });

  // ---------------------------------------------------------------------
  // Pass-5 panel P1: a staff engineer the plan staffs, pays $4,984 of, and
  // names as the binding constraint was filed under "available, not
  // assigned by this plan" — because the projection read implementation
  // assignments only, and reviewers are never in them.
  // ---------------------------------------------------------------------
  const reviewerRow = {
    label: "Staff engineer (review rotation)",
    resourceType: "reviewer" as const,
    roleLevel: "staff" as const,
    availableHoursPerWeek: 32,
    assignedHoursPerWeek: 0,
    utilization: 0,
    flag: "under_utilized" as const,
  };

  it("P1: a reviewer assigned only through review chains counts as assigned", () => {
    render(
      <PeopleCapacitySection
        utilization={[engineerRow, reviewerRow]}
        projection={
          new Map([
            ["Mid-level engineers", { buildHoursPerWeek: 5.39, reviewHoursPerWeek: 0 }],
            [
              "Staff engineer (review rotation)",
              { buildHoursPerWeek: 0, reviewHoursPerWeek: 2.9966 },
            ],
          ])
        }
        planGoal="Payments platform"
        reviewBudget={new Map([["Staff engineer (review rotation)", 3.2]])}
      />,
    );
    // In the table, with the review hours shown — at the SAME precision the
    // review-rotation line and the plan summary use, so one quantity never
    // renders as "2.86" here and "2.9" a line below.
    expect(screen.getAllByText("Reviewing on this plan (hrs/wk)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("3").length).toBeGreaterThan(0);
    expect(screen.queryByText("3.0")).not.toBeInTheDocument();
    // ...and NOT filed as unassigned.
    expect(
      screen.queryByText(/Staff engineer \(review rotation\) — 32 hrs\/wk available/),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Available, not assigned by this plan")).not.toBeInTheDocument();
  });

  it("P1: states the reviewer's load against the review rotation, not only total hours", () => {
    render(
      <PeopleCapacitySection
        utilization={[reviewerRow]}
        projection={
          new Map([
            [
              "Staff engineer (review rotation)",
              { buildHoursPerWeek: 0, reviewHoursPerWeek: 2.9966 },
            ],
          ])
        }
        planGoal="Payments platform"
        reviewBudget={new Map([["Staff engineer (review rotation)", 3.2]])}
      />,
    );
    // 9% of a working week and 94% of the review rotation: only the second
    // number explains why this person is the plan's bottleneck.
    expect(
      screen.getByText(
        "Staff engineer (review rotation): 3 review h/wk of their 3.2 h/wk dedicated review budget — 94% of that budget",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText("9%").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Reviews come out of the declared review rotation/),
    ).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  // ---------------------------------------------------------------------
  // Pass-7 P1. The SAME reviewer carried two percentages — the table's
  // projected utilization and their share of the review budget — with
  // nothing on the page saying they were different quantities, so "49%" and
  // "8%" read as one number reported twice (evaluator panel).
  // ---------------------------------------------------------------------
  it("P1: names the denominator of each percentage so the two cannot be read as one", () => {
    render(
      <PeopleCapacitySection
        utilization={[reviewerRow]}
        projection={
          new Map([
            [
              "Staff engineer (review rotation)",
              { buildHoursPerWeek: 0, reviewHoursPerWeek: 2.9966 },
            ],
          ])
        }
        planGoal="Payments platform"
        reviewBudget={new Map([["Staff engineer (review rotation)", 3.2]])}
      />,
    );
    // The table column says which whole its percentage is a share of...
    expect(
      screen.getAllByText("Projected share of their working week").length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText("Projected utilization")).not.toBeInTheDocument();
    // ...the review line says which whole ITS percentage is a share of...
    expect(screen.getByText(/94% of that budget/)).toBeInTheDocument();
    // ...and one sentence states that both are true of the same person.
    expect(
      screen.getByText(/Both are true of the same person, which is why the review figure runs far higher\./),
    ).toBeInTheDocument();
  });

  // ---------------------------------------------------------------------
  // Pass-7 P1. A version's DECLARED aggregate is not a per-person budget.
  // Dividing it back out printed "10.3 review h/wk of their 200 h/wk
  // dedicated review budget" for a person whose whole working week is 32
  // h/wk (evaluator panel).
  // ---------------------------------------------------------------------
  it("P1: states a declared aggregate against the whole rotation, never per person", () => {
    render(
      <PeopleCapacitySection
        utilization={[reviewerRow]}
        projection={
          new Map([
            [
              "Staff engineer (review rotation)",
              { buildHoursPerWeek: 0, reviewHoursPerWeek: 10.3 },
            ],
          ])
        }
        planGoal="Payments platform"
        declaredReviewBudget={200}
      />,
    );
    const body = document.body.textContent ?? "";
    // No fabricated per-person budget anywhere.
    expect(body).not.toMatch(/their 200 h\/wk dedicated review budget/);
    expect(
      screen.getByText("Staff engineer (review rotation): 10.3 review h/wk on this plan"),
    ).toBeInTheDocument();
    // The comparison is made where the declared figure actually lives.
    expect(
      screen.getByText(
        /Together that is 10\.3 review h\/wk of the 200 h\/wk this analysis declares for the whole review rotation — 5% of that budget/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not say how it splits between people, so it is not stated per person/),
    ).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("flags a plan whose review load exceeds the DECLARED rotation total", () => {
    render(
      <PeopleCapacitySection
        utilization={[reviewerRow]}
        projection={
          new Map([
            ["Staff engineer (review rotation)", { buildHoursPerWeek: 0, reviewHoursPerWeek: 14 }],
          ])
        }
        planGoal="Payments platform"
        declaredReviewBudget={12}
      />,
    );
    expect(screen.getByText(/— over the declared review budget/)).toBeInTheDocument();
  });

  it("flags a reviewer whose projected review load exceeds their review budget", () => {
    render(
      <PeopleCapacitySection
        utilization={[reviewerRow]}
        projection={
          new Map([
            ["Staff engineer (review rotation)", { buildHoursPerWeek: 0, reviewHoursPerWeek: 4.8 }],
          ])
        }
        planGoal="Payments platform"
        reviewBudget={new Map([["Staff engineer (review rotation)", 3.2]])}
      />,
    );
    expect(screen.getByText(/— over the declared review budget/)).toBeInTheDocument();
  });
});

describe("ReviewHeadroomCard (BL-17: no twice-printed ceiling prose)", () => {
  const ceiling = {
    reviewHoursPerWeekAvailable: 3.2,
    reviewHoursPerWeekRequiredAtFullAi: 4.15,
    maxAiThroughputMultiplier: 0.77,
    bindingConstraint: "reviewer_capacity" as const,
    notes: [
      // The engine's current note (packages/core capacity.ts), verbatim.
      "Review capacity supports 77% of the proposed AI output, assuming the backlog's review load spreads evenly over 12 weeks: full agent execution needs 4.15 review h/wk on that assumption and the org sustains 3.2 (demand exceeds capacity by 0.95 h/wk). A shorter actual schedule concentrates the load and lowers the supported share. Agent-heavy plans remain schedulable — their timelines stretch to fit review capacity, and the added wait is inside the durations shown and measured against your deadline and budget targets. A plan is removed only by a hard constraint: company policy, staffing limits, or review capacity of zero, which no schedule can stretch to fit.",
    ],
  };

  it("leads with the plain decision statement and filters the engine restatement", () => {
    render(<ReviewHeadroomCard ceiling={ceiling} />);
    // Plain decision statement leads (rescue pass 2).
    expect(
      screen.getByText(
        /would need 4\.15 review h\/wk; the team sustains 3\.2\./,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/finished AI work waits for review/)).toBeInTheDocument();
    // The engine's restatement paragraph is not printed a second time.
    expect(screen.queryByText(/full agent execution needs/)).not.toBeInTheDocument();
  });

  it("states what a stretch actually costs: an overage against a target, not a rejection", () => {
    // Deadline and budget are TARGETS in this product — exceeding one is
    // disclosed, it does not remove the plan. The card used to promise
    // rejection "when a deadline, budget, or policy leaves no room for that
    // delay", contradicting the feasibility model the rest of the product
    // teaches (and, until the engine fix, the engine's own behavior).
    render(<ReviewHeadroomCard ceiling={ceiling} />);
    expect(
      screen.getByText(
        /the plan still stands — the overage is reported against that target/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /refused only by a hard limit: company policy, staffing limits, or no declared review time at all/,
      ),
    ).toBeInTheDocument();
    // The old promise is gone in both of its readings.
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/rejected only when a deadline/);
    expect(body).not.toMatch(/leaves no room for that delay/);
    expectNoInternalVocabulary();
  });

  it("P1: no internal vocabulary, and both quantities survive", () => {
    render(<ReviewHeadroomCard ceiling={ceiling} />);
    expect(screen.getByText("3.2")).toBeInTheDocument();
    expect(screen.getByText("4.15")).toBeInTheDocument();
    expect(screen.getByText("+0.95 hrs/wk")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Your reviewers can keep up with about 77% of that workspace-wide AI output\./,
      ),
    ).toBeInTheDocument();
    // What to do about it — the third leg of heading → meaning → action.
    expect(
      screen.getByText(
        /add dedicated review hours to the rotation or send less of the work to AI/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Binding constraint on that workspace-wide figure: review capacity/),
    ).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("P2: names its scope in the sentence AND in the label, in both states", () => {
    const { rerender } = render(
      <ReviewHeadroomCard ceiling={ceiling} scope="workspace" planProjected={false} />,
    );
    // The bare board says "No plan is being projected" elsewhere, so no
    // sentence here may say "this backlog".
    expect(
      screen.getByText("Workspace-wide (all synced work)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/If every AI-suitable item in this workspace went to AI/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/this backlog/i)).not.toBeInTheDocument();

    rerender(<ReviewHeadroomCard ceiling={ceiling} scope="workspace" planProjected />);
    expect(
      screen.getByText("Workspace-wide (all synced work) — not this plan"),
    ).toBeInTheDocument();
  });

  it("covers the headroom-to-spare case without claiming a share it cannot", () => {
    render(
      <ReviewHeadroomCard
        ceiling={{ ...ceiling, reviewHoursPerWeekAvailable: 8, maxAiThroughputMultiplier: 1.93 }}
      />,
    );
    expect(
      screen.getByText(/would need 4\.15 review h\/wk and the team sustains 8\./),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Your reviewers can keep up with all of that workspace-wide AI output."),
    ).toBeInTheDocument();
    expect(screen.getByText("None")).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  // -------------------------------------------------------------------
  // Pass-7 P1: the board and the plan page disagreed about whether review
  // capacity binds. The card's DENOMINATOR followed the version's declared
  // capacity while its NUMERATOR stayed the workspace-wide full-AI
  // hypothetical, so it compared 4.15 h/wk of hypothetical demand against
  // 12 h/wk declared, said "your reviewers can keep up with all of that AI
  // output" and "Binding constraint: ai suitable work volume" — on a page
  // whose plan summary named staff review as the main bottleneck.
  // -------------------------------------------------------------------
  const spareCeiling = {
    reviewHoursPerWeekAvailable: 12,
    reviewHoursPerWeekRequiredAtFullAi: 4.15,
    maxAiThroughputMultiplier: 2.89,
    bindingConstraint: "ai_suitable_work_volume" as const,
    notes: [],
  };

  it("P1: a reviewer-bound plan is reported as reviewer-bound, whatever the workspace figure says", () => {
    render(
      <ReviewHeadroomCard
        ceiling={spareCeiling}
        scope="workspace"
        planProjected
        planVerdict={{
          reviewerBound: true,
          demandPerWeek: 7.6,
          capacityPerWeek: 12,
          capacityDeclared: true,
          relief: {
            hoursPerWeek: 18.4,
            durationWeeks: 2.27,
            savedWeeks: 0.9,
            savedShare: 0.284,
            isMinimumForDeadline: true,
          },
          queuedItems: 2,
        }}
      />,
    );
    // The plan's verdict leads, in the plan's own scope...
    expect(screen.getByText("Scope: this plan")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Review capacity is what limits this plan — the same constraint the plan summary names as its main bottleneck.",
      ),
    ).toBeInTheDocument();
    // ...on the plan's own numerator and denominator...
    expect(
      screen.getByText(
        /Reviewing everything in it averages 7\.6 review h\/wk against the 12 h\/wk this analysis declares\./,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/2 items finish and then wait for a reviewer/)).toBeInTheDocument();
    // ...and the saving is quoted AT a named capacity, with that capacity's
    // own resulting duration beside it. A bare "would take about 1 week off
    // this plan" is unactionable: it never says how much review capacity buys
    // the week (and was measured against a figure the card never showed).
    expect(
      screen.getByText(
        /Raising it to 18\.4 review h\/wk — the least that meets the deadline — finishes this plan in about 2 weeks and 1 working day, about 1 week off it\./,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Time 18.4 review h/wk would save")).toBeInTheDocument();
    expect(screen.getByText("about 1 week")).toBeInTheDocument();
    // ...and the workspace-wide hypothetical stays, labeled as its own thing.
    expect(
      screen.getByText("Workspace-wide (all synced work) — not this plan"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Your reviewers can keep up with all of that workspace-wide AI output."),
    ).toBeInTheDocument();
    expect(screen.getByText("Workspace-wide demand over capacity")).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("P1: a plan review capacity does NOT bind says so, and says what a bigger rotation would not buy", () => {
    render(
      <ReviewHeadroomCard
        ceiling={spareCeiling}
        scope="workspace"
        planProjected
        planVerdict={{
          reviewerBound: false,
          demandPerWeek: 10.3,
          capacityPerWeek: 200,
          capacityDeclared: true,
          relief: {
            hoursPerWeek: 800,
            durationWeeks: 2.43,
            savedWeeks: 0.07,
            savedShare: 0.028,
            isMinimumForDeadline: false,
          },
          queuedItems: 0,
        }}
      />,
    );
    expect(screen.getByText("Review capacity does not limit this plan.")).toBeInTheDocument();
    expect(
      screen.getByText(/More review capacity would not make it finish materially sooner\./),
    ).toBeInTheDocument();
    // A saving that rounds away to less than a working day is "None", never
    // "about less than 1 working day" — and with nothing to save there is no
    // capacity to attribute it to, so the label stays generic rather than
    // naming a figure the card is not recommending.
    expect(screen.getByText("Time more review capacity would save")).toBeInTheDocument();
    expect(screen.getAllByText("None").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/about less than 1 working day/);
    expect(document.body.textContent).not.toMatch(/800 review h\/wk/);
    expectNoInternalVocabulary();
  });

  it("reports a real saving it cannot name a capacity for, instead of denying it", () => {
    // An analysis that declares NO review capacity has no figure to state
    // the scenario in — 4x of the workspace rotation need not be what the
    // engine scheduled. The saving is still measured and must still be
    // reported: dropping it would have the card say a larger rotation buys
    // nothing on a plan where it buys weeks.
    render(
      <ReviewHeadroomCard
        ceiling={spareCeiling}
        scope="workspace"
        planProjected
        planVerdict={{
          reviewerBound: true,
          demandPerWeek: 7.6,
          capacityPerWeek: 12,
          capacityDeclared: false,
          unnamedSavedWeeks: 0.9,
          queuedItems: 2,
        }}
      />,
    );
    expect(
      screen.getByText(
        /More review time would take about 1 week off this plan; declare a review capacity in Edit inputs and recompute to see the figure that buys it\./,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("about 1 week")).toBeInTheDocument();
    // ...and it never claims a rotation would not help.
    expect(document.body.textContent).not.toContain(
      "A larger review rotation would not shorten this plan",
    );
    // No capacity is invented to attach it to.
    expect(document.body.textContent).not.toMatch(/Time [\d.]+ review h\/wk would save/i);
    expectNoInternalVocabulary();
  });

  it("P3: the ceiling's other enum value reads as a sentence, not a token", () => {
    render(<ReviewHeadroomCard ceiling={spareCeiling} scope="workspace" planProjected />);
    expect(document.body.textContent).not.toMatch(/ai suitable work volume/i);
    expect(
      screen.getByText(
        /Binding constraint on that workspace-wide figure: how much of the work is a fit for AI, not review capacity/,
      ),
    ).toBeInTheDocument();
  });

  it("stays a pure workspace card when no plan is being projected", () => {
    render(<ReviewHeadroomCard ceiling={ceiling} scope="workspace" planProjected={false} />);
    expect(screen.queryByText("Scope: this plan")).not.toBeInTheDocument();
    expect(screen.queryByText(/limits this plan/)).not.toBeInTheDocument();
  });
});

describe("planReviewBottleneckLine (pass-7 P1: one verdict, both surfaces)", () => {
  const relief = {
    hoursPerWeek: 18.4,
    durationWeeks: 2.27,
    savedWeeks: 0.9,
    savedShare: 0.284,
    isMinimumForDeadline: true,
  };
  const verdict = {
    reviewerBound: true,
    demandPerWeek: 7.6,
    capacityPerWeek: 12,
    capacityDeclared: true,
    relief,
    queuedItems: 2,
  };

  it("lists review capacity for a reviewer-bound plan, naming the capacity the saving belongs to", () => {
    expect(planReviewBottleneckLine(verdict)).toBe(
      "Review capacity (this plan): reviewing this plan's work is what sets its schedule — at 18.4 review h/wk (the least that meets the deadline) it finishes in about 2 weeks and 1 working day, about 1 week sooner.",
    );
  });

  it("says the 4x point is a measurement, not a requirement, when that is what it is", () => {
    // The same line for a plan with no reachable deadline minimum: the
    // capacity is still named, and it is labeled as what it is — the point
    // the engine measured — never as the amount the plan needs.
    expect(
      planReviewBottleneckLine({
        ...verdict,
        relief: { ...relief, hoursPerWeek: 48, isMinimumForDeadline: false },
      }),
    ).toBe(
      "Review capacity (this plan): reviewing this plan's work is what sets its schedule — at 48 review h/wk (four times what this plan is scheduled at) it finishes in about 2 weeks and 1 working day, about 1 week sooner.",
    );
  });

  it("says nothing when review capacity does not bind the plan", () => {
    expect(planReviewBottleneckLine({ ...verdict, reviewerBound: false })).toBeNull();
  });

  it("omits an immaterial saving rather than printing a fraction of a day", () => {
    // ...and with no saving to quote, no capacity is named either: the line
    // must not recommend a figure it is not attributing anything to.
    expect(
      planReviewBottleneckLine({ ...verdict, relief: { ...relief, savedWeeks: 0.07 } }),
    ).toBe("Review capacity (this plan): reviewing this plan's work is what sets its schedule.");
  });

  it("omits the capacity entirely when the payload names no scenario", () => {
    const { relief: _relief, ...withoutRelief } = verdict;
    expect(planReviewBottleneckLine(withoutRelief)).toBe(
      "Review capacity (this plan): reviewing this plan's work is what sets its schedule.",
    );
  });

  it("still reports a saving it cannot name a capacity for, with how to name it", () => {
    const { relief: _relief, ...withoutRelief } = verdict;
    expect(planReviewBottleneckLine({ ...withoutRelief, unnamedSavedWeeks: 0.9 })).toBe(
      "Review capacity (this plan): reviewing this plan's work is what sets its schedule — more review time would finish it about 1 week sooner, and declaring a review capacity in Edit inputs is what names the figure that buys it.",
    );
  });
});

describe("BottleneckList (pass-7 P1: the plan's constraint is listed too)", () => {
  it("leads with the plan's own bottleneck, then the workspace report's", () => {
    render(
      <BottleneckList
        bottlenecks={[
          {
            kind: "mentor_capacity" as const,
            message: "Mentor capacity supports at most 1 intern.",
            bindingConstraint: "mentor hours per week",
          },
        ]}
        planLines={["Review capacity (this plan): reviewing this plan's work is what sets its schedule."]}
      />,
    );
    expect(
      screen.getByText(
        "Review capacity (this plan): reviewing this plan's work is what sets its schedule.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mentoring: Mentor capacity supports at most 1 intern."),
    ).toBeInTheDocument();
    expect(screen.queryByText("No bottlenecks")).not.toBeInTheDocument();
  });

  it("still shows the empty state when nothing binds at all", () => {
    render(<BottleneckList bottlenecks={[]} />);
    expect(screen.getByText("No bottlenecks")).toBeInTheDocument();
  });
});

describe("AiAssistedWorkPanel (P1 vocabulary + P2 unit contradiction)", () => {
  const ceiling = {
    reviewHoursPerWeekAvailable: 3.2,
    reviewHoursPerWeekRequiredAtFullAi: 4.15,
    maxAiThroughputMultiplier: 0.77,
    bindingConstraint: "reviewer_capacity" as const,
    notes: [],
  };

  it("bare board: plain wording, scope label, no dangling backlog", () => {
    render(<AiAssistedWorkPanel ceiling={ceiling} plan={null} />);
    expect(
      screen.getByText("Workspace-wide (all synced work)"),
    ).toBeInTheDocument();
    // The pass-2 point survives: agents parallelize but create review load.
    expect(screen.getByText(/not employee hours/i)).toBeInTheDocument();
    expect(screen.getByText(/agents work in parallel/i)).toBeInTheDocument();
    expect(screen.queryByText(/this backlog/i)).not.toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("a reduced-scope plan says what its counts exclude, including deferred security work", () => {
    // "Work items with an AI share — 4 of 4" on a 70%-scope plan, with no
    // mention that 2 of 6 submitted items (one of them the security item)
    // had been deferred out of the plan entirely (evaluator panel).
    const base = plan();
    const reduced = plan({
      scopePct: 0.7,
      packets: [
        { ...base.packets[0], id: "w1" },
        { ...base.packets[0], id: "w2" },
      ],
      assignments: [
        { ...base.assignments[0], packetId: "w1", share: 1, executionMode: "ai_generation" },
        { ...base.assignments[0], packetId: "w2", share: 1, executionMode: "ai_generation" },
      ],
      deferredPacketIds: ["w3", "w4"],
      reviewChains: {},
      policyReroutedPacketIds: [],
    });

    render(
      <AiAssistedWorkPanel
        ceiling={ceiling}
        plan={reduced}
        itemTitles={{ w3: "Auth hardening", w4: "Customer docs" }}
        securityItemIds={new Set(["w3"])}
      />,
    );
    // The denominator stays the plan's — and it now says what it excludes.
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Counts below cover the 2 work items this plan delivers\. 2 of 4 submitted items are deferred out of it and appear nowhere on this board: Auth hardening, Customer docs\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/That includes security-labeled work \(Auth hardening\)/),
    ).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("P3: one deferred item agrees in number with both its noun and its verbs", () => {
    // "1 of 6 submitted item is deferred out of it and appear nowhere on
    // this board" — the noun followed the wrong number and the second verb
    // followed neither (evaluator panel).
    const base = plan();
    const reduced = plan({
      packets: [
        { ...base.packets[0], id: "w1" },
        { ...base.packets[0], id: "w2" },
      ],
      assignments: [
        { ...base.assignments[0], packetId: "w1", share: 1, executionMode: "ai_generation" },
      ],
      deferredPacketIds: ["w3"],
      reviewChains: {},
      policyReroutedPacketIds: [],
    });
    render(
      <AiAssistedWorkPanel ceiling={ceiling} plan={reduced} itemTitles={{ w3: "Customer docs" }} />,
    );
    expect(
      screen.getByText(
        /1 of 3 submitted items is deferred out of it and appears nowhere on this board: Customer docs\./,
      ),
    ).toBeInTheDocument();
  });

  it("a full-scope plan makes no deferred claim at all", () => {
    render(<AiAssistedWorkPanel ceiling={ceiling} plan={plan({ deferredPacketIds: [] })} />);
    expect(screen.queryByText(/deferred out of it/)).not.toBeInTheDocument();
  });

  it("projected plan: labels AI hours as human-equivalent SIZE and separates agent run time", () => {
    // Two AI-executed work items sized 40 + 17.6 = 57.6 human-equivalent
    // hours, on the real contract shape.
    const base = plan();
    const aiPlan = plan({
      durationWeeks: { optimistic: 3, expected: 4, pessimistic: 6 },
      packets: [
        { ...base.packets[0], id: "w1", effortHours: { optimistic: 20, expected: 40, pessimistic: 60 } },
        { ...base.packets[0], id: "w2", effortHours: { optimistic: 10, expected: 17.6, pessimistic: 25 } },
      ],
      assignments: [
        { ...base.assignments[0], packetId: "w1", share: 1, executionMode: "ai_generation" },
        { ...base.assignments[0], packetId: "w2", share: 1, executionMode: "ai_generation" },
      ],
      reviewChains: {},
      policyReroutedPacketIds: [],
    });

    render(<AiAssistedWorkPanel ceiling={ceiling} plan={aiPlan} />);

    // The figure is the human-equivalent SIZE of the AI-assigned work.
    expect(
      screen.getByText("Size of the AI-assigned work (hrs, human-equivalent)"),
    ).toBeInTheDocument();
    expect(screen.getByText("57.6")).toBeInTheDocument();
    expect(
      screen.getByText(
        /How long this work would take people — not employee hours anyone books, and not how long agents run\./,
      ),
    ).toBeInTheDocument();
    // ...and one short sentence distinguishing it from the agent operating
    // time the analysis page reports. Deliberately makes no claim about
    // either NUMBER, so it stays true if the engine changes them.
    expect(
      screen.getByText(
        /the analysis page reports the time agents spend running, which is a different measure and will not match this number/,
      ),
    ).toBeInTheDocument();
    // "packets" is gone from the item counter.
    expect(screen.getByText("Work items with an AI share")).toBeInTheDocument();
    expect(screen.getAllByText("2 of 2").length).toBeGreaterThan(0);
    expectNoInternalVocabulary();
  });

  // -------------------------------------------------------------------
  // Pass-5 panel P1. The board reported "HUMAN-OWNED PER POLICY 0 — No
  // items required policy rerouting" for a plan whose timeline carries
  // "SECURITY-SENSITIVE WORK — HUMAN-OWNED, STAFF REVIEW REQUIRED". The
  // engine semantics are deliberate (a REROUTE is recorded only where AI
  // would otherwise have executed the item), so the board must report
  // both quantities instead of only the one that reads as a denial.
  // -------------------------------------------------------------------
  function mixedPlan(overrides: Partial<PublicExecutionPlan> = {}): PublicExecutionPlan {
    const base = plan();
    return plan({
      durationWeeks: { optimistic: 8, expected: 11.88, pessimistic: 18 },
      packets: [
        { ...base.packets[0], id: "ITEM-1", securitySensitivity: "none", effortHours: { optimistic: 80, expected: 120, pessimistic: 160 } },
        { ...base.packets[0], id: "ITEM-3", securitySensitivity: "medium", effortHours: { optimistic: 40, expected: 64, pessimistic: 90 } },
      ],
      assignments: [
        { packetId: "ITEM-1", resourceRef: base.resources[0].ref, share: 1, executionMode: "ai_generation" },
        { packetId: "ITEM-3", resourceRef: base.resources[0].ref, share: 1, executionMode: "human" },
      ],
      reviewChains: {
        "ITEM-1": [
          { resourceRef: base.resources[0].ref, hours: { optimistic: 15, expected: 29.2, pessimistic: 40 }, kind: "code_review" },
        ],
        "ITEM-3": [
          { resourceRef: base.resources[0].ref, hours: { optimistic: 3, expected: 6.4, pessimistic: 9 }, kind: "code_review" },
        ],
      },
      policyReroutedPacketIds: [],
      ...overrides,
    });
  }

  const itemTitles = {
    "ITEM-1": "Payments API integration with the new processor",
    "ITEM-3": "Role-based access control and audit logging",
  };

  it("P1: reports human-owned items AND how many policy took from AI", () => {
    render(
      <AiAssistedWorkPanel ceiling={ceiling} plan={mixedPlan()} itemTitles={itemTitles} />,
    );

    expect(screen.getByText("Work items people build")).toBeInTheDocument();
    // 1 AI item and 1 human item out of 2 — both cards read "1 of 2".
    expect(screen.getAllByText("1 of 2")).toHaveLength(2);
    expect(screen.getByText("Of those, taken from AI by policy")).toBeInTheDocument();
    expect(screen.getByText("0 of 1")).toBeInTheDocument();

    // The bare denial is gone, and the reason is on screen instead.
    expect(screen.queryByText("No items required policy rerouting.")).not.toBeInTheDocument();
    expect(screen.queryByText("Human-owned per policy")).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /None of them were taken from AI by company policy: that count records only items AI would otherwise have built/,
      ),
    ).toBeInTheDocument();
    // Security-sensitive human-owned work is named, so the board and the
    // timeline badge tell the same story.
    expect(
      screen.getAllByText(/Role-based access control and audit logging/).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText(/security-sensitive — that work stays with engineers/),
    ).toBeInTheDocument();
    expectNoInternalVocabulary();
  });

  it("keeps naming the rerouted items when policy DID take work from AI", () => {
    render(
      <AiAssistedWorkPanel
        ceiling={ceiling}
        plan={mixedPlan({ policyReroutedPacketIds: ["ITEM-3"] })}
        itemTitles={itemTitles}
      />,
    );
    expect(screen.getByText("1 of 1")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Security-sensitive work kept with engineers: Role-based access control and audit logging\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/1 of them was taken from AI by company policy/),
    ).toBeInTheDocument();
  });

  it("says plainly when every item has an AI share, with no policy card", () => {
    const allAi = mixedPlan({
      assignments: [
        { packetId: "ITEM-1", resourceRef: plan().resources[0].ref, share: 1, executionMode: "ai_generation" },
        { packetId: "ITEM-3", resourceRef: plan().resources[0].ref, share: 1, executionMode: "ai_generation" },
      ],
    });
    render(<AiAssistedWorkPanel ceiling={ceiling} plan={allAi} itemTitles={itemTitles} />);
    expect(screen.getByText("0 of 2")).toBeInTheDocument();
    expect(screen.queryByText("Of those, taken from AI by policy")).not.toBeInTheDocument();
    expect(
      screen.getByText(/Every item in this plan has an AI share/),
    ).toBeInTheDocument();
  });

  it("P1: review demand is the plan's WHOLE review load, at the plan summary's precision", () => {
    render(
      <AiAssistedWorkPanel ceiling={ceiling} plan={mixedPlan()} itemTitles={itemTitles} />,
    );
    // (29.2 + 6.4) / 11.88 = 2.9966… → "3", exactly what the plan summary
    // prints as "~3 h/week". The AI-only slice (29.2 / 11.88 = 2.46) is
    // still reported, but named as a slice so it cannot be read as the
    // same quantity.
    expect(
      screen.getByText("Review demand this plan creates (hrs/wk)"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("3").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /the same figure the plan summary reports as its review load\. Of it, 2\.5 h\/wk comes from reviewing AI-built items\./,
      ),
    ).toBeInTheDocument();
  });
});
