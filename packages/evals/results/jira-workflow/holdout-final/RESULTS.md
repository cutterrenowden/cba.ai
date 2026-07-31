# Synthetic-Jira workflow results — run 2026-07-30T01-32-43

All workspaces are synthetic fixtures and all reviewers are simulated. Nothing here establishes production Jira integration quality, real customer validation, or real-world forecasting accuracy.

## Provenance

- fixturesVersion: 1.0.0
- promptVersion: planning-v3
- engineVersion: plan-engine-v1
- llmModel: claude-sonnet-4-5
- llmProvider: anthropic
- pricingFetchedAt: 2026-07-29T23:27:12.997Z
- gitCommit: bdd2b6c
- generatedAt: 2026-07-30T01:44:18.837Z
- synthetic: true

## Pipeline runs

| Workspace | Set | Jira path | Backlog (LLM) path | Objective checks | Rerun consistency |
|---|---|---|---|---|---|
| ecommerce-replatform | holdout | review_required; rec engineer_only@0.7; 7c/1r; 1q | review_required; rec engineer_only@0.7; 30p; 31 calls/48834tok | 1/1 | n/a |
| ml-experimentation | holdout | review_required; rec ai_heavy@0.7; 6c/0r; 4q | review_required; rec engineer_only@0.7; 18p; 19 calls/26292tok | 4/5 (failing: profiling:MLX-801:aiSuitability<=0.5) | n/a |

## Simulated reviews — holdout-jira (model claude-sonnet-4-5)

| Workspace | VP verdict | EM verdict | Blockers | Majors | Disagreements |
|---|---|---|---|---|---|
| ecommerce-replatform | would_not_use | would_not_use | 9 | 8 | 4 |
| ml-experimentation | would_not_use | would_not_use | 9 | 9 | 3 |

Highest-confidence actions across workspaces:

- [ecommerce-replatform] Add explicit definition of risk metric including what it measures and how it's calculated
- [ecommerce-replatform] Provide work breakdown showing specific work packets, effort estimates per packet, and dependencies
- [ecommerce-replatform] Explain what work is included in 70% scope vs what is cut and validate this meets the stated goal
- [ecommerce-replatform] Calibrate effort estimates using at least 3 logged outcomes from similar past work before presenting cost/duration projections
- [ecommerce-replatform] Remove or clearly explain the $430k program budget vs $90k-$223k option cost discrepancy
- [ml-experimentation] Fix the deterministic planning layer to ensure engineering labor cost is never zero when human execution or oversight is required for code delivery
- [ml-experimentation] Add explicit validation that prevents plan generation when effort estimates are uncalibrated (0 logged outcomes) or when critical work items lack estimates
- [ml-experimentation] Require scope reduction decisions (70% vs 100%) to explicitly document which work items are cut and validate goal achievement at reduced scope
- [ml-experimentation] Add definitions for all metrics (risk, confidence) in the explanation layer with thresholds for acceptable values
- [ml-experimentation] Implement visual flagging in the product presentation layer for anomalous values (zero costs, extreme sensitivity, low confidence) that require human attention
