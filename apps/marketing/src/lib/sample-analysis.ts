/**
 * Static, illustrative data for the public sample analysis.
 *
 * Every number here is fixed sample data shaped like the product's real
 * output (scenario cards with optimistic/expected/pessimistic ranges,
 * policy rejections with named binding constraints, and sensitivity flip
 * points). In the product, all of these values are computed
 * deterministically by the planning engine from imported company context
 * and backlog — never by a language model and never hardcoded.
 *
 * This module intentionally has no dependency on the planning engine so the
 * marketing site cannot drift into implying it runs live analyses.
 */

export type Triplet = {
  optimistic: number;
  expected: number;
  pessimistic: number;
};

export type ScenarioStatus = "recommended" | "feasible" | "rejected";

export type SampleScenario = {
  id: string;
  label: string;
  status: ScenarioStatus;
  /** Structured rejection code, present only when status === "rejected". */
  rejectionCode?: "REVIEWER_CAPACITY_EXCEEDED" | "DEADLINE_EXCEEDED";
  rejectionReason?: string;
  costUsd: Triplet;
  durationWeeks: Triplet;
  composition: string[];
  bindingConstraint: string;
  notes: string[];
};

export type SensitivityFlip = {
  id: string;
  assumption: string;
  currentValue: string;
  flipsAt: string;
  flipsTo: string;
};

/** The fictional organization the sample plans for. */
export const SAMPLE_ORG = {
  name: "Meridian Systems (fictional)",
  engineers: 120,
  teams: 9,
  backlogEpics: 54,
  mandate:
    "Flat headcount, AI-agent budget doubled, same roadmap plus two new initiatives.",
  deadline: "Dec 19",
  aiBudgetUsd: 1_600_000,
};

/**
 * The absorption ceiling: how much AI-agent output the org can actually
 * merge, given senior review capacity. This is the number the naive plan
 * ignores and the recommended plan is built around.
 */
export const SAMPLE_ABSORPTION = {
  reviewHoursPerWeekAvailable: 320,
  reviewHoursPerWeekRequiredByAiHeavy: 560,
  ceilingVsCurrentOutput: "1.4x",
  utilizationAtRecommendedPlan: 0.96,
};

/** Stage labels for the sample walkthrough animation. */
export const SAMPLE_STAGES = [
  {
    id: "backlog",
    label: "Reading the backlog",
    detail: "54 epics across 9 teams, imported from the issue tracker.",
  },
  {
    id: "capacity",
    label: "Computing the absorption ceiling",
    detail:
      "Senior review hours per week vs. the review load each plan creates.",
  },
  {
    id: "scenarios",
    label: "Generating staffing scenarios",
    detail:
      "Human, AI-agent, and contractor mixes checked against budget, deadline, and policy.",
  },
] as const;

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "ai_heavy",
    label: "AI-heavy (the plan the budget assumes)",
    status: "rejected",
    rejectionCode: "REVIEWER_CAPACITY_EXCEEDED",
    rejectionReason:
      "Review capacity supports 57% of this plan's agent output (~560 senior review h/wk needed, 320 sustained). Stretched to fit review capacity, expected delivery lands in February - past the Dec 19 deadline - so the plan is rejected. Without the deadline it would stay schedulable, just slower.",
    costUsd: { optimistic: 2_950_000, expected: 3_400_000, pessimistic: 4_300_000 },
    durationWeeks: { optimistic: 11, expected: 14, pessimistic: 19 },
    composition: [
      "Agent usage uncapped across all initiatives",
      "No dedicated review rotation",
    ],
    bindingConstraint: "Senior review capacity",
    notes: [
      "Timeline is reviewer-bound, not effort-bound: the queue in front of senior reviewers - not agent speed - sets the delivery date.",
    ],
  },
  {
    id: "engineer_only",
    label: "Engineer-only (the plan last year would have used)",
    status: "rejected",
    rejectionCode: "DEADLINE_EXCEEDED",
    rejectionReason:
      "Expected completion Jan 30 misses the Dec 19 deadline with headcount flat.",
    costUsd: { optimistic: 4_900_000, expected: 5_600_000, pessimistic: 6_800_000 },
    durationWeeks: { optimistic: 16, expected: 19, pessimistic: 24 },
    composition: ["No agent labor", "All 54 epics staffed by existing teams"],
    bindingConstraint: "Engineering effort",
    notes: ["Feasible on quality, infeasible on the date without hiring."],
  },
  {
    id: "balanced_hybrid",
    label: "Balanced hybrid (recommended)",
    status: "recommended",
    costUsd: { optimistic: 3_400_000, expected: 3_900_000, pessimistic: 4_600_000 },
    durationWeeks: { optimistic: 12, expected: 13, pessimistic: 15 },
    composition: [
      "6 seniors move to a formal review rotation (-8% feature capacity)",
      "Agent usage capped at the measured absorption ceiling",
      "Two security-sensitive initiatives kept human-only per AI-usage policy",
      "One initiative shipped at 70% scope",
    ],
    bindingConstraint: "Review capacity at 96% utilization",
    notes: [
      "Expected delivery Dec 12 (+/- 9 days) — $412k under the AI-heavy plan's realistic cost once rework and review overtime are counted.",
    ],
  },
  {
    id: "contractor_boost",
    label: "Contractor boost",
    status: "feasible",
    costUsd: { optimistic: 3_900_000, expected: 4_500_000, pessimistic: 5_300_000 },
    durationWeeks: { optimistic: 11, expected: 12, pessimistic: 14 },
    composition: [
      "2 contract reviewers for 8 weeks",
      "Agent usage capped at the ceiling",
      "Full scope retained",
    ],
    bindingConstraint: "Budget",
    notes: [
      "Buys back the scope cut for ~$610k and adds onboarding and coordination risk.",
    ],
  },
];

export const SAMPLE_SENSITIVITY: SensitivityFlip[] = [
  {
    id: "agent_reliability",
    assumption: "Agent reliability (merged without major rework)",
    currentValue: "0.79 measured on recent work",
    flipsAt: "below 0.71",
    flipsTo: "Engineer-heavy plan becomes the recommendation",
  },
  {
    id: "reviewer_attrition",
    assumption: "Senior reviewer availability",
    currentValue: "6 in rotation",
    flipsAt: "losing 1 reviewer",
    flipsTo: "Contractor boost becomes the recommendation",
  },
];

/** One-line summary used by the landing page proof card. */
export const SAMPLE_HEADLINE = {
  question:
    "We froze hiring and doubled the AI budget. Does the roadmap still land?",
  answer:
    "Not as budgeted: review capacity caps agent output at 1.4x. This plan lands Dec 12 and costs $412k less.",
};
