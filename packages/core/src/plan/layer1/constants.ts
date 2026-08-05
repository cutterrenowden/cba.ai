/**
 * Layer-1 constants shared across stages.
 *
 * Deliberately NOT re-exported from `layer1/index.ts`: `MIN_AGENT_HOURS_PER_AI_ITEM`
 * is already public through `ai-usage.ts` (and `timeline.ts` imports it from
 * there), and a package that `export *`s both modules would see the same name
 * twice. One public path, one definition.
 */

/**
 * Floor on work-driven operating hours: no AI-assigned item is delivered,
 * verified, and revised in under an hour of agent operating time. Keeps
 * zero/near-zero effort estimates from collapsing the workload to nothing.
 *
 * Re-exported by `ai-usage.ts` because the SCHEDULER honors the same floor
 * (timeline.ts): a plan may not schedule an AI item in less operating time
 * than the estimate bills for it, or the schedule and the feasibility read
 * disagree.
 */
export const MIN_AGENT_HOURS_PER_AI_ITEM = 1;
