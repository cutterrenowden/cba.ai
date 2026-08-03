/**
 * Independent re-derivations of the engine's own claims. Each check
 * recomputes an invariant from raw outputs rather than trusting the
 * engine's annotations — a check that shares the implementation under test
 * proves nothing.
 */
import type { Triplet } from "@cba/contracts";
import type { EvaluatedPlan, ScenarioInputs, ScenarioSet } from "@cba/core";
import { generateScenarios, REVIEW_CAPACITY_SEARCH_CAP_HOURS_PER_WEEK } from "@cba/core";

const EPS = 1e-6;
/** Rounded-to-2dp quantities compare within a cent/percent tick. */
const ROUND_EPS = 0.011;

export interface CheckFailure {
  check: string;
  detail: string;
}

function ordered(t: Triplet): boolean {
  return t.optimistic <= t.expected + EPS && t.expected <= t.pessimistic + EPS;
}

/** Does phase `from` wait on phase `target`, directly or through others? */
function dependsOnTransitively(
  phases: EvaluatedPlan["phases"],
  from: number,
  target: number,
): boolean {
  const seen = new Set<number>();
  const stack = [...phases[from].dependsOnPhaseIndexes];
  while (stack.length > 0) {
    const at = stack.pop()!;
    if (at === target) return true;
    if (seen.has(at) || at < 0 || at >= phases.length) continue;
    seen.add(at);
    stack.push(...phases[at].dependsOnPhaseIndexes);
  }
  return false;
}

export function checkScenarioSet(inputs: ScenarioInputs, set: ScenarioSet): CheckFailure[] {
  const failures: CheckFailure[] = [];
  const all = [...set.candidates, ...set.rejected];

  // --- Determinism: an identical second run must be value-identical. ---
  const rerun = generateScenarios(inputs);
  if (JSON.stringify(rerun) !== JSON.stringify(set)) {
    failures.push({ check: "determinism", detail: "second run differed from first" });
  }

  // --- Packet-order invariance: the same backlog in reversed order must
  //     yield the same plans, verdicts, and recommendation. Numeric
  //     tolerance: one cent / one hundredth of a week — float addition is
  //     not associative, so summing packets in a different order can move
  //     a rounded total by a cent. Anything larger than a rounding tick is
  //     a real order dependence and fails. ---
  const reversed = generateScenarios({ ...inputs, packets: [...inputs.packets].reverse() });
  const plansOf = (s: ScenarioSet) =>
    new Map(
      [...s.candidates, ...s.rejected].map((e) => [
        e.plan.id,
        {
          cost: e.cost.total.expected,
          duration: e.timeline.durationWeeks.expected,
          risk: e.risk,
          codes: e.policy.rejections.map((r) => r.code).sort().join(","),
        },
      ]),
    );
  const basePlans = plansOf(set);
  const reversedPlans = plansOf(reversed);
  if (reversed.recommendedPlanId !== set.recommendedPlanId) {
    failures.push({
      check: "packet_order_invariance",
      detail: `reversed packet order changed the recommendation: ${set.recommendedPlanId} -> ${reversed.recommendedPlanId}`,
    });
  }
  if ([...basePlans.keys()].sort().join() !== [...reversedPlans.keys()].sort().join()) {
    failures.push({ check: "packet_order_invariance", detail: "reversed packet order changed the plan set" });
  } else {
    for (const [id, base] of basePlans) {
      const other = reversedPlans.get(id)!;
      // Cost tolerance: 8 buckets round independently to cents, so a
      // different summation order can move the total by up to one tick per
      // bucket. Duration and risk are single rounded values.
      if (
        Math.abs(base.cost - other.cost) > 0.081 ||
        Math.abs(base.duration - other.duration) > ROUND_EPS ||
        Math.abs(base.risk - other.risk) > 0.0011 ||
        base.codes !== other.codes
      ) {
        failures.push({
          check: "packet_order_invariance",
          detail: `${id} changed under reversed packet order: ${JSON.stringify(base)} vs ${JSON.stringify(other)}`,
        });
      }
    }
  }

  for (const evaluated of all) {
    failures.push(...checkEvaluatedPlan(inputs, evaluated));
  }

  // --- Cross-strategy AI-consumption ordering (plan-engine-v4): for the
  //     same scope, engineer_only meters nothing (0), the hybrid runs
  //     agents for the AI share, ai_heavy runs them sustained — expected
  //     tokens must be ordered hybrid <= ai_heavy, and a violation must be
  //     DISCLOSED as a set warning (and never falsely claimed). Re-derived
  //     from the plans' own estimates, mirroring the engine's comparison
  //     exactly (same floats on both sides, so no epsilon). ---
  const scopes = new Set(all.map((e) => e.plan.scopePct));
  for (const scope of scopes) {
    const at = (templateId: string) =>
      all.find((e) => e.plan.templateId === templateId && e.plan.scopePct === scope);
    const hybrid = at("balanced_hybrid");
    const aiHeavy = at("ai_heavy");
    if (!hybrid?.aiUsage || !aiHeavy?.aiUsage) continue;
    const hybridTokens = hybrid.aiUsage.workload.totalTokens.expected;
    const aiHeavyTokens = aiHeavy.aiUsage.workload.totalTokens.expected;
    const violated = hybridTokens > aiHeavyTokens;
    const warned = set.warnings.some(
      (w) =>
        w.includes("AI-consumption ordering") && w.includes(`at scope ${Math.round(scope * 100)}%`),
    );
    if (violated && !warned) {
      failures.push({
        check: "ai_usage_cross_strategy",
        detail: `scope ${scope}: hybrid expected tokens ${Math.round(hybridTokens / 1e6)}M > ai_heavy ${Math.round(aiHeavyTokens / 1e6)}M without a set warning`,
      });
    }
    if (!violated && warned) {
      failures.push({
        check: "ai_usage_cross_strategy",
        detail: `scope ${scope}: ordering warning emitted but hybrid <= ai_heavy`,
      });
    }
  }

  // --- Feasibility partition (plan-engine-v2): candidates carry no HARD
  //     rejection; budget/deadline TARGET overages keep a plan a candidate
  //     with structured disclosure. Rejected = hard-blocked only. ---
  for (const c of set.candidates) {
    if (c.policy.hardBlocked) {
      failures.push({ check: "partition", detail: `${c.plan.id} in candidates but hard-blocked` });
    }
    if (c.policy.rejections.some((r) => r.kind === "hard")) {
      failures.push({ check: "partition", detail: `${c.plan.id} in candidates with a hard rejection` });
    }
    const overages = c.policy.targetOverages;
    if (c.policy.withinTargets !== (overages.length === 0)) {
      failures.push({
        check: "target_overage",
        detail: `${c.plan.id} withinTargets=${c.policy.withinTargets} but ${overages.length} overages`,
      });
    }
    for (const overage of overages) {
      if (overage.overBy <= 0 || overage.actualValue <= overage.limitValue) {
        failures.push({ check: "target_overage", detail: `${c.plan.id} non-positive overage on ${overage.target}` });
      }
      const expectedUnit = overage.target === "budget" ? "usd" : "weeks";
      if (overage.unit !== expectedUnit) {
        failures.push({ check: "target_overage", detail: `${c.plan.id} ${overage.target} unit ${overage.unit}` });
      }
      if (overage.limitValue > 0 && Math.abs(overage.overPct - overage.overBy / overage.limitValue) > 1e-3) {
        failures.push({
          check: "target_overage",
          detail: `${c.plan.id} ${overage.target} overPct ${overage.overPct} != overBy/limit`,
        });
      }
    }
    // Rejection kinds are exhaustive and honest: budget/deadline are the
    // ONLY target-kind codes, and each carries its overage.
    for (const rejection of c.policy.rejections) {
      const isTargetCode = rejection.code === "BUDGET_EXCEEDED" || rejection.code === "DEADLINE_EXCEEDED";
      if ((rejection.kind === "target") !== isTargetCode) {
        failures.push({ check: "rejection_kind", detail: `${c.plan.id} ${rejection.code} kind=${rejection.kind}` });
      }
      if (rejection.kind === "target" && !rejection.overage) {
        failures.push({ check: "rejection_kind", detail: `${c.plan.id} ${rejection.code} target without overage` });
      }
    }
  }
  for (const r of set.rejected) {
    if (!r.policy.hardBlocked) {
      failures.push({ check: "partition", detail: `${r.plan.id} in rejected but not hard-blocked` });
    }
    if (!r.policy.rejections.some((rej) => rej.kind === "hard")) {
      failures.push({ check: "rejection_reasons", detail: `${r.plan.id} rejected with no hard reason` });
    }
  }

  // --- Feasibility field consistency. ---
  const within = set.candidates.filter((c) => c.policy.withinTargets);
  const expectedFeasibility =
    within.length > 0 ? "feasible" : set.candidates.length > 0 ? "near_feasible" : "none";
  if (set.feasibility !== expectedFeasibility) {
    failures.push({
      check: "feasibility",
      detail: `feasibility=${set.feasibility}, derived=${expectedFeasibility}`,
    });
  }

  // --- Pareto: recompute dominance from scratch, WITHIN equal scope only
  //     (a 70%-scope plan delivering less for less is a different bargain,
  //     not a dominator). ---
  for (const a of set.candidates) {
    const dominators = set.candidates
      .filter((b) => b !== a)
      .filter((b) => b.plan.scopePct === a.plan.scopePct)
      .filter(
        (b) =>
          b.cost.total.expected <= a.cost.total.expected + EPS &&
          b.timeline.durationWeeks.expected <= a.timeline.durationWeeks.expected + EPS &&
          b.risk <= a.risk + EPS &&
          (b.cost.total.expected < a.cost.total.expected - EPS ||
            b.timeline.durationWeeks.expected < a.timeline.durationWeeks.expected - EPS ||
            b.risk < a.risk - EPS),
      )
      .map((b) => b.plan.id)
      .sort();
    const annotated = [...a.dominatedBy].sort();
    if (JSON.stringify(dominators) !== JSON.stringify(annotated)) {
      failures.push({
        check: "pareto_dominance",
        detail: `${a.plan.id}: recomputed dominators ${dominators} != annotated ${annotated}`,
      });
    }
    if (a.paretoOptimal !== (annotated.length === 0)) {
      failures.push({ check: "pareto_flag", detail: `${a.plan.id} paretoOptimal disagrees with dominatedBy` });
    }
  }

  // --- Recommendation tier ladder + named picks (plan-engine-v2). ---
  if (set.candidates.length > 0) {
    const fullScopeWithin = within.filter((c) => c.plan.scopePct >= 1);
    const reducedWithin = within.filter((c) => c.plan.scopePct < 1);
    const expectedBasis =
      fullScopeWithin.length > 0
        ? "within_targets"
        : reducedWithin.length > 0
          ? "reduced_scope"
          : "over_targets";
    if (set.recommendationBasis !== expectedBasis) {
      failures.push({
        check: "recommendation_basis",
        detail: `basis=${set.recommendationBasis}, derived=${expectedBasis}`,
      });
    }
    if (!set.recommendedPlanId) {
      failures.push({ check: "recommendation", detail: "candidates exist but no recommendation" });
    } else if (!set.candidates.some((c) => c.plan.id === set.recommendedPlanId)) {
      failures.push({ check: "recommendation", detail: "recommended plan is not a candidate" });
    } else {
      const recommended = set.candidates.find((c) => c.plan.id === set.recommendedPlanId)!;
      const tierPool =
        expectedBasis === "within_targets"
          ? fullScopeWithin
          : expectedBasis === "reduced_scope"
            ? reducedWithin
            : set.candidates;
      if (!tierPool.some((c) => c.plan.id === recommended.plan.id)) {
        failures.push({
          check: "recommendation_tier",
          detail: `recommendation ${recommended.plan.id} is outside the ${expectedBasis} pool`,
        });
      }
      // A reduced-scope plan must never be recommended while a full-scope
      // within-targets plan exists (rescue RC4).
      if (fullScopeWithin.length > 0 && recommended.plan.scopePct < 1) {
        failures.push({
          check: "recommendation_scope",
          detail: `scope-cut ${recommended.plan.id} recommended over full-scope within-targets plans`,
        });
      }
      if (expectedBasis === "over_targets") {
        // Minimal normalized overage with the documented tie-breaks.
        const keyOf = (e: EvaluatedPlan) =>
          e.policy.targetOverages.reduce((sum, o) => sum + o.overPct, 0) +
          e.risk / 1_000 +
          e.cost.total.expected / 1e12;
        const best = set.candidates.reduce((acc, e) => (keyOf(e) < keyOf(acc) ? e : acc));
        if (best.plan.id !== recommended.plan.id) {
          failures.push({
            check: "recommendation_overage",
            detail: `over_targets pick ${recommended.plan.id}, minimal-overage plan is ${best.plan.id}`,
          });
        }
      } else if (tierPool.some((c) => c.paretoOptimal) && !recommended.paretoOptimal) {
        failures.push({
          check: "recommendation_pareto",
          detail: "a Pareto-optimal plan exists in the tier pool but the recommendation is dominated",
        });
      }
    }
    // Named superlatives compare the FULL candidate set: a badge must match
    // what the eye compares across the rendered cards (evaluator panel
    // iteration 2 — a within-targets pool of one swept every badge onto a
    // card visibly riskier than its neighbors). Overage banners on each
    // card disclose when a superlative exceeds a target.
    const pool = set.candidates;
    const argmin = (key: (e: EvaluatedPlan) => number) =>
      pool.reduce((best, e) => (key(e) < key(best) ? e : best)).plan.id;
    const expectNamed: Array<[string, string]> = [
      ["cheapest", argmin((e) => e.cost.total.expected)],
      ["fastest", argmin((e) => e.timeline.durationWeeks.expected)],
      ["lowest_risk", argmin((e) => e.risk)],
    ];
    for (const [tag, id] of expectNamed) {
      if (set.named[tag] !== id) {
        failures.push({ check: "named_pick", detail: `${tag} is ${set.named[tag]}, argmin is ${id}` });
      }
    }
    if (set.recommendedPlanId) {
      const expectedCard =
        expectedBasis === "over_targets" ? "best_near_feasible" : "best_within_constraints";
      if (set.named[expectedCard] !== set.recommendedPlanId) {
        failures.push({
          check: "named_pick",
          detail: `${expectedCard} should name the recommendation ${set.recommendedPlanId}, is ${set.named[expectedCard]}`,
        });
      }
    }
  } else {
    if (set.recommendedPlanId !== null) {
      failures.push({ check: "recommendation", detail: "no candidates but a recommendation exists" });
    }
    if (set.recommendationBasis !== null) {
      failures.push({ check: "recommendation_basis", detail: `no candidates but basis=${set.recommendationBasis}` });
    }
  }

  return failures;
}

export function checkEvaluatedPlan(inputs: ScenarioInputs, e: EvaluatedPlan): CheckFailure[] {
  const failures: CheckFailure[] = [];
  const id = e.plan.id;

  // --- Policy-aware AI routing (plan-engine-v3): templates route
  //     AI-ineligible packets to humans up front. Recomputed from the
  //     inputs' policy, independently of the template code:
  //     1. no ai_generation assignment may target an ineligible packet;
  //     2. every policyReroutedPacketIds entry exists in the plan, has
  //        only human assignments, is genuinely ineligible, and has the
  //        aiSuitability that would otherwise have routed it to AI
  //        (>= 0.5 ai_heavy, >= 0.2 balanced_hybrid);
  //     3. AI_ON_SECURITY_SENSITIVE may fire only as a safety net, i.e.
  //        when an ai_generation assignment actually targets an
  //        ineligible packet (checked via rule 1's own recomputation, so
  //        a template regression is caught twice, not excused once). ---
  const sensitivityOrder = ["none", "low", "medium", "high"] as const;
  const aiThresholdIndex = inputs.policy.riskTolerance === "high" ? 3 : 2;
  const aiIneligible = (packetId: string): boolean => {
    const packet = e.plan.packets.find((p) => p.id === packetId);
    if (!packet) return false;
    return (
      !inputs.policy.allowAiOnSecuritySensitive &&
      sensitivityOrder.indexOf(packet.securitySensitivity) >= aiThresholdIndex
    );
  };
  for (const assignment of e.plan.assignments) {
    if (assignment.executionMode === "ai_generation" && aiIneligible(assignment.packetId)) {
      failures.push({
        check: "policy_routing",
        detail: `${id} assigns AI-ineligible packet ${assignment.packetId} to ai_generation`,
      });
    }
  }
  const hasIneligibleAiAssignment = e.plan.assignments.some(
    (a) => a.executionMode === "ai_generation" && aiIneligible(a.packetId),
  );
  if (
    e.policy.rejections.some((r) => r.code === "AI_ON_SECURITY_SENSITIVE") &&
    !hasIneligibleAiAssignment
  ) {
    failures.push({
      check: "policy_routing",
      detail: `${id} carries AI_ON_SECURITY_SENSITIVE but no ai_generation assignment targets an ineligible packet`,
    });
  }
  const reroutedSuitabilityFloor =
    e.plan.templateId === "ai_heavy" ? 0.5 : e.plan.templateId === "balanced_hybrid" ? 0.2 : 0;
  for (const reroutedId of e.plan.policyReroutedPacketIds ?? []) {
    const packet = e.plan.packets.find((p) => p.id === reroutedId);
    if (!packet) {
      failures.push({ check: "policy_routing", detail: `${id} reroutes unknown packet ${reroutedId}` });
      continue;
    }
    if (!aiIneligible(reroutedId)) {
      failures.push({
        check: "policy_routing",
        detail: `${id} claims ${reroutedId} was policy-rerouted but it is AI-eligible`,
      });
    }
    if (packet.aiSuitability < reroutedSuitabilityFloor) {
      failures.push({
        check: "policy_routing",
        detail: `${id} reroutes ${reroutedId} whose suitability ${packet.aiSuitability} would not have gone to AI anyway`,
      });
    }
    const assignments = e.plan.assignments.filter((a) => a.packetId === reroutedId);
    if (assignments.length === 0 || assignments.some((a) => a.executionMode !== "human")) {
      failures.push({
        check: "policy_routing",
        detail: `${id} rerouted packet ${reroutedId} is not fully human-assigned`,
      });
    }
  }

  // --- Triplet ordering on every reported number. ---
  const buckets = ["labor", "ai", "mentor", "reviewer", "qa", "securityReview", "coordination", "rework", "total"] as const;
  for (const bucket of buckets) {
    const t = e.cost[bucket];
    if (!ordered(t)) failures.push({ check: "triplet_order", detail: `${id} cost.${bucket} out of order` });
    if (t.optimistic < -EPS) failures.push({ check: "non_negative", detail: `${id} cost.${bucket} negative` });
  }
  if (!ordered(e.timeline.durationWeeks)) {
    failures.push({ check: "triplet_order", detail: `${id} durationWeeks out of order: ${JSON.stringify(e.timeline.durationWeeks)}` });
  }

  // --- Bucket sum equals total (both already rounded to cents). ---
  const sum = (["optimistic", "expected", "pessimistic"] as const).map((band) =>
    buckets.slice(0, -1).reduce((acc, bucket) => acc + e.cost[bucket][band], 0),
  );
  const total = [e.cost.total.optimistic, e.cost.total.expected, e.cost.total.pessimistic];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(sum[i] - total[i]) > ROUND_EPS) {
      failures.push({ check: "bucket_sum", detail: `${id} band ${i}: buckets sum ${sum[i]} != total ${total[i]}` });
    }
  }

  // --- AI usage estimate (plan-engine-v4). Presence, reconciliation,
  //     scale bounds, and the ai bucket are each re-derived from raw
  //     outputs, never read back from the engine's own verdicts. ---
  const aiAssignedPackets = new Set(
    e.plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
  const customerRates = inputs.aiCostProfile?.rates;
  const rateSourceExists =
    inputs.aiPricing !== null ||
    customerRates?.inputPer1M !== undefined ||
    customerRates?.outputPer1M !== undefined;
  if (aiAssignedPackets.size > 0 && rateSourceExists && !e.aiUsage) {
    failures.push({ check: "ai_usage_presence", detail: `${id} has AI work and a rate source but no usage estimate` });
  }
  if (e.aiUsage && aiAssignedPackets.size === 0) {
    failures.push({ check: "ai_usage_presence", detail: `${id} carries a usage estimate without AI-executed work` });
  }
  if (e.aiUsage) {
    const workload = e.aiUsage.workload;
    const cost = e.aiUsage.cost;
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      // Token-type and cost-type reconciliation, re-added from parts.
      const tokenSum = Object.values(workload.tokensByType).reduce((sum, t) => sum + t[band], 0);
      if (Math.abs(tokenSum - workload.totalTokens[band]) > Math.max(1, workload.totalTokens[band] * 1e-9)) {
        failures.push({
          check: "ai_usage_reconciliation",
          detail: `${id} ${band}: token types sum ${tokenSum} != totalTokens ${workload.totalTokens[band]}`,
        });
      }
      const costSum = Object.values(cost.byType).reduce((sum, t) => sum + t[band], 0);
      if (Math.abs(costSum - cost.providerTotal[band]) > Math.max(0.01, cost.providerTotal[band] * 1e-9)) {
        failures.push({
          check: "ai_usage_reconciliation",
          detail: `${id} ${band}: cost types sum ${costSum} != providerTotal ${cost.providerTotal[band]}`,
        });
      }
      const attributed =
        cost.providerTotal[band] + cost.internalComputeUsd[band] + cost.subscriptionAllocationUsd[band];
      if (Math.abs(attributed - cost.attributedTotal[band]) > Math.max(0.01, attributed * 1e-9)) {
        failures.push({
          check: "ai_usage_reconciliation",
          detail: `${id} ${band}: provider+internal+subscription ${attributed} != attributedTotal ${cost.attributedTotal[band]}`,
        });
      }
      if (!Number.isFinite(workload.totalTokens[band]) || !Number.isFinite(cost.attributedTotal[band])) {
        failures.push({ check: "ai_usage_finite", detail: `${id} ${band}: non-finite token or cost value` });
      }
      // The plan's ai bucket IS the attributed total (rounded to cents).
      if (Math.abs(e.cost.ai[band] - cost.attributedTotal[band]) > ROUND_EPS) {
        failures.push({
          check: "ai_bucket_source",
          detail: `${id} ${band}: cost.ai ${e.cost.ai[band]} != aiUsage attributedTotal ${cost.attributedTotal[band]}`,
        });
      }
    }
    for (const t of [workload.totalTokens, cost.providerTotal, cost.attributedTotal, cost.incrementalTotal]) {
      if (!ordered(t)) failures.push({ check: "ai_usage_triplet_order", detail: `${id} aiUsage triplet out of order` });
    }
    // Scale bounds, re-derived (skip an estimate the engine itself already
    // flags unresolved — it reports a best-supported range with notes).
    if (e.aiUsage.validation.status !== "unresolved") {
      const burn = workload.totalTokens.expected / Math.max(1, workload.agentHours);
      if (burn < 50_000 || burn > 5_000_000) {
        failures.push({
          check: "ai_usage_scale",
          detail: `${id}: ${Math.round(burn / 1000)}k tokens/agent-hour outside [50k, 5M]`,
        });
      }
      if (!inputs.aiCostProfile) {
        const perHour = cost.providerTotal.expected / Math.max(1, workload.agentHours);
        if (perHour < 0.05 || perHour > 50) {
          failures.push({
            check: "ai_usage_scale",
            detail: `${id}: provider $${perHour.toFixed(2)}/agent-hour outside [$0.05, $50] at standard rates`,
          });
        }
      }
      if (workload.loops < aiAssignedPackets.size) {
        failures.push({
          check: "ai_usage_scale",
          detail: `${id}: ${workload.loops} loops < ${aiAssignedPackets.size} AI-assigned items (one-call-per-task shape)`,
        });
      }
      // Work-bound operating hours (plan-engine-v5): agent-hours grossly
      // disproportionate to the AI-assigned work means calendar the agents
      // do not execute is being billed. Re-derived from the plan's own
      // packets and assignments, never from the engine's reported
      // aiEffortHours; ceiling mirrors ai-usage.ts's independent constant.
      const effortById = new Map(e.plan.packets.map((p) => [p.id, p.effortHours.expected]));
      const aiEffortHours = e.plan.assignments
        .filter((a) => a.executionMode === "ai_generation")
        .reduce((sum, a) => sum + (effortById.get(a.packetId) ?? 0) * a.share, 0);
      if (aiEffortHours > 0 && workload.agentHours > aiEffortHours * 5 + 1e-6) {
        failures.push({
          check: "ai_usage_work_bound",
          detail: `${id}: ${Math.round(workload.agentHours)} agent-hours for ${Math.round(aiEffortHours)} AI effort-hours = ${(workload.agentHours / aiEffortHours).toFixed(1)} operating hours per effort-hour (ceiling 5)`,
        });
      }
    }
    // Structural, always checked (plan-engine-v8): agent operating hours
    // are a function of the AI WORK — re-derived here from the plan's own
    // packets and assignments — and NOT of the elapsed schedule in either
    // direction. This slot used to enforce the calendar as a CEILING, which
    // is how a compressed schedule came to cut the token bill for unchanged
    // work. The corrected invariant is one-sided upward: a Layer-3 cap may
    // lower agent-hours, nothing may raise them above the work.
    const effortById = new Map(e.plan.packets.map((p) => [p.id, p.effortHours.expected]));
    const aiEffort = e.plan.assignments
      .filter((a) => a.executionMode === "ai_generation")
      .reduce((sum, a) => sum + (effortById.get(a.packetId) ?? 0) * a.share, 0);
    const aiItems = new Set(
      e.plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
    ).size;
    // Benchmark constants restated rather than imported, so a change to
    // them surfaces here instead of being silently ratified. Skipped when a
    // case overrides the benchmarks — then the numbers are the case's, not
    // the engine's defaults.
    const workDriven = Math.max(aiEffort * 2, aiItems * 1);
    if (
      inputs.costConfig?.aiUsageBenchmarks === undefined &&
      workload.agentHours > workDriven + 1e-6
    ) {
      failures.push({
        check: "ai_usage_work_driven_hours",
        detail: `${id}: ${workload.agentHours} agent-hours exceed the ${workDriven} the AI work implies (${Math.round(aiEffort)} AI effort-hours across ${aiItems} items)`,
      });
    }

    // Structural, always checked (plan-engine-v9): the plan may not report
    // a completion date its own AI staffing cannot deliver. Agent-hours are
    // work-bound (checked above) and MUST NOT follow the calendar; the
    // corresponding obligation on the SCHEDULE is that the elapsed working
    // days hold those hours at the staffed concurrency. Both true at once
    // is the defect an evaluator reproduced on the rendered app: a
    // completion date printed beside the engine's own "fewer agent-hours
    // than the AI work needs" schedule check. Re-derived from the plan's
    // resources and the reported duration, never from the engine's
    // `exceedsCalendarCapacity` flag.
    const staffedAgents = e.plan.resources
      .filter((r) => r.profile.type === "ai_agent")
      .reduce((sum, r) => sum + r.quantity, 0);
    const agents = Math.max(1, Math.min(staffedAgents, 4));
    const workingDays = Math.max(1, Math.ceil(e.timeline.durationWeeks.expected * 5));
    const scheduleHolds = agents * 8 * workingDays;
    if (
      inputs.costConfig?.aiUsageBenchmarks === undefined &&
      workload.agentHours > scheduleHolds + 1e-6
    ) {
      failures.push({
        check: "ai_schedule_holds_agent_hours",
        detail: `${id}: the reported ${e.timeline.durationWeeks.expected}-week schedule holds ${scheduleHolds} agent-hours (${agents} agents x 8 h/day x ${workingDays} working days) but the AI work needs ${Math.round(workload.agentHours)}`,
      });
    }
  }

  // --- Per-packet cost rollup: packet ids match the plan, and
  //     sum(packetCosts) + coordination + mentor re-adds to total. ---
  const packetCostIds = Object.keys(e.cost.packetCosts).sort();
  const planPacketIds = e.plan.packets.map((p) => p.id).sort();
  if (JSON.stringify(packetCostIds) !== JSON.stringify(planPacketIds)) {
    failures.push({ check: "packet_costs_keys", detail: `${id} packetCosts keys != plan packets` });
  } else {
    // Tolerance: each packet cost and each bucket rounds to cents
    // independently (n + 9 rounded quantities).
    const tolerance = 0.005 * (planPacketIds.length + 9);
    for (const band of ["optimistic", "expected", "pessimistic"] as const) {
      const packetSum = planPacketIds.reduce((sum, pid) => sum + e.cost.packetCosts[pid][band], 0);
      const readd = packetSum + e.cost.coordination[band] + e.cost.mentor[band];
      if (Math.abs(readd - e.cost.total[band]) > tolerance) {
        failures.push({
          check: "packet_costs_sum",
          detail: `${id} ${band}: packets ${packetSum} + coordination + mentor = ${readd} != total ${e.cost.total[band]}`,
        });
      }
    }
  }

  // --- Execution phases (plan-engine-v4 presentation): the phase packet
  //     lists must partition plan.packets EXACTLY, phase windows must sit
  //     on the schedule they claim to band, and the phase costs must
  //     re-add to cost.total at cent precision (largest-remainder
  //     allocation guarantees exactness; only float summation noise is
  //     tolerated). All re-derived from raw outputs. ---
  if (e.plan.packets.length > 0 && e.phases.length === 0) {
    failures.push({ check: "phase_reconciliation", detail: `${id} has packets but no phases` });
  }
  if (e.phases.length > 6) {
    failures.push({ check: "phase_reconciliation", detail: `${id} has ${e.phases.length} phases (> 6)` });
  }
  // A materially long or large plan owes the customer a sequence: one phase
  // spanning the whole plan cannot answer "what happens next". Only excused
  // when the work genuinely completes together (no real completion gap to
  // cut on) or there is a single item.
  if (e.phases.length === 1 && e.plan.packets.length >= 2) {
    const span = e.phases[0].finishWeek - e.phases[0].startWeek;
    const finishes = e.timeline.schedule
      .filter((s) => e.phases[0].packetIds.includes(s.packetId))
      .map((s) => s.finishWeek)
      .sort((a, b) => a - b);
    const hasCompletionGap = finishes.some((f, i) => i > 0 && f - finishes[i - 1] > 0.25);
    if (span >= 6 && hasCompletionGap) {
      failures.push({
        check: "phase_single_long",
        detail: `${id}: ${e.plan.packets.length} items over ${span.toFixed(1)} weeks rendered as one phase despite real completion gaps`,
      });
    }
  }
  {
    const phasePacketIds = e.phases.flatMap((p) => p.packetIds);
    const uniquePhasePacketIds = new Set(phasePacketIds);
    if (uniquePhasePacketIds.size !== phasePacketIds.length) {
      failures.push({ check: "phase_reconciliation", detail: `${id} phases repeat a packet` });
    }
    const partition = [...phasePacketIds].sort();
    const planIds = e.plan.packets.map((p) => p.id).sort();
    if (JSON.stringify(partition) !== JSON.stringify(planIds)) {
      failures.push({ check: "phase_reconciliation", detail: `${id} phase packets != plan packets` });
    }
    const scheduleById = new Map(e.timeline.schedule.map((s) => [s.packetId, s]));
    e.phases.forEach((phase, index) => {
      if (phase.index !== index) {
        failures.push({ check: "phase_reconciliation", detail: `${id} phase ${index} carries index ${phase.index}` });
      }
      if (phase.dependsOnPhaseIndexes.some((d) => d < 0 || d >= e.phases.length || d === index)) {
        failures.push({ check: "phase_reconciliation", detail: `${id} phase ${index} has an out-of-range dependency` });
      }
      // Ordering: a phase may only depend on work in an EARLIER phase — a
      // phase can never wait on something scheduled after it.
      if (phase.dependsOnPhaseIndexes.some((d) => d > index)) {
        failures.push({
          check: "phase_dependency_order",
          detail: `${id} phase ${index} depends on later phase(s) ${phase.dependsOnPhaseIndexes.filter((d) => d > index).join(", ")}`,
        });
      }
      if (index > 0 && phase.finishWeek < e.phases[index - 1].finishWeek - ROUND_EPS) {
        failures.push({
          check: "phase_dependency_order",
          detail: `${id} phase ${index} finishes (${phase.finishWeek}) before phase ${index - 1} (${e.phases[index - 1].finishWeek})`,
        });
      }
      const entries = phase.packetIds
        .map((pid) => scheduleById.get(pid))
        .filter((s): s is NonNullable<typeof s> => s !== undefined);
      if (entries.length !== phase.packetIds.length) {
        failures.push({ check: "phase_reconciliation", detail: `${id} phase ${index} bands packets missing from the schedule` });
        return;
      }
      const minStart = Math.min(...entries.map((s) => s.startWeek));
      const maxFinish = Math.max(...entries.map((s) => s.finishWeek));
      if (Math.abs(phase.startWeek - minStart) > ROUND_EPS || Math.abs(phase.finishWeek - maxFinish) > ROUND_EPS) {
        failures.push({
          check: "phase_reconciliation",
          detail: `${id} phase ${index} window [${phase.startWeek}, ${phase.finishWeek}] != schedule [${minStart}, ${maxFinish}]`,
        });
      }
      // "Runs in parallel with the previous phase" must survive contact with
      // the sequence printed beside it. A phase that waits on the previous
      // phase's output is sequenced by it, and a sliver of calendar overlap
      // is not concurrency — both used to set the flag, so the summary said
      // "A, then B, then C" while every row claimed to run in parallel
      // (evaluator panel: designer, VP).
      if (phase.parallelWithPrevious) {
        if (index === 0) {
          failures.push({ check: "phase_parallel_honesty", detail: `${id} phase 0 claims a predecessor` });
        } else {
          if (dependsOnTransitively(e.phases, index, index - 1)) {
            failures.push({
              check: "phase_parallel_honesty",
              detail: `${id} phase ${index} claims to run in parallel with phase ${index - 1} it depends on`,
            });
          }
          const previous = e.phases[index - 1];
          const overlap =
            Math.min(phase.finishWeek, previous.finishWeek) -
            Math.max(phase.startWeek, previous.startWeek);
          const shorter = Math.min(
            phase.finishWeek - phase.startWeek,
            previous.finishWeek - previous.startWeek,
          );
          if (shorter > 0.05 && overlap < 0.5 * shorter - ROUND_EPS) {
            failures.push({
              check: "phase_parallel_honesty",
              detail: `${id} phase ${index} claims parallel on ${overlap.toFixed(2)}wk overlap of a ${shorter.toFixed(2)}wk phase`,
            });
          }
        }
      }
    });
    if (e.phases.length > 0) {
      for (const band of ["optimistic", "expected", "pessimistic"] as const) {
        const phaseSum = e.phases.reduce((sum, p) => sum + p.cost[band], 0);
        if (Math.abs(phaseSum - e.cost.total[band]) > ROUND_EPS) {
          failures.push({
            check: "phase_reconciliation",
            detail: `${id} ${band}: phase costs sum ${phaseSum} != total ${e.cost.total[band]}`,
          });
        }
      }
    }
  }

  // --- Risk and confidence in range. ---
  if (e.risk < 0 || e.risk > 1) failures.push({ check: "risk_range", detail: `${id} risk ${e.risk}` });
  if (e.confidence < 0 || e.confidence > 1) failures.push({ check: "confidence_range", detail: `${id} confidence ${e.confidence}` });

  // --- Schedule consistency (expected pass). ---
  const byId = new Map(e.timeline.schedule.map((s) => [s.packetId, s]));
  const packetById = new Map(e.plan.packets.map((p) => [p.id, p]));
  let maxFinish = 0;
  for (const entry of e.timeline.schedule) {
    if (entry.startWeek < -EPS) failures.push({ check: "schedule", detail: `${id}/${entry.packetId} negative start` });
    if (entry.finishWeek < entry.startWeek - EPS) {
      failures.push({ check: "schedule", detail: `${id}/${entry.packetId} finishes before it starts` });
    }
    maxFinish = Math.max(maxFinish, entry.finishWeek);
    for (const dep of packetById.get(entry.packetId)?.dependencies ?? []) {
      const depEntry = byId.get(dep);
      if (depEntry && entry.startWeek < depEntry.finishWeek - ROUND_EPS) {
        failures.push({
          check: "schedule_dependency",
          detail: `${id}/${entry.packetId} starts ${entry.startWeek} before dep ${dep} finishes ${depEntry.finishWeek}`,
        });
      }
    }
    if (entry.onCriticalPath && entry.slackWeeks > ROUND_EPS) {
      failures.push({ check: "critical_path", detail: `${id}/${entry.packetId} on critical path with slack` });
    }
  }
  if (e.timeline.schedule.length > 0 && Math.abs(maxFinish - e.timeline.durationWeeks.expected) > ROUND_EPS) {
    failures.push({
      check: "duration_matches_schedule",
      detail: `${id} max finish ${maxFinish} != expected duration ${e.timeline.durationWeeks.expected}`,
    });
  }

  // --- Policy gates re-derived from raw facts. Comparisons mirror the
  //     gates EXACTLY (strict >, no epsilon): both sides consume identical
  //     floats, so any epsilon here would only mask knife-edge divergence.
  const policy = inputs.policy;
  const codes = new Set(e.policy.rejections.map((r) => r.code));
  const overBudget = policy.budgetUsd !== null && e.cost.total.expected > policy.budgetUsd;
  if (overBudget !== codes.has("BUDGET_EXCEEDED")) {
    failures.push({ check: "policy_budget", detail: `${id} overBudget=${overBudget} but code=${codes.has("BUDGET_EXCEEDED")}` });
  }
  const overDeadline =
    policy.deadlineWeeks !== null && e.timeline.durationWeeks.expected > policy.deadlineWeeks;
  if (overDeadline !== codes.has("DEADLINE_EXCEEDED")) {
    failures.push({ check: "policy_deadline", detail: `${id} overDeadline=${overDeadline} but code=${codes.has("DEADLINE_EXCEEDED")}` });
  }
  const internHeads = e.plan.resources
    .filter((r) => r.profile.type === "intern")
    .reduce((sum, r) => sum + r.quantity, 0);
  if ((internHeads > policy.maxSupportedInterns) !== codes.has("TOO_MANY_INTERNS")) {
    failures.push({ check: "policy_interns", detail: `${id} internHeads=${internHeads} max=${policy.maxSupportedInterns}` });
  }
  // Reviewer capacity is a SCHEDULING constraint: the timeline runs review
  // steps at the reviewers' weekly budget, so a tight budget lengthens the
  // plan rather than removing it. The ONLY hard case is capacity a schedule
  // cannot stretch into — zero — on a plan whose work needs review. (Before
  // this, "demand exceeds capacity" removed the plan, which contradicted the
  // schedule the engine had just computed and hard-rejected every plan at a
  // low declared capacity with deadline and budget headroom to spare.)
  const reviewHoursExpected = Object.values(e.plan.reviewChains)
    .flat()
    .reduce((sum, step) => sum + step.hours.expected, 0);
  const reviewPerWeek =
    e.timeline.durationWeeks.expected > 0
      ? reviewHoursExpected / e.timeline.durationWeeks.expected
      : reviewHoursExpected;
  const reviewerBlocked =
    policy.reviewCapacityDeclared !== false &&
    reviewPerWeek > 0 &&
    policy.reviewerHoursPerWeekAvailable <= 0;
  if (reviewerBlocked !== codes.has("REVIEWER_CAPACITY_EXCEEDED")) {
    failures.push({
      check: "policy_reviewer_capacity",
      detail: `${id} reviewPerWeek=${reviewPerWeek.toFixed(4)} available=${policy.reviewerHoursPerWeekAvailable} expectedBlocked=${reviewerBlocked} code=${codes.has("REVIEWER_CAPACITY_EXCEEDED")}`,
    });
  }

  // The typed reviewer-bound signal must match the counterfactual it is
  // DEFINED by: a plan is reviewer-bound exactly when materially more review
  // capacity materially shortens it. Surfaces read this flag to decide
  // whether to name a review bottleneck and offer "add review capacity", so
  // an unearned true is a lever that does nothing — and an unearned false
  // hides the only lever that works.
  //
  // The previous invariant asserted the OLD definition (review waits dominate
  // the schedule's waits) and so passed on both of the reported inversions:
  // wait bookkeeping cannot see review that sits on the critical path without
  // queueing, and it over-counts queueing that is an artifact of the order
  // reviews are committed in.
  const wait = e.timeline.capacityWait;
  const relief = wait.moreReviewCapacity;
  if (wait.reviewWaitWeeks > wait.totalWaitWeeks + ROUND_EPS) {
    failures.push({
      check: "capacity_wait_consistency",
      detail: `${id} reviewWait ${wait.reviewWaitWeeks} > totalWait ${wait.totalWaitWeeks}`,
    });
  }
  // No item can wait longer than the plan it sits inside. The shipped false
  // positive booked 2.97 review-wait weeks across 2 items of a 2.6-week
  // schedule — an average wait longer than the whole plan.
  const waitingItems = Math.max(1, wait.reviewWaitingPacketCount);
  if (wait.reviewWaitWeeks / waitingItems > e.timeline.durationWeeks.expected + ROUND_EPS) {
    failures.push({
      check: "capacity_wait_consistency",
      detail: `${id} averages ${(wait.reviewWaitWeeks / waitingItems).toFixed(2)} review-wait weeks per waiting item inside a ${e.timeline.durationWeeks.expected}-week plan`,
    });
  }
  if (relief) {
    // More review capacity is never a longer plan.
    if (relief.durationWeeks > e.timeline.durationWeeks.expected + ROUND_EPS) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} finishes later (${relief.durationWeeks}) with ${relief.multiplier}x review capacity than without (${e.timeline.durationWeeks.expected})`,
      });
    }
    if (wait.reviewerBound && relief.savedShare <= 0) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} claims reviewer-bound while ${relief.multiplier}x review capacity saves nothing`,
      });
    }
    // Reviewer-bound must be the counterfactual's verdict, not a second
    // opinion about it: nothing may be called reviewer-bound while relief is
    // immaterial, and nothing may be called free of it while relief is large.
    // The reported figures are rounded (share to 3 dp, weeks to 2), so a plan
    // sitting exactly on a threshold cannot be judged from them; only clear
    // disagreement is a failure.
    const clearlyMaterial = relief.savedShare > 0.1505 && relief.savedWeeks > 0.505;
    const clearlyImmaterial = relief.savedShare < 0.1495 || relief.savedWeeks < 0.495;
    if (!wait.reviewerBound && clearlyMaterial) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} denies being reviewer-bound while ${relief.multiplier}x review capacity takes ${Math.round(relief.savedShare * 100)}% (${relief.savedWeeks}w) off it`,
      });
    }
    if (wait.reviewerBound && clearlyImmaterial) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} claims reviewer-bound while ${relief.multiplier}x review capacity takes only ${Math.round(relief.savedShare * 100)}% (${relief.savedWeeks}w) off it`,
      });
    }
  }
  // Per-item and plan-level attribution are one fact: a plan that is not
  // reviewer-bound cannot hold items whose phase badge says it is.
  const constrained = wait.reviewConstrainedPacketIds ?? [];
  if (!wait.reviewerBound && constrained.length > 0) {
    failures.push({
      check: "capacity_wait_consistency",
      detail: `${id} is not reviewer-bound but marks ${constrained.length} items review-constrained`,
    });
  }
  const constrainableIds = new Set(e.plan.packets.map((p) => p.id));
  for (const packetId of constrained) {
    if (!constrainableIds.has(packetId)) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} marks unknown item ${packetId} review-constrained`,
      });
    }
  }
  if (wait.totalWaitWeeks <= 0 && wait.waitingPacketCount > 0) {
    failures.push({
      check: "capacity_wait_consistency",
      detail: `${id} reports ${wait.waitingPacketCount} waiting items with no wait time`,
    });
  }

  // The MINIMUM review capacity that meets the deadline is a RECOMMENDATION
  // the customer types into a form, so it has to survive being acted on:
  // the run named must genuinely meet the deadline, the figure must be one
  // the product accepts, and it may never sit below what the org already
  // declares (raising review capacity is the lever this product offers;
  // lowering it is not one, so a "minimum" under the declared figure would
  // be an answer to a question nothing asks).
  const minimum = wait.reviewCapacityToMeetDeadline;
  if (minimum) {
    if (policy.deadlineWeeks === null) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} names ${minimum.hoursPerWeek} review h/wk as meeting a deadline with no deadline target set`,
      });
    } else if (minimum.durationWeeks > policy.deadlineWeeks + ROUND_EPS) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} names ${minimum.hoursPerWeek} review h/wk as meeting a ${policy.deadlineWeeks}-week deadline, but that run finishes in ${minimum.durationWeeks}`,
      });
    }
    if (minimum.hoursPerWeek > REVIEW_CAPACITY_SEARCH_CAP_HOURS_PER_WEEK + ROUND_EPS) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} names ${minimum.hoursPerWeek} review h/wk, above the ${REVIEW_CAPACITY_SEARCH_CAP_HOURS_PER_WEEK} the product accepts`,
      });
    }
    // Reported figures are rounded to 2dp; only a clear shortfall is a bug.
    if (minimum.hoursPerWeek < policy.reviewerHoursPerWeekAvailable - 0.011) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} names ${minimum.hoursPerWeek} review h/wk, below the ${policy.reviewerHoursPerWeekAvailable} already declared`,
      });
    }
    // ...and a plan already inside its deadline is never told to raise it.
    const insideDeadline =
      policy.deadlineWeeks !== null && e.timeline.durationWeeks.expected <= policy.deadlineWeeks;
    if (insideDeadline && minimum.hoursPerWeek > policy.reviewerHoursPerWeekAvailable + 0.011) {
      failures.push({
        check: "capacity_wait_consistency",
        detail: `${id} meets its ${policy.deadlineWeeks}-week deadline at ${policy.reviewerHoursPerWeekAvailable} review h/wk but names ${minimum.hoursPerWeek} as the minimum`,
      });
    }
  }

  // --- Sanity ceiling on durations: nothing the engine reports should be
  //     centuries long. The pre-fix engine produced ~1e11-week schedules
  //     when review capacity degenerated to the 1e-9 clamp. ---
  if (e.timeline.durationWeeks.pessimistic > 5200) {
    failures.push({
      check: "duration_sane",
      detail: `${id} pessimistic duration ${e.timeline.durationWeeks.pessimistic} weeks (> a century)`,
    });
  }

  return failures;
}

export function formatFailures(failures: CheckFailure[]): string {
  return failures.map((f) => `[${f.check}] ${f.detail}`).join("\n");
}
