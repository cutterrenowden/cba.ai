/**
 * REGRESSION CASES — golden outputs per dev case.
 *
 * A compact, review-friendly summary of every evaluated plan is pinned to
 * a committed JSON file. Any engine change that moves a number shows up as
 * a readable diff in review — silent drift is impossible.
 *
 * Updating: delete the file(s) under datasets/golden/ and re-run this
 * suite; missing files are regenerated from current engine output and the
 * test tells you it did so. Commit the diff deliberately.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { generateScenarios, type ScenarioSet } from "@cba/core";

import { devCases } from "./datasets/dev-cases";

const GOLDEN_DIR = join(dirname(fileURLToPath(import.meta.url)), "datasets", "golden");

function summarize(set: ScenarioSet) {
  const plan = (e: ScenarioSet["candidates"][number]) => ({
    id: e.plan.id,
    costTotal: e.cost.total,
    durationWeeks: e.timeline.durationWeeks,
    risk: e.risk,
    confidence: e.confidence,
    paretoOptimal: e.paretoOptimal,
    dominatedBy: [...e.dominatedBy].sort(),
    rejectionCodes: e.policy.rejections.map((r) => r.code).sort(),
    tags: [...e.tags].sort(),
    // plan-engine-v3 policy routing, pinned so which packets a template
    // reroutes to humans cannot drift silently.
    policyReroutedPacketIds: [...(e.plan.policyReroutedPacketIds ?? [])].sort(),
    // The ONE canonical reason each human-owned item is not AI-executed.
    // `policyReroutedPacketIds` above answers a NARROWER question (what AI
    // would otherwise have built), and surfaces that used it as the reason
    // contradicted each other on exactly the plans where agents do the most
    // work. Pinned so the governance wording every surface prints cannot
    // drift silently.
    humanOwnershipReasons: e.plan.humanOwnershipReasons ?? null,
    // plan-engine-v2 feasibility-ladder facts, pinned so target-overage
    // arithmetic and classification cannot drift silently.
    withinTargets: e.policy.withinTargets,
    targetOverages: [...e.policy.targetOverages].sort((a, b) =>
      a.target.localeCompare(b.target),
    ),
    // plan-engine-v4 three-layer AI usage estimate, pinned so scale
    // regressions (the retired $2–17 "AI-heavy project") cannot return
    // silently. Null for plans without AI-executed work or a rate source.
    aiUsage: e.aiUsage
      ? {
          totalTokensExpected: Math.round(e.aiUsage.workload.totalTokens.expected),
          validationStatus: e.aiUsage.validation.status,
          attributedTotalExpected:
            Math.round(e.aiUsage.cost.attributedTotal.expected * 100) / 100,
        }
      : null,
    // Execution-phase derivation (additive presentation over the same
    // numbers): pin the band count so phase banding cannot drift silently.
    phaseCount: e.phases.length,
    // ...and the parallel flags, which drive customer-facing sequence copy
    // ("Runs in parallel with the previous phase" vs "A, then B"). Pinning
    // the count alone let the flags flip silently — every phase of a plan
    // the summary described as sequential was marked parallel (evaluator
    // panel: designer, VP).
    phaseParallelWithPrevious: e.phases.map((p) => p.parallelWithPrevious),
    // The typed reviewer-bound signal: the ONE fact that decides whether the
    // page names a review bottleneck and offers "add review capacity". It
    // was previously inferred by matching warning prose, which claimed the
    // bottleneck on plans whose schedule never queued at review; then by a
    // wait ratio, which inverted at both extremes of declared capacity. It is
    // now the verdict of the counterfactual pinned beside it, so a drift in
    // either shows up as a reviewable number rather than as a flipped flag.
    reviewerBound: e.timeline.capacityWait.reviewerBound,
    reviewWaitWeeks: e.timeline.capacityWait.reviewWaitWeeks,
    moreReviewCapacitySavedShare: e.timeline.capacityWait.moreReviewCapacity.savedShare,
    reviewConstrainedPacketCount: e.timeline.capacityWait.reviewConstrainedPacketIds.length,
  });
  return {
    recommendedPlanId: set.recommendedPlanId,
    feasibility: set.feasibility,
    recommendationBasis: set.recommendationBasis,
    named: set.named,
    warnings: set.warnings,
    candidates: set.candidates.map(plan),
    rejected: set.rejected.map(plan),
  };
}

describe("golden regression — dev cases", () => {
  mkdirSync(GOLDEN_DIR, { recursive: true });

  for (const devCase of devCases()) {
    it(devCase.name, () => {
      const current = summarize(generateScenarios(devCase.inputs));
      const file = join(GOLDEN_DIR, `${devCase.name}.json`);
      if (!existsSync(file)) {
        writeFileSync(file, JSON.stringify(current, null, 2) + "\n");
        console.warn(`golden: captured new baseline for ${devCase.name}`);
        return;
      }
      const golden = JSON.parse(readFileSync(file, "utf8"));
      expect(current).toEqual(golden);
    });
  }
});
