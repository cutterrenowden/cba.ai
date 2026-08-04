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
 * The Layer-1 drivers the token figures are built from, each carrying the
 * ORIGIN of its value rather than only its number.
 *
 * Two of these are the reason the forecast can be exactly reconciled and
 * still be wrong by an order of magnitude, so they cross the boundary
 * explicitly instead of being summarised in prose:
 *
 *  - `agentHoursPerEffortHour` — how long agents run per human-equivalent
 *    hour of work. The forecast is proportional to it, and every ratio-based
 *    check is invariant under it.
 *  - `cachedReadPerLoop` — described as repository context re-read each loop,
 *    and the largest single share of the tokens, with no repository signal
 *    anywhere in this system to size it against.
 *
 * `origin` is read from the workload's own labeled assumptions, never
 * assumed: a benchmark presented as company history is the defect the
 * accuracy standard singles out as worse than a missing label.
 */
function toPublicWorkloadDrivers(
  estimate: AiUsageEstimate,
  calibrationApplied: boolean,
): PublicAiUsageEstimate["workloadDrivers"] {
  const { workload } = estimate;
  const perLoopOrigin = calibrationApplied ? "company_history" : "benchmark";
  const perLoopReason = calibrationApplied
    ? "Scaled so the estimate reproduces this company's measured tokens per agent operating hour."
    : "Labeled benchmark for sustained agentic delivery; not calibrated against work this company has delivered.";
  const drivers: NonNullable<PublicAiUsageEstimate["workloadDrivers"]> = [
    {
      key: "aiItemCount",
      label: "AI-assigned work items",
      value: workload.aiItemCount,
      unit: "items",
      origin: "customer_input",
      reason: "Counted from the backlog this analysis was run on, not estimated.",
    },
    {
      key: "aiEffortHours",
      label: "AI-assigned work",
      value: Math.round(workload.aiEffortHours * 10) / 10,
      unit: "human-equivalent effort-hours",
      origin: "derived",
      reason:
        "Share-weighted effort of the items assigned to agents, from the effort estimates for this backlog.",
    },
    {
      key: "agentHoursPerEffortHour",
      label: "Agent operating hours per effort-hour",
      value:
        workload.aiEffortHours > 0
          ? Math.round((workload.agentHours / workload.aiEffortHours) * 100) / 100
          : 0,
      unit: "operating hours per effort-hour",
      origin: "benchmark",
      reason:
        "How long agents run per human-equivalent hour of work. The whole token forecast is proportional to it, and no measurement in this workspace sets it.",
    },
    {
      key: "loopsPerAgentHour",
      label: "Execution loops per agent operating hour",
      value:
        workload.agentHours > 0
          ? Math.round((workload.loops / workload.agentHours) * 10) / 10
          : 0,
      unit: "loops per hour",
      origin: "benchmark",
      reason: "Edit/test/inspect cycles per operating hour at the profiled work complexity.",
    },
    {
      key: "cachedReadPerLoop",
      label: "Repository and conversation context re-read per loop",
      value: Math.round(workload.perLoopTokens.cachedRead.expected),
      unit: "tokens per loop",
      origin: perLoopOrigin,
      reason: calibrationApplied
        ? perLoopReason
        : "The largest share of the forecast. No codebase-size signal exists in this system, so a small service and a large monorepo produce the same figure.",
    },
    {
      key: "uncachedInputPerLoop",
      label: "Fresh input per loop",
      value: Math.round(workload.perLoopTokens.uncachedInput.expected),
      unit: "tokens per loop",
      origin: perLoopOrigin,
      reason: perLoopReason,
    },
    {
      key: "toolPerLoop",
      label: "Tool definitions and results per loop",
      value: Math.round(workload.perLoopTokens.tool.expected),
      unit: "tokens per loop",
      origin: perLoopOrigin,
      reason: perLoopReason,
    },
    {
      key: "outputPerLoop",
      label: "Output per loop",
      value: Math.round(workload.perLoopTokens.output.expected),
      unit: "tokens per loop",
      origin: perLoopOrigin,
      reason: perLoopReason,
    },
    {
      key: "iterationMultiplier",
      label: "Retry, debugging and review-response iterations",
      value: Math.round(workload.iterationMultiplier.expected * 1000) / 1000,
      unit: "multiplier on non-cached tokens",
      origin: "benchmark",
      reason: "Failed attempts and review rework, applied to everything except cache re-reads.",
    },
    {
      key: "cacheHitShareOfInput",
      label: "Share of input served from cache",
      value: Math.round(workload.cacheHitShareOfInput * 1000) / 1000,
      unit: "fraction of input tokens",
      origin: "benchmark",
      reason: "Cache reads price at a fraction of fresh input, so this share moves the bill.",
    },
  ];
  return drivers;
}

/**
 * Public projection of the three-layer AI usage estimate: the workload and
 * cost summaries, labeled assumptions, the validation verdict — and, since
 * 1.10.0, the evidence a customer or reviewer needs to JUDGE the estimate
 * rather than take it on faith.
 *
 * The three ledger fields exist because answering the arithmetic question
 * ("does the price follow from the tokens and rates?") does not answer the
 * scale question ("is that token volume defensible for this project?"), and
 * a payload that published only `validation.status` invited the first to be
 * read as the second:
 *
 *  - `reconciliation` — the arithmetic, per category, including the explicit
 *    statement of how tool tokens are treated.
 *  - `validation.scaleChecks` — the scale, per method, with `unavailable`
 *    reported rather than approximated.
 *  - `workloadDrivers` / `evidence` — the numbers the forecast is built from
 *    and whether any measurement stands behind them.
 *
 * Still server-side: per-failure internals and the revision audit trail.
 */
function toPublicAiUsage(
  estimate: AiUsageEstimate,
  ledger: EvaluatedPlan["aiUsageLedger"],
): PublicAiUsageEstimate {
  const { workload, cost, validation } = estimate;
  const calibrationApplied = ledger?.calibrationApplied ?? false;
  return {
    workload: {
      agents: workload.agents,
      activeHoursPerDay: workload.activeHoursPerDay,
      workingDays: workload.workingDays,
      agentHours: workload.agentHours,
      loops: workload.loops,
      tokensByType: workload.tokensByType,
      totalTokens: workload.totalTokens,
      aiEffortHours: workload.aiEffortHours,
      aiItemCount: workload.aiItemCount,
      contextPerRequestTokens: workload.contextPerRequestTokens,
      cacheHitShareOfInput: workload.cacheHitShareOfInput,
      iterationMultiplier: workload.iterationMultiplier,
      perLoopTokens: workload.perLoopTokens,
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
    workloadDrivers: toPublicWorkloadDrivers(estimate, calibrationApplied),
    // Layer 1's own structured output, crossing whole rather than being
    // re-derived here. `workloadDrivers` above is the flattened 1.10.0 view
    // and is now a projection of this rather than an independent computation,
    // so the two cannot disagree about the same number.
    inferredDrivers: workload.driverSet,
    phaseWorkloads: workload.phases.map((phase) => ({
      index: phase.index,
      name: phase.name,
      startWeek: phase.startWeek,
      finishWeek: phase.finishWeek,
      workingDays: phase.workingDays,
      aiItemCount: phase.aiItemCount,
      aiEffortHours: phase.aiEffortHours,
      humanOwnedEffortHours: phase.humanOwnedEffortHours,
      concurrentAgents: phase.concurrentAgents,
      agentHours: phase.agentHours,
      complexityBand: phase.complexityBand,
      loopsPerHour: phase.loopsPerHour,
      loops: phase.loops,
      totalTokens: phase.totalTokens,
      drivers: phase.drivers,
    })),
    repository: workload.repository,
    ...(ledger ? { reconciliation: ledger.reconciliation } : {}),
    ...(ledger
      ? {
          evidence: {
            calibrationApplied,
            recordedSampleSize: ledger.recordedSampleSize,
            note: ledger.calibrationNote,
          },
        }
      : {}),
    validation: {
      status: validation.status,
      revisions: validation.revisions,
      unresolved: validation.unresolved,
      scaleChecks: validation.scaleChecks,
      // The independent routes and the band they arrived at. Crossing the
      // NUMBER, not only the verdict: a reader weighing a budget can do
      // something with "two independent methods put this between 200M and
      // 900M" and nothing with "check passed".
      topDown: {
        routes: validation.topDown.routes.map((route) => ({
          method: route.method,
          status: route.status,
          independentOfEffortEstimate: route.independentOfEffortEstimate,
          impliedTokens: route.impliedTokens,
          ratio: route.ratio,
          detail: route.detail,
          ...(route.direction ? { direction: route.direction } : {}),
        })),
        independentBand: validation.topDown.independentBand,
        independentRouteCount: validation.topDown.independentRouteCount,
        agrees: validation.topDown.agrees,
      },
      ...(validation.highestValueMissingInput
        ? { highestValueMissingInput: validation.highestValueMissingInput }
        : {}),
    },
  };
}

/**
 * Public projection of the typed capacity-wait facts.
 *
 * Explicit field by field rather than passed through: the two capacities a
 * surface may quote — the fixed 4x counterfactual and the MINIMUM that meets
 * the deadline — cross the boundary here, and a silently dropped
 * `reviewCapacityToMeetDeadline` would not fail a type check (the contract
 * makes it optional for stored payloads). It would instead make every
 * surface quietly fall back to the 4x point and recommend more review
 * capacity than the deadline needs, which is the defect this field exists to
 * fix. Listing it makes that a compile error instead.
 */
function toPublicCapacityWait(
  wait: EvaluatedPlan["timeline"]["capacityWait"],
): NonNullable<PublicExecutionPlan["capacityWait"]> {
  return {
    totalWaitWeeks: wait.totalWaitWeeks,
    reviewWaitWeeks: wait.reviewWaitWeeks,
    waitingPacketCount: wait.waitingPacketCount,
    reviewWaitingPacketCount: wait.reviewWaitingPacketCount,
    moreReviewCapacity: wait.moreReviewCapacity,
    reviewCapacityToMeetDeadline: wait.reviewCapacityToMeetDeadline,
    reviewConstrainedPacketIds: wait.reviewConstrainedPacketIds,
    reviewerBound: wait.reviewerBound,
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
    deliveredEffortShare: plan.deliveredEffortShare,
    policyReroutedPacketIds: plan.policyReroutedPacketIds ?? [],
    humanOwnershipReasons: plan.humanOwnershipReasons,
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
    capacityWait: toPublicCapacityWait(evaluated.timeline.capacityWait),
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
    aiUsage: evaluated.aiUsage
      ? toPublicAiUsage(evaluated.aiUsage, evaluated.aiUsageLedger)
      : undefined,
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
