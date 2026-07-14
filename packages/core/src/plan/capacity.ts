/**
 * Deterministic capacity engine: utilization, mentor/reviewer bottlenecks,
 * intern suitability, and the supported-intern range.
 *
 * Outputs are role-level aggregates only. The model cannot express a
 * named-person ranking, and staffing outputs always require human review.
 */
import type { ResourceProfile, SensitivityLevel } from "@cba/contracts";

import type { ExecutionPlanInput, WorkPacket } from "./types";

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

export interface CapacityReport {
  utilization: ProfileUtilization[];
  bottlenecks: CapacityBottleneck[];
  internPlanning: InternPlanning;
  reviewer: {
    availableHoursPerWeek: number;
    requiredHoursPerWeek: number;
    maxAiPacketsPerWeek: number;
  };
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
      const hours = packet.effortHours.expected * assignment.share * plan.scopePct * ramp;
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
      message: `Mentor capacity supports at most ${supportedByMentorCapacity} intern(s).`,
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
    (sum, p) => sum + (p.reviewHoursPerWeek ?? 0) * p.headcount * p.availabilityPct,
    0,
  );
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
    requiresHumanReview: true,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
