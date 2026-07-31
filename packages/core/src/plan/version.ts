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
export const PLAN_ENGINE_VERSION = "plan-engine-v2";
