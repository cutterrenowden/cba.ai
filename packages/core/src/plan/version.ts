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
export const PLAN_ENGINE_VERSION = "plan-engine-v6";
