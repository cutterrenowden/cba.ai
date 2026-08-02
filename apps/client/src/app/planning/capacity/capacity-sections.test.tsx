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
  InternPlanningCard,
  PeopleCapacitySection,
  ReviewHeadroomCard,
  ReviewerCapacityCard,
  aiResourceLine,
  bindingConstraintLabel,
  formatCapacityHours,
  mentorDerivationLine,
  reviewerDerivationLine,
  reviewerDistinctionLine,
} from "./capacity-sections";

afterEach(() => {
  document.body.innerHTML = "";
});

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
        projection={new Map([["Mid-level engineers", 30.6]])}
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
    const projection = new Map([["Mid-level engineers", 30.6]]);
    render(
      <PeopleCapacitySection
        utilization={[
          engineerRow,
          { ...engineerRow, label: "Senior engineers", roleLevel: "senior" as const, availableHoursPerWeek: 32 },
          aiRow,
        ]}
        projection={projection}
        planGoal="Portal rebuild"
      />,
    );
    expect(screen.getAllByText("People on the proposed plan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Projected on this plan (hrs/wk)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("50%").length).toBeGreaterThan(0);
    expect(screen.getByText(/Senior engineers — 32 hrs\/wk available/)).toBeInTheDocument();
    expect(screen.getByText(/not yet adopted/)).toBeInTheDocument();
  });
});

describe("ReviewHeadroomCard (BL-17: no twice-printed ceiling prose)", () => {
  const ceiling = {
    reviewHoursPerWeekAvailable: 3.2,
    reviewHoursPerWeekRequiredAtFullAi: 4.15,
    maxAiThroughputMultiplier: 0.77,
    bindingConstraint: "reviewer_capacity" as const,
    notes: [
      "Review capacity supports 77% of the proposed AI output: full agent execution of this backlog needs 4.15 review h/wk and the org sustains 3.2 (demand exceeds capacity by 0.95 h/wk). Agent-heavy plans remain schedulable — their timelines stretch to fit review capacity — and are only rejected when a deadline, budget, or policy makes that stretch infeasible.",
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
    expect(screen.queryByText(/full agent execution of this backlog needs/)).not.toBeInTheDocument();
  });

  it("P1: no internal vocabulary, and both quantities survive", () => {
    render(<ReviewHeadroomCard ceiling={ceiling} />);
    expect(screen.getByText("3.2")).toBeInTheDocument();
    expect(screen.getByText("4.15")).toBeInTheDocument();
    expect(screen.getByText("+0.95 hrs/wk")).toBeInTheDocument();
    expect(
      screen.getByText(/Your reviewers can keep up with about 77% of that AI output\./),
    ).toBeInTheDocument();
    // What to do about it — the third leg of heading → meaning → action.
    expect(
      screen.getByText(
        /add dedicated review hours to the rotation or send less of the work to AI/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Binding constraint: review capacity/)).toBeInTheDocument();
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
      screen.getByText("Your reviewers can keep up with all of that AI output."),
    ).toBeInTheDocument();
    expect(screen.getByText("None")).toBeInTheDocument();
    expectNoInternalVocabulary();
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
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
    expectNoInternalVocabulary();
  });
});
