/**
 * Maps internal engine results (@cba/core) to the public contracts shapes
 * (@cba/contracts). Internal types never cross the API boundary directly.
 */
import type { AiUsageEstimate, EvaluatedPlan, PlanPhase, ScenarioSet } from "@cba/core";
import type {
  PublicAiUsageEstimate,
  PublicExecutionPlan,
  PublicPlanPhase,
  PublicScenarioSet,
} from "@cba/contracts";

/**
 * Public projection of the three-layer AI usage estimate: the workload and
 * cost summaries, labeled assumptions, and the validation verdict. Engine
 * internals (per-failure details, the revision audit trail, drivers) stay
 * server-side in normalizedInputs.
 */
function toPublicAiUsage(estimate: AiUsageEstimate): PublicAiUsageEstimate {
  const { workload, cost, validation } = estimate;
  return {
    workload: {
      agents: workload.agents,
      activeHoursPerDay: workload.activeHoursPerDay,
      workingDays: workload.workingDays,
      agentHours: workload.agentHours,
      loops: workload.loops,
      tokensByType: workload.tokensByType,
      totalTokens: workload.totalTokens,
    },
    cost: {
      byType: cost.byType,
      providerTotal: cost.providerTotal,
      internalComputeUsd: cost.internalComputeUsd,
      subscriptionAllocationUsd: cost.subscriptionAllocationUsd,
      attributedTotal: cost.attributedTotal,
      incrementalTotal: cost.incrementalTotal,
    },
    modelMix: workload.modelMix,
    assumptions: estimate.assumptions,
    validation: {
      status: validation.status,
      revisions: validation.revisions,
      unresolved: validation.unresolved,
    },
  };
}

/** Public projection of a derived execution phase (1:1 with the engine's). */
function toPublicPhase(phase: PlanPhase): PublicPlanPhase {
  return {
    index: phase.index,
    name: phase.name,
    startWeek: phase.startWeek,
    finishWeek: phase.finishWeek,
    packetIds: phase.packetIds,
    dependsOnPhaseIndexes: phase.dependsOnPhaseIndexes,
    humanRoles: phase.humanRoles,
    aiAssisted: phase.aiAssisted,
    aiNote: phase.aiNote,
    reviewNote: phase.reviewNote,
    cost: phase.cost,
    parallelWithPrevious: phase.parallelWithPrevious,
    risks: phase.risks,
  };
}

export function toPublicPlan(evaluated: EvaluatedPlan): PublicExecutionPlan {
  const { plan } = evaluated;
  return {
    id: plan.id,
    templateId: plan.templateId,
    label: plan.label,
    scopePct: plan.scopePct,
    deferredPacketIds: plan.deferredPacketIds ?? [],
    policyReroutedPacketIds: plan.policyReroutedPacketIds ?? [],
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
      priority: p.priority,
    })),
    assignments: plan.assignments,
    reviewChains: plan.reviewChains,
    mentorships: plan.mentorships,
    cost: evaluated.cost,
    durationWeeks: evaluated.timeline.durationWeeks,
    schedule: evaluated.timeline.schedule,
    capacityWait: evaluated.timeline.capacityWait,
    phases: evaluated.phases.map(toPublicPhase),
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
    withinTargets: evaluated.policy.withinTargets,
    targetOverages: evaluated.policy.targetOverages,
    aiUsage: evaluated.aiUsage ? toPublicAiUsage(evaluated.aiUsage) : undefined,
  };
}

export function toPublicScenarioSet(set: ScenarioSet): PublicScenarioSet {
  return {
    candidates: set.candidates.map(toPublicPlan),
    rejected: set.rejected.map(toPublicPlan),
    recommendedPlanId: set.recommendedPlanId,
    named: set.named,
    warnings: set.warnings,
    feasibility: set.feasibility,
    recommendationBasis: set.recommendationBasis,
  };
}

/**
 * The recommended plan id stored with a planning analysis
 * ("ai_heavy@0.7"), for summary surfaces that must render the full display
 * name including the scope qualifier (audit 03-vp-eng-buyer-V1-N3 /
 * 05-cfo-v1-02). The Recommendation row stores only the template id
 * ("ai_heavy"), which silently drops "— 70% scope" from queue and reports
 * labels. Read-side presentation only; falls back to null when the
 * analysis or its stored scenario set is absent (legacy runs).
 */
export function storedRecommendedPlanId(
  planningAnalysis: { scenarioSetJson: unknown } | null | undefined,
): string | null {
  const set = planningAnalysis?.scenarioSetJson as
    | { recommendedPlanId?: string | null }
    | null
    | undefined;
  return set?.recommendedPlanId ?? null;
}
