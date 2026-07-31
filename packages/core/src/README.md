# `@cba/core` source

Implementation files for the deterministic planning engine and safety gates.

Prefer the package-level docs: [../README.md](../README.md).

| File | Role |
|---|---|
| `validation.ts` | `ValidationError` + shared numeric assertions |
| `safety.ts` | Prohibited-data / misuse / export gates |
| `plan/triplet.ts` | Optimistic/expected/pessimistic arithmetic (documented approximation; Monte Carlo slot) |
| `plan/types.ts` | Execution-plan types + structural invariants (throwing) |
| `plan/cost.ts` | Cost buckets: labor, AI, mentor, reviewer, QA, security review, coordination, rework |
| `plan/capacity.ts` | Utilization, mentor/reviewer bottlenecks, intern + AI absorption limits |
| `plan/timeline.ts` | Greedy DAG scheduling with resource leveling; reviewer-bound detection |
| `plan/policy.ts` | Structured policy rejections (kept, never silently dropped) |
| `plan/scenario.ts` | Template-based candidate generation, Pareto front, ranking |
| `plan/sensitivity.ts` | One-at-a-time sweeps + recompute multipliers |
| `index.ts` | Barrel export |
| `*.test.ts` | Unit and golden tests |
