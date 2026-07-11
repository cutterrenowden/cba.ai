/**
 * Maps internal engine results (@cba/core) to the public contracts shapes
 * (@cba/contracts). Internal types never cross the API boundary directly.
 */
import type { EvaluatedPlan, ScenarioSet } from "@cba/core";
import type { PublicExecutionPlan, PublicScenarioSet } from "@cba/contracts";

export function toPublicPlan(evaluated: EvaluatedPlan): PublicExecutionPlan {
  const { plan } = evaluated;
  return {
    id: plan.id,
    templateId: plan.templateId,
    label: plan.label,
    scopePct: plan.scopePct,
    aiModelId: plan.aiModelId,
    resources: plan.resources.map((r) => ({
      ref: r.ref,
      label: r.profile.label,
      type: r.profile.type,
      level: r.profile.level,
      quantity: r.quantity,
    })),
    packets: plan.packets.map((p) => ({
      id: p.id,
      taskRefs: p.taskRefs,
      category: p.category,
      effortHours: p.effortHours,
      aiSuitability: p.aiSuitability,
      requiredSkills: p.requiredSkills,
      securitySensitivity: p.securitySensitivity,
      blastRadius: p.blastRadius,
      dependencies: p.dependencies,
    })),
    assignments: plan.assignments,
    reviewChains: plan.reviewChains,
    mentorships: plan.mentorships,
    cost: evaluated.cost,
    durationWeeks: evaluated.timeline.durationWeeks,
    schedule: evaluated.timeline.schedule,
    criticalPath: evaluated.timeline.criticalPath,
    risk: evaluated.risk,
    confidence: evaluated.confidence,
    paretoOptimal: evaluated.paretoOptimal,
    dominatedBy: evaluated.dominatedBy,
    tags: evaluated.tags,
    requiresHumanReview: evaluated.policy.requiresHumanReview,
    reviewReasons: evaluated.policy.reviewReasons,
    rejectionReasons: evaluated.policy.rejections,
    warnings: evaluated.warnings,
  };
}

export function toPublicScenarioSet(set: ScenarioSet): PublicScenarioSet {
  return {
    candidates: set.candidates.map(toPublicPlan),
    rejected: set.rejected.map(toPublicPlan),
    recommendedPlanId: set.recommendedPlanId,
    named: set.named,
    warnings: set.warnings,
  };
}
