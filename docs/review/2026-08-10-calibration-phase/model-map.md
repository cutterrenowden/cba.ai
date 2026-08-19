# Model map (condensed): where each measured finding lands

Full inventory derived from code survey; locations verified. Layers:
A execution, B task workload, C repository/context, D team/resources,
E plan/scheduling, F pricing.

## Entry point and chain
`generateScenarios(inputs)` (packages/core/src/plan/scenario.ts:323) ->
templates -> computeTimeline -> estimateAiUsage (Layer1 infer -> Layer2
cost -> Layer3 validate, bounded revision) -> computePlanCost ->
evaluatePlanPolicy -> Pareto/selection. Engine plan-engine-v13.

## The separation (the phase's central product-safety question)
- Calendar -> consumption: SEVERED. agentHours = max(aiEffort x ahpeh,
  items x 1h) (layer1/agent-intensity.ts:102-105); calendarCapacityHours is
  informational only; Layer-3 monotonicity probes fail if stretching or
  compressing the schedule changes tokens/cost; pinned by
  duration-independence tests. Only coordination, mentor, and subscription
  cost lines are calendar-bound.
- AI speed -> calendar: COUPLED through exactly one seam:
  aiExecutionCapacityFrom(benchmarks) (timeline.ts:70-81, 676-683): weekly
  AI effort capacity = agents x 8 x 5 / agentHoursPerEffortHour, the SAME
  benchmarks object the estimator bills with (scenario.ts:1179-1206).
  Faster agents shrink AI execution spans until dependencies and review
  capacity bind; review hours (reviewFraction x effort), human labor,
  orchestration (0.15h per AI effort-h), and routing are all effort-based
  and speed-invariant. Verified empirically by the large-plan suite.

## Layer A constants (the calibration targets), all in
DEFAULT_AI_USAGE_BENCHMARKS (ai-usage.ts:307-322) unless noted
| Constant | Value | Live-evidence verdict |
|---|---|---|
| agentHoursPerEffortHour | {1.2, 2, 4} | falsified ~200x (11/11 runs) |
| loopsPerHourByComplexity | {10, 8, 6}/h | falsified as a TIME rate (~200-580 requests/h measured) |
| perLoopTokens.cachedRead | {30k, 50k, 80k} | consistent at one repo (52-67k/request) |
| perLoopTokens.uncachedInput + tool | 6k + 10k recurring | composition falsified under cache-first harness (~2 uncached tokens/request) |
| perLoopTokens.output | {1.5k, 2.5k, 4k} | order right; scales with prescribed content (0.4-1.7k measured) |
| cacheWriteFractionOfCachedRead | 0.12 | consistent (11.3% measured) |
| retryDebug x reviewIteration | 1.3 x 1.12 | untested (no denials, no review loops) |
| topDownBurnPerAgentHour | {300k, 500k, 900k} | falsified (13.2-33.4M/h) |
| MIN_AGENT_HOURS_PER_AI_ITEM (layer1/constants.ts:20) | 1h floor, shared by estimator AND scheduler | contradicted (~0.04h/item); BINDS any small-anchor override (sandbox-demonstrated) |
| Layer-3 hard bounds (ai-usage.ts:325-414) | BURN_CEIL 5M etc., deliberately NOT overridable | 5M ceiling falsified; blocks measured-true overrides (validation -> unresolved) |
| calibration ingestion gate (ai-actuals.ts) | burn plausible in [50k, 5M], >=3 samples | would REJECT the measured burns |

## Layers B/C highlights
AI-assigned effort (engineering-effort.ts) is the quantity the whole
forecast is proportional to - benchmarks anchored the hours->tokens
mapping, not backlog estimates. Repo mapping (repo-signals.ts:244-279):
context = clamp(50k + 20k x log10(loc/60k), 15k, 200k) x structural;
single size point measured (~55k mapped vs 52-67k/request observed);
slope untested. A context-calibration inversion path exists
(repo-signals.ts:402-474) but is not wired into scenario.ts.

## Layers D/E/F: untouched by live evidence
Scheduling (greedy DAG list-scheduling, 3 passes), review lanes and
reviewer-bound counterfactuals, policy routing/hard gates, scope deferral,
phases (presentation-only), capacity, pricing composition (partition
proof input = uncached + tool). The live benchmark measures NONE of this;
the large-plan suite now protects it mechanically.

## Override surface
costConfig.aiUsageBenchmarks reaches BOTH estimator and scheduler -- the
sandbox seam. NOT overridable: Layer-3 validator constants,
MIN_AGENT_HOURS_PER_AI_ITEM, OPERATING_HOURS_PER_ITEM, repo-mapping
constants (deliberate: "a bad benchmark override cannot silence its own
validator").
