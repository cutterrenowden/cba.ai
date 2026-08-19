/**
 * Deterministic capacity engine: utilization, mentor/reviewer bottlenecks,
 * intern suitability, and the supported-intern range.
 *
 * Outputs are role-level aggregates only. The model cannot express a
 * named-person ranking, and staffing outputs always require human review.
 */
import type { ResourceProfile, SensitivityLevel } from "@cba/contracts";

import { reviewFraction, type ExecutionPlanInput, type WorkPacket } from "./types";

export interface CapacityConfig {
  baseWeekHours: number;
  /** Mentor hours one intern consumes per week. */
  mentorHoursPerInternPerWeek: number;
  /** Interns need this many program-weeks of suitable work to be worthwhile. */
  minInternWeeks: number;
  internWeeklyHours: number;
  /** Interns take longer per effective hour while ramping. */
  internEffortMultiplier: number;
  /** Utilization flags. */
  overAllocatedAt: number;
  atRiskAt: number;
  underUtilizedAt: number;
  /** Review hours consumed per AI-generated packet (expected). */
  avgReviewHoursPerAiPacket: number;
}

export const DEFAULT_CAPACITY_CONFIG: CapacityConfig = {
  baseWeekHours: 40,
  mentorHoursPerInternPerWeek: 4,
  minInternWeeks: 4,
  internWeeklyHours: 40,
  internEffortMultiplier: 1.5,
  overAllocatedAt: 1.0,
  atRiskAt: 0.85,
  underUtilizedAt: 0.4,
  avgReviewHoursPerAiPacket: 3,
};

export type UtilizationFlag = "over_allocated" | "at_risk" | "healthy" | "under_utilized";

export interface ProfileUtilization {
  label: string;
  resourceType: string;
  roleLevel: string;
  availableHoursPerWeek: number;
  assignedHoursPerWeek: number;
  utilization: number;
  flag: UtilizationFlag;
}

export interface CapacityBottleneck {
  kind: "mentor_capacity" | "reviewer_capacity" | "resource_over_allocation";
  message: string;
  /** The constraint that binds, for "timeline is reviewer-bound" surfacing. */
  bindingConstraint: string;
}

export interface InternPlanning {
  mentorHoursPerWeekAvailable: number;
  supportedByMentorCapacity: number;
  internSuitableHours: number;
  supportedByWorkVolume: number;
  /** [min, max] recommended intern count; [0, 0] when not viable. */
  recommendedInternRange: [number, number];
  notes: string[];
}

/**
 * The absorption ceiling: how much AI-agent output the organization's
 * review capacity can actually merge. All inputs are deterministic
 * (profiles + packets); nothing here comes from a language model.
 */
export interface AbsorptionCeiling {
  /** Review hours/week the org can put toward reviewing agent output. */
  reviewHoursPerWeekAvailable: number;
  /**
   * Review hours/week that FULL agent execution of the current backlog's
   * AI-suitable share would demand (effort x aiSuitability x
   * reviewFraction, spread over the horizon).
   */
  reviewHoursPerWeekRequiredAtFullAi: number;
  /**
   * How many multiples of that full-AI review load the org can absorb.
   * < 1 means reviewer-bound: full agent throughput queues at review.
   * Null when the backlog has no AI-suitable work to absorb.
   */
  maxAiThroughputMultiplier: number | null;
  bindingConstraint: "reviewer_capacity" | "ai_suitable_work_volume";
  notes: string[];
}

export interface CapacityReport {
  utilization: ProfileUtilization[];
  bottlenecks: CapacityBottleneck[];
  internPlanning: InternPlanning;
  reviewer: {
    availableHoursPerWeek: number;
    requiredHoursPerWeek: number;
    maxAiPacketsPerWeek: number;
  };
  absorptionCeiling: AbsorptionCeiling;
  /** Always true: staffing outputs require human review. */
  requiresHumanReview: true;
}

/** Hours/week a profile can put toward new planned work. */
export function availableHoursPerWeek(profile: ResourceProfile, config = DEFAULT_CAPACITY_CONFIG): number {
  if (profile.type === "ai_agent") {
    return profile.headcount * config.baseWeekHours; // not availability-bound
  }
  return profile.headcount * config.baseWeekHours * profile.availabilityPct * (1 - profile.allocationPct);
}

/**
 * Review hours/week this profile contributes to the org's declared review
 * capacity. Single definition, used by the capacity report, by the
 * declared-capacity redistribution (scenario.ts), and by anything that must
 * compare the two — they drifted apart once already, and the drift is what
 * made a declared-capacity override inert on the schedule.
 */
export function declaredReviewHoursPerWeek(profile: ResourceProfile): number {
  return (profile.reviewHoursPerWeek ?? 0) * profile.headcount * profile.availabilityPct;
}

const SENSITIVITY_ORDER: SensitivityLevel[] = ["none", "low", "medium", "high"];

/**
 * Deterministic intern-suitability rubric. The LLM may propose a category;
 * this rubric has the final say.
 */
export function isInternSuitable(packet: WorkPacket, internSkills: string[]): boolean {
  if (SENSITIVITY_ORDER.indexOf(packet.securitySensitivity) >= SENSITIVITY_ORDER.indexOf("medium")) {
    return false;
  }
  if (packet.blastRadius === "high") return false;
  // Packets on which many others depend are critical-path risks for interns.
  const requiredSkillsCovered = packet.requiredSkills.every(
    (skill) => internSkills.length === 0 || internSkills.includes(skill),
  );
  return requiredSkillsCovered;
}

export interface CapacityInput {
  profiles: ResourceProfile[];
  /** Proposed load (may be empty for a standalone capacity report). */
  plans: ExecutionPlanInput[];
  /** Work to be planned (not yet assigned); counts toward intern-suitable volume. */
  packets?: WorkPacket[];
  /** Planning horizon used to convert plan effort into weekly load. */
  horizonWeeks: number;
}

export function computeCapacityReport(
  input: CapacityInput,
  config: CapacityConfig = DEFAULT_CAPACITY_CONFIG,
): CapacityReport {
  const { profiles, plans, horizonWeeks } = input;
  const bottlenecks: CapacityBottleneck[] = [];

  // --- Per-profile utilization from plan assignments ---
  const assignedByLabel = new Map<string, number>();
  for (const plan of plans) {
    const resourceByRef = new Map(plan.resources.map((r) => [r.ref, r]));
    for (const assignment of plan.assignments) {
      const resource = resourceByRef.get(assignment.resourceRef);
      if (!resource) continue;
      const packet = plan.packets.find((p) => p.id === assignment.packetId);
      if (!packet) continue;
      const ramp = resource.profile.type === "intern" ? config.internEffortMultiplier : 1;
      const hours = packet.effortHours.expected * assignment.share * ramp;
      assignedByLabel.set(
        resource.profile.label,
        (assignedByLabel.get(resource.profile.label) ?? 0) + hours,
      );
    }
  }

  const utilization: ProfileUtilization[] = profiles.map((profile) => {
    const available = availableHoursPerWeek(profile, config);
    const assignedPerWeek = (assignedByLabel.get(profile.label) ?? 0) / Math.max(1, horizonWeeks);
    const ratio = available > 0 ? assignedPerWeek / available : assignedPerWeek > 0 ? Infinity : 0;
    const flag: UtilizationFlag =
      ratio > config.overAllocatedAt
        ? "over_allocated"
        : ratio > config.atRiskAt
          ? "at_risk"
          : ratio < config.underUtilizedAt
            ? "under_utilized"
            : "healthy";
    if (flag === "over_allocated") {
      bottlenecks.push({
        kind: "resource_over_allocation",
        message: `${profile.label} is over-allocated (${Math.round(ratio * 100)}% of available hours).`,
        bindingConstraint: `${profile.label} availability`,
      });
    }
    return {
      label: profile.label,
      resourceType: profile.type,
      roleLevel: profile.level,
      availableHoursPerWeek: round2(available),
      assignedHoursPerWeek: round2(assignedPerWeek),
      utilization: Number.isFinite(ratio) ? round2(ratio) : 999,
      flag,
    };
  });

  // --- Mentor capacity and intern planning ---
  const mentorHoursAvailable = profiles.reduce(
    (sum, p) => sum + (p.mentorHoursPerWeek ?? 0) * p.headcount * p.availabilityPct,
    0,
  );
  const supportedByMentorCapacity = Math.floor(
    mentorHoursAvailable / config.mentorHoursPerInternPerWeek,
  );

  const internProfiles = profiles.filter((p) => p.type === "intern");
  const internSkills = internProfiles.flatMap((p) => p.skills);
  const allPackets = [...(input.packets ?? []), ...plans.flatMap((p) => p.packets)];
  const internSuitableHours = allPackets
    .filter((packet) => isInternSuitable(packet, internSkills))
    .reduce((sum, packet) => sum + packet.effortHours.expected, 0);

  // An intern is worthwhile if there is at least minInternWeeks of suitable
  // work for them (in effective, ramp-adjusted hours).
  const minUsefulHoursPerIntern =
    (config.internWeeklyHours * config.minInternWeeks) / config.internEffortMultiplier;
  const supportedByWorkVolume = Math.floor(internSuitableHours / Math.max(1, minUsefulHoursPerIntern));

  const maxInterns = Math.min(supportedByMentorCapacity, supportedByWorkVolume);
  const internNotes: string[] = [];
  if (supportedByMentorCapacity < supportedByWorkVolume) {
    internNotes.push("Mentor capacity is the binding constraint on intern count.");
    bottlenecks.push({
      kind: "mentor_capacity",
      message: `Mentor capacity supports at most ${supportedByMentorCapacity} ${supportedByMentorCapacity === 1 ? "intern" : "interns"}.`,
      bindingConstraint: "mentor hours per week",
    });
  } else if (supportedByWorkVolume < supportedByMentorCapacity) {
    internNotes.push("Available intern-suitable work volume is the binding constraint on intern count.");
  }

  const internPlanning: InternPlanning = {
    mentorHoursPerWeekAvailable: round2(mentorHoursAvailable),
    supportedByMentorCapacity,
    internSuitableHours: round2(internSuitableHours),
    supportedByWorkVolume,
    recommendedInternRange: maxInterns > 0 ? [1, maxInterns] : [0, 0],
    notes: internNotes,
  };

  // --- Reviewer capacity: AI throughput is review-bound ---
  const reviewerHoursAvailable = profiles.reduce(
    (sum, p) => sum + declaredReviewHoursPerWeek(p),
    0,
  );

  const absorptionCeiling = computeAbsorptionCeiling({
    reviewerHoursAvailable,
    packets: allPackets,
    horizonWeeks,
  });
  if (
    absorptionCeiling.maxAiThroughputMultiplier !== null &&
    absorptionCeiling.maxAiThroughputMultiplier < 1
  ) {
    bottlenecks.push({
      kind: "reviewer_capacity",
      message: `Review capacity supports ${Math.round(absorptionCeiling.maxAiThroughputMultiplier * 100)}% of the review load full agent execution of this backlog would create; agent output beyond that queues at review, extending timelines rather than blocking them.`,
      bindingConstraint: "reviewer hours per week",
    });
  }
  const aiPackets = plans.flatMap((plan) =>
    plan.packets.filter((packet) =>
      plan.assignments.some((a) => a.packetId === packet.id && a.executionMode === "ai_generation"),
    ),
  );
  const requiredReviewPerWeek =
    (aiPackets.length * config.avgReviewHoursPerAiPacket) / Math.max(1, horizonWeeks);
  const maxAiPacketsPerWeek =
    config.avgReviewHoursPerAiPacket > 0
      ? Math.floor(reviewerHoursAvailable / config.avgReviewHoursPerAiPacket)
      : 0;

  if (requiredReviewPerWeek > reviewerHoursAvailable) {
    bottlenecks.push({
      kind: "reviewer_capacity",
      message: `AI-generated work needs ${round2(requiredReviewPerWeek)} review h/wk but only ${round2(reviewerHoursAvailable)} are available; throughput is reviewer-bound.`,
      bindingConstraint: "reviewer hours per week",
    });
  }

  return {
    utilization,
    bottlenecks,
    internPlanning,
    reviewer: {
      availableHoursPerWeek: round2(reviewerHoursAvailable),
      requiredHoursPerWeek: round2(requiredReviewPerWeek),
      maxAiPacketsPerWeek,
    },
    absorptionCeiling,
    requiresHumanReview: true,
  };
}

/**
 * Deterministic absorption-ceiling calculation. Pure: profiles' review
 * hours vs. the review load the backlog's AI-suitable share would create
 * if agents executed all of it.
 */
export function computeAbsorptionCeiling(args: {
  reviewerHoursAvailable: number;
  packets: WorkPacket[];
  horizonWeeks: number;
}): AbsorptionCeiling {
  const { reviewerHoursAvailable, packets, horizonWeeks } = args;

  const fullAiReviewHours = packets.reduce(
    (sum, packet) =>
      sum + packet.effortHours.expected * packet.aiSuitability * reviewFraction(packet),
    0,
  );
  const requiredPerWeek = fullAiReviewHours / Math.max(1, horizonWeeks);

  if (requiredPerWeek <= 0) {
    return {
      reviewHoursPerWeekAvailable: round2(reviewerHoursAvailable),
      reviewHoursPerWeekRequiredAtFullAi: 0,
      maxAiThroughputMultiplier: null,
      bindingConstraint: "ai_suitable_work_volume",
      notes: ["No AI-suitable work in the current backlog; the ceiling does not bind."],
    };
  }

  const multiplier = reviewerHoursAvailable / requiredPerWeek;
  const reviewerBound = multiplier < 1;
  const shortfall = round2(Math.max(0, requiredPerWeek - reviewerHoursAvailable));
  return {
    reviewHoursPerWeekAvailable: round2(reviewerHoursAvailable),
    reviewHoursPerWeekRequiredAtFullAi: round2(requiredPerWeek),
    maxAiThroughputMultiplier: round2(multiplier),
    bindingConstraint: reviewerBound ? "reviewer_capacity" : "ai_suitable_work_volume",
    notes: reviewerBound
      ? [
          // The last sentence states the engine's actual behavior. It used to
          // promise rejection "when a deadline, budget, or policy makes that
          // stretch infeasible" — but deadline and budget are TARGETS that
          // disclose an overage rather than remove a plan, and the engine was
          // meanwhile rejecting plans that could stretch. Both halves are now
          // true: plans stretch, the delay is disclosed against the targets,
          // and only a hard constraint removes a plan.
          `Review capacity supports ${Math.round(multiplier * 100)}% of the proposed AI output, assuming the backlog's review load spreads evenly over ${horizonWeeks} weeks: full agent execution needs ${round2(requiredPerWeek)} review h/wk on that assumption and the org sustains ${round2(reviewerHoursAvailable)} (demand exceeds capacity by ${shortfall} h/wk). A shorter actual schedule concentrates the load and lowers the supported share. Agent-heavy plans remain schedulable — their timelines stretch to fit review capacity, and the added wait is inside the durations shown and measured against your deadline and budget targets. A plan is removed only by a hard constraint: company policy, staffing limits, or review capacity of zero, which no schedule can stretch to fit.`,
        ]
      : [
          `Review capacity (${round2(reviewerHoursAvailable)} h/wk) supports the full proposed AI output with ${round2(multiplier)}x headroom, assuming the backlog's review load spreads evenly over ${horizonWeeks} weeks; AI-suitable work volume is the binding constraint.`,
        ],
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
