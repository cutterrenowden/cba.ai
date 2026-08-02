/**
 * Version of the deterministic planning engine's FORMULAS, stamped on every
 * analysis so a later reader can tell which engine semantics produced it.
 *
 * Bump this when any change alters engine output for identical
 * ScenarioInputs (cost formulas, planner templates, risk weights, scope
 * ladder, sensitivity probes, default constants). The golden corpus in
 * @cba/evals pins outputs for the current version: if goldens move while
 * this string does not, the change is either a bug or an unversioned
 * formula change — both must be fixed before merging.
 */
/**
 * plan-engine-v7 — the reviewer-bound signal becomes a counterfactual, and
 * wait bookkeeping stops charging idle time to capacity:
 *
 *  - `timeline.capacityWait.reviewerBound` is now decided by re-running the
 *    expected pass at 4x review capacity: true when that takes >=15% AND
 *    >=0.5 weeks off the plan. The previous wait-ratio definition
 *    (`reviewWait >= totalWait / 2`) inverted at BOTH extremes of declared
 *    review capacity — it named a review bottleneck on a plan with 200
 *    declared h/week (4.7% used) and denied one on the same plan stretched
 *    2.5x-22x by review scarcity, because a dependency chain puts review on
 *    the critical path without ever queueing. Two evaluators reproduced both
 *    independently on the rendered app.
 *  - `capacityWait` gains `moreReviewCapacity` (the counterfactual itself)
 *    and `reviewConstrainedPacketIds` (its per-item form, which the phase
 *    badge now reads instead of the execution-contention flag).
 *  - A recorded "wait" is now the overlap with the resource's REAL occupancy
 *    rather than the whole gap to its next-free pointer, and waits under
 *    0.05 weeks are not reported. The pointer moves in topological packet
 *    order, so the raw gap counted hours a reviewer spent idle: the fixture
 *    plan booked 2.97 review-wait weeks inside a 2.6-week schedule.
 *
 * No cost, duration, risk, phase count, phase-parallel flag, recommendation,
 * named pick, or target overage moved anywhere in the golden corpus. What
 * moved: `reviewerBound` false -> true on 23 of the corpus's plans (0 the
 * other way), and 5 review-wait figures.
 *
 * plan-engine-v6 — review capacity becomes a scheduling constraint, and the
 * reviewer-bound / phase-parallel signals become typed facts:
 *
 *  - REVIEWER_CAPACITY_EXCEEDED is hard only at ZERO declared capacity. A
 *    plan whose review demand exceeds capacity stretches to fit it (the
 *    timeline already modelled this) instead of being removed, so candidate
 *    vs rejected membership changes for those inputs.
 *  - `timeline.capacityWait` is a new output: typed wait facts including
 *    `reviewerBound`, replacing prose-matching at the surfaces.
 *  - `phase.parallelWithPrevious` is true only on genuine, non-dependent
 *    overlap (97 of 133 non-first phases in the dev corpus were flagged
 *    parallel before; 26 after, all flips true -> false).
 *
 * No pinned NUMBER moved: the golden diff for this bump is purely additive.
 */
export const PLAN_ENGINE_VERSION = "plan-engine-v7";
