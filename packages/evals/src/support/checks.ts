/**
 * Independent re-derivations of the engine's own claims. Each check
 * recomputes an invariant from raw outputs rather than trusting the
 * engine's annotations — a check that shares the implementation under test
 * proves nothing.
 */
import type { Triplet } from "@cba/contracts";
import type { EvaluatedPlan, ScenarioInputs, ScenarioSet } from "@cba/core";
import { generateScenarios } from "@cba/core";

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

  // --- Policy partition: candidates allowed, rejected not. ---
  for (const c of set.candidates) {
    if (!c.policy.allowed) failures.push({ check: "partition", detail: `${c.plan.id} in candidates but not allowed` });
  }
  for (const r of set.rejected) {
    if (r.policy.allowed) failures.push({ check: "partition", detail: `${r.plan.id} in rejected but allowed` });
    if (r.policy.rejections.length === 0) {
      failures.push({ check: "rejection_reasons", detail: `${r.plan.id} rejected with no reason` });
    }
  }

  // --- Pareto: recompute dominance from scratch. ---
  for (const a of set.candidates) {
    const dominators = set.candidates
      .filter((b) => b !== a)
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

  // --- Recommendation + named picks. ---
  if (set.candidates.length > 0) {
    if (!set.recommendedPlanId) {
      failures.push({ check: "recommendation", detail: "candidates exist but no recommendation" });
    } else if (!set.candidates.some((c) => c.plan.id === set.recommendedPlanId)) {
      failures.push({ check: "recommendation", detail: "recommended plan is not a candidate" });
    } else {
      const recommended = set.candidates.find((c) => c.plan.id === set.recommendedPlanId)!;
      if (set.candidates.some((c) => c.paretoOptimal) && !recommended.paretoOptimal) {
        failures.push({
          check: "recommendation_pareto",
          detail: "a Pareto-optimal candidate exists but the recommendation is dominated",
        });
      }
    }
    const argmin = (key: (e: EvaluatedPlan) => number) =>
      set.candidates.reduce((best, e) => (key(e) < key(best) ? e : best)).plan.id;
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
  } else if (set.recommendedPlanId !== null) {
    failures.push({ check: "recommendation", detail: "no candidates but a recommendation exists" });
  }

  return failures;
}

export function checkEvaluatedPlan(inputs: ScenarioInputs, e: EvaluatedPlan): CheckFailure[] {
  const failures: CheckFailure[] = [];
  const id = e.plan.id;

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
  const reviewHoursExpected = Object.values(e.plan.reviewChains)
    .flat()
    .reduce((sum, step) => sum + step.hours.expected, 0);
  const reviewPerWeek =
    e.timeline.durationWeeks.expected > 0
      ? reviewHoursExpected / e.timeline.durationWeeks.expected
      : reviewHoursExpected;
  if ((reviewPerWeek > policy.reviewerHoursPerWeekAvailable) !== codes.has("REVIEWER_CAPACITY_EXCEEDED")) {
    failures.push({
      check: "policy_reviewer_capacity",
      detail: `${id} reviewPerWeek=${reviewPerWeek.toFixed(4)} available=${policy.reviewerHoursPerWeekAvailable}`,
    });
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
