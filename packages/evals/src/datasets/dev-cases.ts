/**
 * DEVELOPMENT CASES — hand-authored, synthetic, versioned.
 *
 * These are the engine's named workbench scenarios: each exercises one
 * decision-relevant regime (deadline-bound, budget-bound, no-AI org,
 * intern pod, security-heavy, contention, no-viable-plan, degenerate
 * inputs). They are used by the invariant/monotonicity/golden suites and
 * may be inspected freely while developing — they are NOT holdout data.
 *
 * All numbers are synthetic. Nothing here is a real customer backlog or a
 * real historical outcome.
 */
import type { ResourceProfile, Triplet } from "@cba/contracts";
import type { PolicyContext, ScenarioInputs, WorkPacket } from "@cba/core";

export const DEV_CASES_VERSION = "1.0.0";

function triplet(expected: number, spread = 1.4): Triplet {
  return {
    optimistic: Math.round((expected / spread) * 100) / 100,
    expected,
    pessimistic: Math.round(expected * spread * 100) / 100,
  };
}

export function packet(
  id: string,
  effortExpected: number,
  overrides: Partial<WorkPacket> = {},
): WorkPacket {
  return {
    id,
    taskRefs: [id],
    category: "feature",
    effortHours: triplet(effortExpected),
    aiSuitability: 0.5,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
    ...overrides,
  };
}

export function engineerProfile(overrides: Partial<ResourceProfile> = {}): ResourceProfile {
  return {
    label: "Senior engineers",
    type: "engineer",
    level: "senior",
    headcount: 4,
    availabilityPct: 0.8,
    allocationPct: 0.2,
    maxConcurrency: 2,
    hourlyCostUsd: triplet(110, 1.2),
    skills: ["typescript", "api"],
    reviewHoursPerWeek: 6,
    mentorHoursPerWeek: 4,
    ...overrides,
  };
}

export function aiProfile(overrides: Partial<ResourceProfile> = {}): ResourceProfile {
  return {
    label: "AI agents",
    type: "ai_agent",
    level: "na",
    headcount: 4,
    availabilityPct: 1,
    allocationPct: 0,
    maxConcurrency: 4,
    skills: [],
    aiModel: { id: "anthropic/claude-sonnet-5", capabilityTags: [], reliability: 0.9 },
    ...overrides,
  };
}

export function internProfile(overrides: Partial<ResourceProfile> = {}): ResourceProfile {
  return {
    label: "Interns",
    type: "intern",
    level: "junior",
    headcount: 2,
    availabilityPct: 1,
    allocationPct: 0,
    maxConcurrency: 1,
    hourlyCostUsd: triplet(25, 1.2),
    skills: ["typescript"],
    ...overrides,
  };
}

export function contractorProfile(overrides: Partial<ResourceProfile> = {}): ResourceProfile {
  return {
    label: "Contractors",
    type: "contractor",
    level: "mid",
    headcount: 3,
    availabilityPct: 1,
    allocationPct: 0,
    maxConcurrency: 2,
    hourlyCostUsd: triplet(140, 1.15),
    skills: ["typescript"],
    ...overrides,
  };
}

export const DEFAULT_AI_PRICING = { inputPer1M: 3, outputPer1M: 15 };

export function policyContext(overrides: Partial<PolicyContext> = {}): PolicyContext {
  return {
    riskTolerance: "medium",
    allowAiOnSecuritySensitive: false,
    budgetUsd: null,
    deadlineWeeks: null,
    mentorHoursPerWeekAvailable: 12.8,
    reviewerHoursPerWeekAvailable: 19.2,
    maxSupportedInterns: 3,
    prohibitedDataDetected: false,
    ...overrides,
  };
}

function mixedBacklog(): WorkPacket[] {
  return [
    packet("p1", 120, { aiSuitability: 0.8 }),
    packet("p2", 200, { aiSuitability: 0.6, dependencies: ["p1"] }),
    packet("p3", 80, { aiSuitability: 0.3, category: "refactor" }),
    packet("p4", 160, { aiSuitability: 0.7, dependencies: ["p2"] }),
    packet("p5", 60, { aiSuitability: 0.1, securitySensitivity: "medium", category: "auth" }),
    packet("p6", 140, { aiSuitability: 0.9 }),
    packet("p7", 100, { aiSuitability: 0.4, dependencies: ["p3"] }),
    packet("p8", 90, { aiSuitability: 0.55, blastRadius: "low" }),
  ];
}

export interface DevCase {
  name: string;
  /** What regime this case exists to exercise. */
  covers: string;
  inputs: ScenarioInputs;
}

export function devCases(): DevCase[] {
  const standardProfiles = [
    engineerProfile(),
    engineerProfile({ label: "Mid engineers", level: "mid", headcount: 6, hourlyCostUsd: triplet(85, 1.2), reviewHoursPerWeek: 0, mentorHoursPerWeek: 0 }),
    aiProfile(),
    internProfile(),
    contractorProfile(),
  ];

  return [
    {
      name: "hybrid_org_baseline",
      covers: "the standard mixed org with every template applicable; no binding policy",
      inputs: {
        packets: mixedBacklog(),
        profiles: standardProfiles,
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext(),
      },
    },
    {
      name: "deadline_bound",
      covers: "a deadline that some templates miss — DEADLINE_EXCEEDED paths and the deadline-risk framing",
      inputs: {
        packets: mixedBacklog(),
        profiles: standardProfiles,
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext({ deadlineWeeks: 16 }),
      },
    },
    {
      name: "budget_bound",
      covers: "a budget cap that rejects expensive templates — BUDGET_EXCEEDED paths",
      inputs: {
        packets: mixedBacklog(),
        profiles: standardProfiles,
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext({ budgetUsd: 90_000 }),
      },
    },
    {
      name: "no_ai_org",
      covers: "no ai_agent profile: AI templates must be inapplicable, not rejected",
      inputs: {
        packets: mixedBacklog(),
        profiles: [engineerProfile(), internProfile(), contractorProfile()],
        aiPricing: null,
        policy: policyContext(),
      },
    },
    {
      name: "intern_pod",
      covers: "intern-suitable work with mentor capacity; intern gates and ramp factors",
      inputs: {
        packets: [
          packet("i1", 60, { aiSuitability: 0.2, requiredSkills: ["typescript"] }),
          packet("i2", 80, { aiSuitability: 0.2, requiredSkills: ["typescript"] }),
          packet("i3", 90, { aiSuitability: 0.3, requiredSkills: ["typescript"] }),
          packet("i4", 120, { aiSuitability: 0.4 }),
        ],
        profiles: [engineerProfile(), internProfile(), aiProfile()],
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext(),
      },
    },
    {
      name: "security_heavy",
      covers: "mostly security-sensitive work with AI disallowed on it — sensitive packets are policy-rerouted to humans (plan-engine-v3); the eligible remainder still goes to AI",
      inputs: {
        packets: [
          packet("s1", 100, { aiSuitability: 0.8, securitySensitivity: "high", category: "auth" }),
          packet("s2", 120, { aiSuitability: 0.7, securitySensitivity: "medium", category: "auth" }),
          packet("s3", 90, { aiSuitability: 0.6, securitySensitivity: "medium" }),
          packet("s4", 60, { aiSuitability: 0.5 }),
        ],
        profiles: [engineerProfile(), aiProfile()],
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext({ allowAiOnSecuritySensitive: false }),
      },
    },
    {
      name: "no_viable_plan",
      covers:
        "impossible deadline + budget TARGETS: plans survive as disclosed near-feasible candidates (plan-engine-v2 ladder), never a dead end",
      inputs: {
        packets: mixedBacklog(),
        profiles: standardProfiles,
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext({ deadlineWeeks: 1, budgetUsd: 1_000 }),
      },
    },
    {
      name: "single_packet",
      covers: "degenerate one-packet backlog",
      inputs: {
        packets: [packet("only", 40, { aiSuitability: 0.6 })],
        profiles: [engineerProfile(), aiProfile()],
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext(),
      },
    },
    {
      name: "deep_chain",
      covers: "a strict 10-packet dependency chain: no parallelism to exploit",
      inputs: {
        packets: Array.from({ length: 10 }, (_, i) =>
          packet(`c${i + 1}`, 50, {
            aiSuitability: 0.5,
            dependencies: i === 0 ? [] : [`c${i}`],
          }),
        ),
        profiles: [engineerProfile(), aiProfile()],
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext(),
      },
    },
    {
      name: "wide_contention",
      covers: "12 independent packets on a small team: resource waits, reviewer-bound warnings",
      inputs: {
        packets: Array.from({ length: 12 }, (_, i) =>
          packet(`w${i + 1}`, 80, { aiSuitability: 0.7 }),
        ),
        profiles: [
          engineerProfile({ headcount: 1, reviewHoursPerWeek: 4 }),
          aiProfile({ headcount: 4 }),
        ],
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext({ reviewerHoursPerWeekAvailable: 3.2 }),
      },
    },
    {
      name: "no_reviewer_org",
      covers: "no profile can review: AI templates inapplicable (they require a reviewer)",
      inputs: {
        packets: mixedBacklog(),
        profiles: [
          engineerProfile({ reviewHoursPerWeek: 0, mentorHoursPerWeek: 0 }),
          aiProfile(),
        ],
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext({ reviewerHoursPerWeekAvailable: 0, mentorHoursPerWeekAvailable: 0 }),
      },
    },
    {
      name: "empty_backlog",
      covers: "no packets at all",
      inputs: {
        packets: [],
        profiles: standardProfiles,
        aiPricing: DEFAULT_AI_PRICING,
        policy: policyContext(),
      },
    },
  ];
}
