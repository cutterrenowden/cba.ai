/**
 * The scheduling half of the AI operating model: a plan may not promise a
 * completion date its own AI staffing cannot deliver.
 *
 * THE DEFECT (adversarial engine/FinOps reviewer, reproduced on the rendered
 * app). On a 335-hour backlog, once declared review capacity stopped being
 * the binding constraint — 10 h/week and up — the schedule compressed onto
 * an AI lane scheduled at 40 human-equivalent effort-hours per agent-week,
 * as though a coding agent were a full-time engineer. The page then said
 * both of these things at once:
 *
 *   "Completion: about 2 weeks and 1 working day — within the 60-week deadline."
 *   "Schedule check: the plan's 11 elapsed working days hold 352 agent
 *    operating hours at this staffing (4 agents × 8 active hours × 11
 *    working days), fewer than the 670 the AI work needs."
 *
 * THE FIX, and what it deliberately does NOT touch. Agent-hours stay
 * work-bound (`aiEffortHours × agentHoursPerEffortHour`) so the token bill
 * cannot follow the calendar in either direction — that invariance is pinned
 * by declared-review-capacity.test.ts and the S37/S38 matrix rows. What
 * changed is the SCHEDULE: an AI resource now executes at the rate its
 * staffing can sustain (`agents × activeHoursPerDay × 5 ÷
 * agentHoursPerEffortHour` effort-hours per week), so the plan lengthens to
 * a date the agents can actually hit. Cost does not move with it.
 */
import type { ResourceProfile } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { DEFAULT_AI_USAGE_BENCHMARKS } from "./ai-usage";
import type { PolicyContext } from "./policy";
import { generateScenarios, withDeclaredReviewCapacity, type ScenarioInputs } from "./scenario";
import {
  aiExecutionCapacityFrom,
  aiWeeklyEffortCapacity,
  computeTimeline,
  effectiveAgents,
  WORKING_DAYS_PER_WEEK,
} from "./timeline";
import type { WorkPacket } from "./types";

const seniors: ResourceProfile = {
  label: "Senior engineers", type: "engineer", level: "senior", headcount: 1,
  availabilityPct: 0.8, allocationPct: 0.2, maxConcurrency: 2,
  hourlyCostUsd: { optimistic: 95, expected: 110, pessimistic: 130 },
  skills: ["typescript"], mentorHoursPerWeek: 4, reviewHoursPerWeek: 4,
};

const aiAgents: ResourceProfile = {
  label: "Coding agents", type: "ai_agent", level: "na", headcount: 4,
  availabilityPct: 1, allocationPct: 0, maxConcurrency: 4, skills: [],
  aiModel: { id: "anthropic/claude-sonnet-4.5", capabilityTags: ["coding"], reliability: 0.9 },
};

/** The evaluator's backlog: eight items, 335 expected hours in total. */
const HOURS = [60, 55, 50, 45, 40, 35, 30, 20];
const TOTAL_HOURS = HOURS.reduce((sum, h) => sum + h, 0);

function packet(id: string, hours: number): WorkPacket {
  return {
    id, taskRefs: [id], category: "backend",
    effortHours: { optimistic: hours * 0.7, expected: hours, pessimistic: hours * 1.5 },
    aiSuitability: 0.8, requiredSkills: [], securitySensitivity: "none",
    dependencies: [],
  };
}

const policy: PolicyContext = {
  riskTolerance: "medium",
  allowAiOnSecuritySensitive: false,
  budgetUsd: null,
  // Deliberately roomy: the question here is whether the plan promises a
  // date its agents can hit, not whether it meets a target.
  deadlineWeeks: 60,
  mentorHoursPerWeekAvailable: 3.2,
  reviewerHoursPerWeekAvailable: 3.2,
  reviewCapacityDeclared: true,
  maxSupportedInterns: 0,
  prohibitedDataDetected: false,
};

function inputs(overrides: Partial<ScenarioInputs> = {}): ScenarioInputs {
  return {
    packets: HOURS.map((hours, index) => packet(`W${index + 1}`, hours)),
    profiles: [seniors, aiAgents],
    aiPricing: { inputPer1M: 3, outputPer1M: 15 },
    policy,
    ...overrides,
  };
}

/** Declared review capacities spanning "binding" to "nowhere near binding". */
const CAPACITIES = [3.2, 10, 20, 40, 80, 200];

function setAt(declared: number) {
  return generateScenarios(withDeclaredReviewCapacity(inputs(), declared));
}

function aiCandidates(set: ReturnType<typeof generateScenarios>) {
  return set.candidates.filter((candidate) => candidate.aiUsage !== undefined);
}

describe("a plan never promises a date its AI staffing cannot deliver", () => {
  it("the backlog is the reported one: 335 expected hours", () => {
    expect(TOTAL_HOURS).toBe(335);
  });

  it("no plan reports a completion date AND an over-capacity schedule for it", () => {
    let checked = 0;
    for (const declared of CAPACITIES) {
      for (const candidate of aiCandidates(setAt(declared))) {
        const workload = candidate.aiUsage!.workload;
        checked += 1;
        // The page prints `durationWeeks.expected` as the completion date
        // and `exceedsCalendarCapacity` as the feasibility read. Both true
        // at once is the defect: a promised date the staffing cannot make.
        expect(
          workload.exceedsCalendarCapacity,
          `${candidate.plan.id} at ${declared} declared review h/week promises ${candidate.timeline.durationWeeks.expected} weeks (${workload.workingDays} working days holding ${workload.calendarCapacityHours} agent-hours) for ${workload.agentHours} agent-hours of AI work`,
        ).toBe(false);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("the schedule instead lengthens to what the agents can deliver", () => {
    const capacity = aiExecutionCapacityFrom();
    for (const declared of CAPACITIES) {
      for (const candidate of aiCandidates(setAt(declared))) {
        const workload = candidate.aiUsage!.workload;
        const agents = effectiveAgents(
          candidate.plan.resources
            .filter((r) => r.profile.type === "ai_agent")
            .reduce((sum, r) => sum + r.quantity, 0),
          capacity,
        );
        // The floor the constraint imposes: the agent-hours the work needs,
        // run at this staffing, expressed in weeks.
        const floorWeeks =
          workload.agentHours /
          (agents * capacity.activeHoursPerDay * WORKING_DAYS_PER_WEEK);
        expect(
          candidate.timeline.durationWeeks.expected,
          `${candidate.plan.id} at ${declared} declared review h/week`,
        ).toBeGreaterThanOrEqual(floorWeeks - 0.011);
      }
    }
  });

  it("raising review capacity past the point it binds stops compressing the plan", () => {
    const durationOf = (declared: number) => {
      const plan = setAt(declared).candidates.find((c) => c.plan.id === "ai_heavy@1");
      return plan!.timeline.durationWeeks.expected;
    };
    // 670 agent-hours ÷ (4 agents × 8 h/day × 5 days) = 4.19 weeks: the
    // date the staffing can actually hit, and the floor the schedule now
    // rests on. Before the fix this kept compressing — to 11 working days
    // holding 352 agent-hours against 670 hours of work.
    const AGENT_FLOOR_WEEKS = 670 / (4 * 8 * WORKING_DAYS_PER_WEEK);
    expect(AGENT_FLOOR_WEEKS).toBeCloseTo(4.1875, 6);

    // Review capacity still binds at the fixture org's 3.2 h/week...
    expect(durationOf(10)).toBeLessThan(durationOf(3.2));
    // ...and past that, pouring on reviewers moves the date by hours, not
    // weeks: what is left above the floor is the last item's review tail.
    for (const declared of [10, 20, 40, 80, 200]) {
      expect(durationOf(declared), `${declared} declared review h/week`).toBeGreaterThanOrEqual(
        AGENT_FLOOR_WEEKS - 0.011,
      );
    }
    expect(durationOf(40) - durationOf(200)).toBeLessThan(0.1);
  });

  it("and the lengthening costs the AI estimate nothing: same tokens, same dollars", () => {
    const bands = ["optimistic", "expected", "pessimistic"] as const;
    const compressed = new Map(
      aiCandidates(setAt(10)).map((candidate) => [candidate.plan.id, candidate] as const),
    );
    let compared = 0;
    for (const candidate of aiCandidates(setAt(200))) {
      const other = compressed.get(candidate.plan.id);
      if (!other) continue;
      compared += 1;
      expect(candidate.aiUsage!.workload.agentHours).toBe(other.aiUsage!.workload.agentHours);
      for (const band of bands) {
        expect(candidate.aiUsage!.workload.totalTokens[band]).toBe(
          other.aiUsage!.workload.totalTokens[band],
        );
        expect(candidate.aiUsage!.cost.attributedTotal[band]).toBe(
          other.aiUsage!.cost.attributedTotal[band],
        );
        expect(candidate.cost.ai[band]).toBe(other.cost.ai[band]);
      }
    }
    expect(compared).toBeGreaterThan(0);
  });
});

describe("AI execution capacity", () => {
  it("an agent-week delivers active hours ÷ operating hours per effort-hour", () => {
    const capacity = aiExecutionCapacityFrom();
    // 4 agents × 8 h/day × 5 days = 160 operating hours ÷ 2 per effort-hour.
    expect(aiWeeklyEffortCapacity(4, capacity)).toBeCloseTo(80, 9);
    expect(aiWeeklyEffortCapacity(1, capacity)).toBeCloseTo(20, 9);
  });

  it("honors the benchmarks' concurrency ceiling, as the usage estimate does", () => {
    const capacity = aiExecutionCapacityFrom();
    expect(DEFAULT_AI_USAGE_BENCHMARKS.maxConcurrentAgents).toBe(4);
    expect(aiWeeklyEffortCapacity(9, capacity)).toBe(aiWeeklyEffortCapacity(4, capacity));
  });

  it("follows an overridden benchmark instead of a hard-coded agent week", () => {
    const capacity = aiExecutionCapacityFrom({
      ...DEFAULT_AI_USAGE_BENCHMARKS,
      activeHoursPerDay: 12,
      agentHoursPerEffortHour: { optimistic: 1, expected: 1.5, pessimistic: 3 },
    });
    // 2 agents × 12 h/day × 5 days = 120 operating hours ÷ 1.5.
    expect(aiWeeklyEffortCapacity(2, capacity)).toBeCloseTo(80, 9);
  });

  it("floors an AI item at the operating hour the estimate bills for it", () => {
    // Near-zero-effort AI items still occupy agents: the estimate floors
    // agent-hours at one per AI-assigned item, and a schedule that ignored
    // that floor would again promise a date the staffing cannot make.
    const tiny = Array.from({ length: 20 }, (_, index) => ({
      ...packet(`T${index + 1}`, 0.01),
      aiSuitability: 1,
    }));
    const result = computeTimeline({
      id: "p", templateId: "ai_heavy", label: "p", scopePct: 1,
      resources: [{ ref: "ai", profile: aiAgents, quantity: 1 }],
      packets: tiny,
      assignments: tiny.map((p) => ({
        packetId: p.id, resourceRef: "ai", share: 1, executionMode: "ai_generation" as const,
      })),
      reviewChains: Object.fromEntries(tiny.map((p) => [p.id, []])),
      mentorships: [],
    });
    // 20 items × 1 operating hour, one agent at 8 h/day × 5 days = 0.5wk —
    // where the raw effort (0.2h) would have scheduled in minutes.
    expect(result.durationWeeks.expected).toBeCloseTo(0.5, 9);
  });
});
