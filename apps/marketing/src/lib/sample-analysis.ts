/**
 * Static, illustrative data for the public sample analysis.
 *
 * Every number here is fixed sample data shaped like the product's real
 * output (ranked staffing scenarios with optimistic/expected/pessimistic
 * ranges, structured policy rejections with named binding constraints, and
 * the absorption ceiling). In the product, all of these values are computed
 * deterministically by the planning engine from imported company context
 * and backlog — never by a language model and never hardcoded.
 *
 * This module intentionally has no dependency on the planning engine so the
 * marketing site cannot drift into implying it runs live analyses. All
 * workspaces, issues, and organizations below are fictional and labeled
 * synthetic.
 */

export type Triplet = {
  optimistic: number;
  expected: number;
  pessimistic: number;
};

export type ScenarioStatus = "recommended" | "feasible" | "rejected";

/** One Jira-shaped backlog line shown while the sample "reads" the backlog. */
export type SampleTicket = {
  key: string;
  title: string;
  source: string;
};

/** One ranked staffing scenario row in the sample result. */
export type SampleScenarioRow = {
  /** Engine template id, e.g. "balanced_hybrid" (canonical family ids). */
  id: string;
  /** Canonical family display name (matches the product's vocabulary). */
  label: string;
  status: ScenarioStatus;
  /** Structured rejection code, present only when status === "rejected". */
  rejectionCode?:
    | "REVIEWER_CAPACITY_EXCEEDED"
    | "DEADLINE_EXCEEDED"
    | "BUDGET_EXCEEDED"
    | "AI_ON_SECURITY_SENSITIVE";
  /** Expected cost, short ("$3.9M expected"). */
  costShort: string;
  /** Delivery result, short ("Dec 12 (±9 days)", "Feb — stretched"). */
  delivery: string;
  costUsd: Triplet;
  durationWeeks: Triplet;
  /** One scannable line: why this plan lands where it does. */
  oneLiner: string;
  bindingConstraint: string;
};

/** One profiling readout shown while the sample "assesses" the workspace. */
export type ProfileSignal = {
  id: string;
  label: string;
};

/** The absorption-ceiling readout for a workspace. */
export type CeilingInsight = {
  /** Short label for what binds the plan ("Reviewer-bound"). */
  bindingLabel: string;
  /** Share (0–100) of proposed AI output review capacity can sustain. */
  supportsPercent: number;
  /** Caption to the right of the ceiling bar. */
  caption: string;
};

export type SampleResult = {
  /** H1 of the result stage ("Balanced hybrid — lands Dec 12"). */
  recommendedLabel: string | null;
  /** Template id of the recommended row, or null when nothing is viable. */
  recommendedId: string | null;
  /** One-sentence explanation of why the recommendation holds. */
  rationale: string;
  /** The three headline stats, in display order. */
  stats: { label: string; value: string }[];
  signals: ProfileSignal[];
  ceiling: CeilingInsight;
  rows: SampleScenarioRow[];
};

/** A synthetic Jira workspace the visitor can plan. */
export type SampleWorkspace = {
  id: string;
  /** The picker card (workspace name + one-line situation). */
  ticket: SampleTicket;
  /** Five backlog lines shown during the scan stage. */
  backlogPreview: SampleTicket[];
  /** Index into backlogPreview where the scan highlight settles. */
  constraintIndex: number;
  result: SampleResult;
};

/**
 * Canonical absorption-ceiling definition sentence. This exact sentence
 * appears word-for-word on the marketing home page and on /sample-analysis,
 * and must match the client capacity board so the flagship concept reads
 * identically on every surface.
 */
export const ABSORPTION_CEILING_DEFINITION =
  "The absorption ceiling is the share of proposed AI output your review capacity can sustain.";

/** The fictional organization the home-page proof card plans for. */
export const SAMPLE_ORG = {
  name: "Meridian Systems (fictional)",
  engineers: 120,
  backlogEpics: 54,
  mandate:
    "Flat headcount, AI-agent budget doubled, same roadmap plus two new initiatives.",
  deadline: "Dec 19",
};

/**
 * The absorption ceiling for the flagship sample: how much AI-agent output
 * the org can actually merge, given senior review capacity. This is the
 * number the naive plan ignores and the recommended plan is built around.
 */
export const SAMPLE_ABSORPTION = {
  reviewHoursPerWeekAvailable: 320,
  reviewHoursPerWeekRequiredByAiHeavy: 560,
  /** 320 sustained / 560 needed, rounded: the canonical % framing. */
  supportsPercentOfProposedAiOutput: 57,
  utilizationAtRecommendedPlan: 0.96,
};

/** One-line summary used by the landing page proof card. */
export const SAMPLE_HEADLINE = {
  question:
    "We froze hiring and doubled the AI budget. Does the roadmap still land?",
  answer:
    "Not as budgeted: review capacity supports 57% of proposed AI output. The recommended plan lands Dec 12 and costs $412k less than the naive plan's realistic cost.",
};

const MERIDIAN_ROWS: SampleScenarioRow[] = [
  {
    id: "balanced_hybrid",
    label: "Balanced hybrid",
    status: "recommended",
    costShort: "$3.9M expected",
    delivery: "Dec 12 (±9 days)",
    costUsd: { optimistic: 3_400_000, expected: 3_900_000, pessimistic: 4_600_000 },
    durationWeeks: { optimistic: 12, expected: 13, pessimistic: 15 },
    oneLiner:
      "Staffs the review rotation, caps agents at the ceiling, keeps security work human, ships one initiative at 70% scope.",
    bindingConstraint: "Review capacity at 96% utilization",
  },
  {
    id: "contractor_boost",
    label: "Contractor boost",
    status: "feasible",
    costShort: "$4.5M expected",
    delivery: "Dec 5",
    costUsd: { optimistic: 3_900_000, expected: 4_500_000, pessimistic: 5_300_000 },
    durationWeeks: { optimistic: 11, expected: 12, pessimistic: 14 },
    oneLiner:
      "Buys back the scope cut with 2 contract reviewers for ~$610k more.",
    bindingConstraint: "Budget",
  },
  {
    id: "ai_heavy",
    label: "AI-heavy",
    status: "rejected",
    rejectionCode: "REVIEWER_CAPACITY_EXCEEDED",
    costShort: "$3.4M budgeted ($4.3M realistic)",
    delivery: "Feb — stretched",
    costUsd: { optimistic: 2_950_000, expected: 3_400_000, pessimistic: 4_300_000 },
    durationWeeks: { optimistic: 11, expected: 14, pessimistic: 19 },
    oneLiner:
      "Reviewer-bound: stretched to fit review capacity, it lands in February — past the Dec 19 deadline.",
    bindingConstraint: "Senior review capacity",
  },
  {
    id: "engineer_only",
    label: "Engineer-led",
    status: "rejected",
    rejectionCode: "DEADLINE_EXCEEDED",
    costShort: "$5.6M expected",
    delivery: "Jan 30",
    costUsd: { optimistic: 4_900_000, expected: 5_600_000, pessimistic: 6_800_000 },
    durationWeeks: { optimistic: 16, expected: 19, pessimistic: 24 },
    oneLiner: "Misses the Dec 19 deadline with headcount flat.",
    bindingConstraint: "Engineering effort",
  },
];

export const SAMPLE_WORKSPACES: SampleWorkspace[] = [
  {
    id: "meridian-q4",
    ticket: {
      key: "SYN-MERIDIAN",
      title: "Meridian Systems — Q4 plan",
      source:
        "120 engineers · 54 epics · headcount flat · AI budget doubled · deadline Dec 19 · fictional",
    },
    backlogPreview: [
      {
        key: "MER-PLAT-31",
        title: "Payments platform re-architecture",
        source: "Epic · 12 items · blocks 2 initiatives",
      },
      {
        key: "MER-DATA-64",
        title: "Realtime analytics pipeline",
        source: "Epic · 9 items · deepest review load in the backlog",
      },
      {
        key: "MER-SEC-12",
        title: "Customer-data export controls",
        source: "Epic · security-sensitive · human-only per AI-usage policy",
      },
      {
        key: "MER-MOB-08",
        title: "Mobile checkout revamp",
        source: "Epic · 7 items · high AI suitability",
      },
      {
        key: "MER-INT-22",
        title: "Internal tooling migration",
        source: "Epic · 5 items · low blast radius",
      },
    ],
    constraintIndex: 1,
    result: {
      recommendedLabel: "Balanced hybrid — lands Dec 12",
      recommendedId: "balanced_hybrid",
      rationale:
        "Review capacity supports 57% of proposed AI output (320 review h/wk sustained vs 560 needed), so the plan is built around the ceiling: a staffed review rotation, capped agent usage, security work kept human, and one initiative at 70% scope.",
      stats: [
        { label: "Expected cost", value: "$3.9M" },
        { label: "Lands", value: "Dec 12 (±9d)" },
        { label: "Binding constraint", value: "Review capacity" },
      ],
      signals: [
        { id: "normalize", label: "54 epics normalized; dependency graph mapped" },
        { id: "suitability", label: "AI suitability high on 31 of 54 epics" },
        {
          id: "review-load",
          label: "Proposed agent output needs 560 senior-review h/wk; 320 sustained",
        },
        {
          id: "policy",
          label: "2 security-sensitive initiatives held human-only per policy",
        },
      ],
      ceiling: {
        bindingLabel: "Reviewer-bound",
        supportsPercent: 57,
        caption: "57% of proposed AI output absorbable",
      },
      rows: MERIDIAN_ROWS,
    },
  },
  {
    id: "serrano-migration",
    ticket: {
      key: "SYN-SERRANO",
      title: "Serrano Retail — legacy migration",
      source:
        "60 engineers · 38 epics · budget capped at $2.1M · no hard deadline · fictional",
    },
    backlogPreview: [
      {
        key: "SER-MIG-04",
        title: "Order-service extraction from monolith",
        source: "Epic · 11 items · long dependency chain",
      },
      {
        key: "SER-MIG-17",
        title: "Inventory schema migration",
        source: "Epic · 8 items · high AI suitability, mechanical",
      },
      {
        key: "SER-OPS-09",
        title: "Cutover runbooks and rollback drills",
        source: "Epic · 4 items · human judgment heavy",
      },
      {
        key: "SER-QA-21",
        title: "Parity test harness for migrated flows",
        source: "Epic · 6 items · agent-friendly, review-light",
      },
      {
        key: "SER-FIN-02",
        title: "Billing reconciliation backfill",
        source: "Epic · accuracy-critical · elevated review intensity",
      },
    ],
    constraintIndex: 4,
    result: {
      recommendedLabel: "Balanced hybrid — $1.9M, under the cap",
      recommendedId: "balanced_hybrid",
      rationale:
        "With no hard deadline the budget cap binds instead: the hybrid mix lands inside the $2.1M cap by putting agents on the mechanical migration work and keeping accuracy-critical reconciliation with engineers.",
      stats: [
        { label: "Expected cost", value: "$1.9M" },
        { label: "Lands", value: "May 22 (±2 wk)" },
        { label: "Binding constraint", value: "Budget cap" },
      ],
      signals: [
        { id: "normalize", label: "38 epics normalized; dependency graph mapped" },
        { id: "suitability", label: "AI suitability high on 22 of 38 epics" },
        {
          id: "budget",
          label: "Budget cap $2.1M; engineer-led mix prices at $2.6M",
        },
        {
          id: "review-load",
          label: "Review load fits: 180 review h/wk needed vs 210 sustained",
        },
      ],
      ceiling: {
        bindingLabel: "Budget-bound",
        supportsPercent: 86,
        caption: "86% of proposed AI output absorbable",
      },
      rows: [
        {
          id: "balanced_hybrid",
          label: "Balanced hybrid",
          status: "recommended",
          costShort: "$1.9M expected",
          delivery: "May 22 (±2 wk)",
          costUsd: {
            optimistic: 1_650_000,
            expected: 1_900_000,
            pessimistic: 2_080_000,
          },
          durationWeeks: { optimistic: 16, expected: 18, pessimistic: 21 },
          oneLiner:
            "Agents take the mechanical migration and parity tests; engineers keep reconciliation and cutover judgment.",
          bindingConstraint: "Budget cap",
        },
        {
          id: "ai_heavy",
          label: "AI-heavy",
          status: "feasible",
          costShort: "$1.7M expected",
          delivery: "Jun 12 (±3 wk)",
          costUsd: {
            optimistic: 1_400_000,
            expected: 1_700_000,
            pessimistic: 2_050_000,
          },
          durationWeeks: { optimistic: 17, expected: 21, pessimistic: 26 },
          oneLiner:
            "Cheapest on paper, but the widest range: rework risk concentrates on the accuracy-critical backfill.",
          bindingConstraint: "Review capacity",
        },
        {
          id: "engineer_only",
          label: "Engineer-led",
          status: "rejected",
          rejectionCode: "BUDGET_EXCEEDED",
          costShort: "$2.6M expected",
          delivery: "Jul 3",
          costUsd: {
            optimistic: 2_300_000,
            expected: 2_600_000,
            pessimistic: 3_000_000,
          },
          durationWeeks: { optimistic: 20, expected: 23, pessimistic: 27 },
          oneLiner: "Exceeds the $2.1M budget cap by roughly $500k.",
          bindingConstraint: "Budget",
        },
        {
          id: "contractor_boost",
          label: "Contractor boost",
          status: "rejected",
          rejectionCode: "BUDGET_EXCEEDED",
          costShort: "$2.4M expected",
          delivery: "Jun 5",
          costUsd: {
            optimistic: 2_100_000,
            expected: 2_400_000,
            pessimistic: 2_800_000,
          },
          durationWeeks: { optimistic: 15, expected: 17, pessimistic: 20 },
          oneLiner: "Faster, but contractor rates push it past the cap.",
          bindingConstraint: "Budget",
        },
      ],
    },
  },
  {
    id: "helios-compliance",
    ticket: {
      key: "SYN-HELIOS",
      title: "Helios Health — compliance quarter",
      source:
        "45 engineers · 26 epics · most work security-sensitive · audit date fixed · fictional",
    },
    backlogPreview: [
      {
        key: "HEL-SEC-03",
        title: "PHI access-control overhaul",
        source: "Epic · security-sensitive · human-only per AI-usage policy",
      },
      {
        key: "HEL-SEC-11",
        title: "Audit-trail completeness for clinical events",
        source: "Epic · security-sensitive · human-only per AI-usage policy",
      },
      {
        key: "HEL-DOC-07",
        title: "Compliance evidence collection",
        source: "Epic · 6 items · agent-assist allowed with review",
      },
      {
        key: "HEL-PLAT-19",
        title: "Consent-service API versioning",
        source: "Epic · security-sensitive · human-only per AI-usage policy",
      },
      {
        key: "HEL-INT-15",
        title: "Internal dashboard refresh",
        source: "Epic · 4 items · low blast radius",
      },
    ],
    constraintIndex: 0,
    result: {
      recommendedLabel: "Engineer-led — the policy-clean plan",
      recommendedId: "engineer_only",
      rationale:
        "The org's AI-usage policy keeps agents off security-sensitive work, which is most of this quarter. Agent-heavy mixes are rejected by policy, not preference — the engineer-led plan is the one that clears every gate before the audit date.",
      stats: [
        { label: "Expected cost", value: "$1.4M" },
        { label: "Lands", value: "Sep 18 (±1 wk)" },
        { label: "Binding constraint", value: "AI-usage policy" },
      ],
      signals: [
        { id: "normalize", label: "26 epics normalized; dependency graph mapped" },
        {
          id: "policy",
          label: "19 of 26 epics security-sensitive — human-only per policy",
        },
        { id: "suitability", label: "AI suitability high on 5 of 26 epics" },
        {
          id: "review-load",
          label: "Remaining agent-eligible work fits well under review capacity",
        },
      ],
      ceiling: {
        bindingLabel: "Policy-bound",
        supportsPercent: 27,
        caption: "27% of the backlog is agent-eligible under policy",
      },
      rows: [
        {
          id: "engineer_only",
          label: "Engineer-led",
          status: "recommended",
          costShort: "$1.4M expected",
          delivery: "Sep 18 (±1 wk)",
          costUsd: {
            optimistic: 1_250_000,
            expected: 1_400_000,
            pessimistic: 1_600_000,
          },
          durationWeeks: { optimistic: 10, expected: 11, pessimistic: 13 },
          oneLiner:
            "Clears every policy gate; agents assist only on the evidence-collection epic.",
          bindingConstraint: "Engineering effort",
        },
        {
          id: "balanced_hybrid",
          label: "Balanced hybrid",
          status: "feasible",
          costShort: "$1.35M expected",
          delivery: "Sep 11 (±1 wk)",
          costUsd: {
            optimistic: 1_200_000,
            expected: 1_350_000,
            pessimistic: 1_550_000,
          },
          durationWeeks: { optimistic: 9, expected: 10, pessimistic: 12 },
          oneLiner:
            "Marginally cheaper, but leans on the small agent-eligible slice; the gain is within the noise band.",
          bindingConstraint: "AI-usage policy",
        },
        {
          id: "ai_heavy",
          label: "AI-heavy",
          status: "rejected",
          rejectionCode: "AI_ON_SECURITY_SENSITIVE",
          costShort: "$1.1M budgeted",
          delivery: "n/a",
          costUsd: {
            optimistic: 950_000,
            expected: 1_100_000,
            pessimistic: 1_400_000,
          },
          durationWeeks: { optimistic: 8, expected: 9, pessimistic: 12 },
          oneLiner:
            "Puts agents on PHI-adjacent work — rejected by the AI-usage policy, with the violating items named.",
          bindingConstraint: "AI-usage policy",
        },
        {
          id: "intern_friendly",
          label: "Intern pod",
          status: "rejected",
          rejectionCode: "AI_ON_SECURITY_SENSITIVE",
          costShort: "$1.2M expected",
          delivery: "n/a",
          costUsd: {
            optimistic: 1_050_000,
            expected: 1_200_000,
            pessimistic: 1_450_000,
          },
          durationWeeks: { optimistic: 11, expected: 12, pessimistic: 15 },
          oneLiner:
            "Interns and agents both gated off security-sensitive items; not enough eligible work remains.",
          bindingConstraint: "AI-usage policy",
        },
      ],
    },
  },
];

/** Look up a workspace's precomputed sample result. */
export function runSampleAnalysis(workspaceId: string): SampleResult {
  const workspace =
    SAMPLE_WORKSPACES.find((candidate) => candidate.id === workspaceId) ??
    SAMPLE_WORKSPACES[0];
  return workspace.result;
}
