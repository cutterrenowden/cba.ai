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
  /** One scannable line: why this plan lands where it does. */
  oneLiner: string;
  /** Delivery result, short ("Dec 12 (±9 days)", "Feb — stretched"). */
  delivery: string;
  /** Expected cost, short ("$3.9M expected"). */
  costShort: string;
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
  /** 320 sustained / 560 needed, rounded: the canonical % framing (BL-08). */
  supportsPercentOfProposedAiOutput: 57,
  ceilingVsCurrentOutput: "1.4x",
  utilizationAtRecommendedPlan: 0.96,
};

/**
 * Canonical absorption-ceiling definition sentence (audit BL-08). This
 * exact sentence appears word-for-word on the marketing home page and on
 * /sample-analysis, and must match the client capacity board so the
 * flagship concept reads identically on every surface.
 */
export const ABSORPTION_CEILING_DEFINITION =
  "The absorption ceiling is the share of proposed AI output your review capacity can sustain.";

/** Opening copy for the sample page (illustrative label stays secondary). */
export const SAMPLE_INTRO = {
  title: "Can the roadmap still land?",
  subtitle: "120 engineers. Flat headcount. AI budget doubled. Deadline: Dec 19.",
};

/** The single insight the result leads with (canonical form per BL-08). */
export const SAMPLE_INSIGHT = {
  headline: "Review capacity supports 57% of proposed AI output.",
  subline:
    "320 review h/wk sustained vs 560 needed — senior review, not agent speed, is the bottleneck.",
};

/** Stage labels for the sample walkthrough's staged loading animation. */
export const SAMPLE_STAGES = [
  {
    id: "backlog",
    label: "Reading the backlog",
    detail: "54 epics across 9 teams, imported from the issue tracker.",
  },
  {
    id: "profiling",
    label: "Profiling tasks and dependencies",
    detail: "AI suitability, review intensity, skills, and the dependency graph.",
  },
  {
    id: "capacity",
    label: "Computing review capacity",
    detail: "Senior review hours per week vs. the review load each plan creates.",
  },
  {
    id: "scenarios",
    label: "Generating staffing scenarios",
    detail: "Human, AI-agent, and contractor mixes over the same backlog.",
  },
  {
    id: "constraints",
    label: "Testing deadline, budget and policy constraints",
    detail: "Every plan is kept — infeasible ones carry their exact reason.",
  },
  {
    id: "ranking",
    label: "Ranking feasible plans",
    detail: "Cost, delivery, and risk on the Pareto front.",
  },
] as const;

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "ai_heavy",
    label: "AI-heavy",
    status: "rejected",
    rejectionCode: "REVIEWER_CAPACITY_EXCEEDED",
    rejectionReason:
      "Review capacity supports 57% of this plan's agent output (~560 senior review h/wk needed, 320 sustained). Stretched to fit review capacity, expected delivery lands in February — past the Dec 19 deadline — so the plan is rejected. Without the deadline it would stay schedulable, just slower.",
    oneLiner: "Reviewer-bound: stretches past the Dec 19 deadline.",
    delivery: "Feb — stretched",
    costShort: "$3.4M expected",
    costUsd: { optimistic: 2_950_000, expected: 3_400_000, pessimistic: 4_300_000 },
    durationWeeks: { optimistic: 11, expected: 14, pessimistic: 19 },
    composition: [
      "Agent usage uncapped across all initiatives",
      "No dedicated review rotation",
    ],
    bindingConstraint: "Senior review capacity",
    notes: [
      "Timeline is reviewer-bound, not effort-bound: the queue in front of senior reviewers — not agent speed — sets the delivery date.",
    ],
  },
  {
    id: "engineer_only",
    // Canonical family name (audit 09v-n4): matches
    // packages/contracts/src/scenario-names.ts ("engineer_only" →
    // "Engineer-led") so marketing and product name the family identically.
    label: "Engineer-led",
    status: "rejected",
    rejectionCode: "DEADLINE_EXCEEDED",
    rejectionReason:
      "Expected completion Jan 30 misses the Dec 19 deadline with headcount flat.",
    oneLiner: "Misses the deadline under flat headcount.",
    delivery: "Jan 30",
    costShort: "$5.6M expected",
    costUsd: { optimistic: 4_900_000, expected: 5_600_000, pessimistic: 6_800_000 },
    durationWeeks: { optimistic: 16, expected: 19, pessimistic: 24 },
    composition: ["No agent labor", "All 54 epics staffed by existing teams"],
    bindingConstraint: "Engineering effort",
    notes: ["Feasible on quality, infeasible on the date without hiring."],
  },
  {
    id: "balanced_hybrid",
    label: "Balanced hybrid",
    status: "recommended",
    oneLiner:
      "Staffs the review rotation, caps agents at the ceiling, keeps security work human, ships one initiative at 70% scope.",
    delivery: "Dec 12 (±9 days)",
    costShort: "$3.9M expected",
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
      "Expected delivery Dec 12 (±9 days) — $412k under the AI-heavy plan's realistic cost once rework and review overtime are counted.",
    ],
  },
  {
    id: "contractor_boost",
    label: "Contractor boost",
    status: "feasible",
    oneLiner: "Buys back the scope cut with 2 contract reviewers for ~$610k more.",
    delivery: "Dec 5",
    costShort: "$4.5M expected",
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
    // Names the on-page "Engineer-led" card (audit 09v-n4): the old
    // "Engineer-heavy plan" existed nowhere on the page.
    flipsTo: "Engineer-led plan becomes the recommendation",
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
    "Not as budgeted: review capacity supports 57% of proposed AI output. The recommended plan lands Dec 12 and costs $412k less than the naive plan's realistic cost.",
};
