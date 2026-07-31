# Synthetic-Jira workflow results — run 2026-07-30T03-14-48

All workspaces are synthetic fixtures and all reviewers are simulated. Nothing here establishes production Jira integration quality, real customer validation, or real-world forecasting accuracy.

## Provenance

- fixturesVersion: 1.0.0
- promptVersion: planning-v3
- engineVersion: plan-engine-v1
- llmModel: null
- llmProvider: null
- pricingFetchedAt: 2026-07-29T23:27:12.997Z
- gitCommit: a275814
- generatedAt: 2026-07-30T03:14:49.705Z
- synthetic: true

## Pipeline runs

| Workspace | Set | Jira path | Backlog (LLM) path | Objective checks | Rerun consistency |
|---|---|---|---|---|---|
| ecommerce-replatform | holdout | review_required; rec ai_heavy@0.7; 7c/1r; 1q | — | 1/1 | n/a |
| ml-experimentation | holdout | review_required; rec ai_heavy@0.7; 6c/0r; 4q | — | 4/5 (failing: profiling:MLX-801:aiSuitability<=0.5) | n/a |

## Simulated reviews — trust-jira (model claude-sonnet-4-5)

| Workspace | VP verdict | EM verdict | Blockers | Majors | Disagreements |
|---|---|---|---|---|---|
| ecommerce-replatform | would_not_use | would_not_use | 7 | 11 | 6 |
| ml-experimentation | would_not_use | would_not_use | 8 | 9 | 4 |

Highest-confidence actions across workspaces:

- [ecommerce-replatform] Require at least 3 logged outcomes before presenting cost/duration estimates as decision-ready
- [ecommerce-replatform] Complete the deferred work list (show all 11 items, not '8 and 3 more')
- [ecommerce-replatform] Remove or relocate the internal review-gating index (explicitly non-calibrated)
- [ecommerce-replatform] Add explicit confirmation whether 70% scope achieves the cutover goal
- [ecommerce-replatform] Surface calibration warnings and sensitivity fragility at top of document, not buried in assumptions/warnings sections
- [ml-experimentation] Require effort estimates for MLX-801, MLX-803, and MLX-810 before generating recommendations
- [ml-experimentation] Surface missing information and critical gaps at the top of the document, not buried in 'Open clarification questions'
- [ml-experimentation] When budget constraint is not binding, explain why scope is being deferred or recommend full-scope options
- [ml-experimentation] Provide functional descriptions of deferred items and impact analysis on stated goals
- [ml-experimentation] Consolidate all calibration warnings (uncalibrated estimates, asserted constants, heuristic profiles) into one prominent callout
