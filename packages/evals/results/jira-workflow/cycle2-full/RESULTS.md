# Synthetic-Jira workflow results — run 2026-07-30T00-08-40

All workspaces are synthetic fixtures and all reviewers are simulated. Nothing here establishes production Jira integration quality, real customer validation, or real-world forecasting accuracy.

## Provenance

- fixturesVersion: 1.0.0
- promptVersion: planning-v3
- engineVersion: plan-engine-v1
- llmModel: claude-sonnet-4-5
- llmProvider: anthropic
- pricingFetchedAt: 2026-07-29T23:27:12.997Z
- gitCommit: 030e5c0
- generatedAt: 2026-07-30T01:10:37.817Z
- synthetic: true

## Pipeline runs

| Workspace | Set | Jira path | Backlog (LLM) path | Objective checks | Rerun consistency |
|---|---|---|---|---|---|
| payments-platform | dev | review_required; rec engineer_only@0.7; 6c/0r; 5q | review_required; rec engineer_only@0.7; 34p; 35 calls/47879tok | 8/8 | run2: scenarioSet,warnings,clarifications |
| data-migration | dev | review_required; rec ai_heavy@0.7; 8c/0r; 2q | review_required; rec engineer_only@0.7; 26p; 27 calls/34367tok | 2/2 | run2: scenarioSet,clarifications |
| mobile-release | dev | failed; rec none; 0c/0r; 12q | failed; rec none; 24p; 25 calls/32585tok | 8/8 | run2: warnings,clarifications |
| platform-sre | dev | review_required; rec engineer_only@0.7; 3c/3r; 3q | failed; rec none; 22p; 23 calls/31266tok | 5/5 | run2: scenarioSet,warnings,clarifications |
| security-compliance | regression | review_required; rec balanced_hybrid@0.7; 4c/2r; 1q | review_required; rec engineer_only@0.7; 20p; 21 calls/28111tok | 5/5 | run2: scenarioSet,clarifications |
| greenfield-prototype | regression | failed; rec none; 0c/2r; 22q | failed; rec none; 16p; 17 calls/22152tok | 17/17 | run2: scenarioSet,warnings,clarifications |

## Simulated reviews — cycle2-jira (model claude-sonnet-4-5)

| Workspace | VP verdict | EM verdict | Blockers | Majors | Disagreements |
|---|---|---|---|---|---|
| data-migration | would_not_use | would_not_use | 10 | 8 | 3 |
| greenfield-prototype | would_not_use | would_not_use | 6 | 7 | 3 |
| mobile-release | would_not_use | would_not_use | 11 | 3 | 3 |
| payments-platform | would_not_use | would_not_use | 7 | 8 | 5 |
| platform-sre | would_not_use | would_not_use | 7 | 10 | 4 |
| security-compliance | would_not_use | would_not_use | 9 | 10 | 4 |

Highest-confidence actions across workspaces:

- [data-migration] Investigate why engineering labor cost is $0 in the deterministic planning layer for AI-heavy options
- [data-migration] Require work.items context before generating recommendations (missing_info_handling should block or use better defaults)
- [data-migration] Add explanation logic to flag and explain large budget-estimate gaps (>50% variance)
- [data-migration] Redesign product presentation to lead with recommendation, cost vs budget, scope decisions, and top risks
- [data-migration] Implement calibration requirements: block low-confidence recommendations or require explicit override when effort estimates have 0 logged outcomes
- [greenfield-prototype] Replace 'Status: failed' + JSON dump with executive summary: 'Cannot generate plan. Root cause: review capacity not configured. Next step: provide team.reviewCapacity in company context or confirm engineers self-review.'
- [greenfield-prototype] Move the 22 open questions to the top with clear labels: 'BLOCKING: effort estimates for all 16 tasks' vs 'OPTIONAL: historical velocity for calibration'
- [greenfield-prototype] Remove all cost/timeline detail for rejected plans—show only the rejection reason and required fix
- [greenfield-prototype] Fix the review capacity logic: if engineers are assigned to review their own work, their review capacity should equal their availability, not zero
- [greenfield-prototype] Add dependency modeling: require users to specify task dependencies or infer obvious ones (auth → billing, deploy → production) rather than leaving all empty
- [mobile-release] Remove raw JSON dump from user-facing output, replace with plain-language summary
- [mobile-release] Move foundational inputs (org.budgets, work.items, velocity, cycle time) from clarification questions to required prerequisites with validation
- [mobile-release] Implement dependency cycle detection at input validation stage before planning runs
- [mobile-release] Provide specific guidance on resolving detected dependency cycles (show ticket details, suggest merge or break options)
- [mobile-release] Generate partial plans or feasibility assessment even when some data is missing, rather than complete failure
- [payments-platform] Block analysis from running when required effort estimates are missing (4 work items have no estimates)
- [payments-platform] Surface data quality issues (uncalibrated estimates, missing context, low confidence) as blockers before the recommendation, not in assumptions footer
- [payments-platform] Require explicit scope specification when recommending partial scope (what is in the 70% vs deferred 30%)
- [payments-platform] Provide definition and operational meaning for risk metric, or remove it from ranking criteria if unexplainable
- [payments-platform] Fix AI cost model to show non-zero costs for AI-heavy options, or rename options to reflect actual execution model
- [platform-sre] Provide actual effort estimates for SRE-409, SRE-417, and all other work items before re-running analysis
- [platform-sre] Supply work.items context fact to replace defaults with actual scope
- [platform-sre] Add explanation layer output showing why engineer-led is recommended over AI-heavy despite 2.8x cost
- [platform-sre] Expose reviewer capacity assumptions used in the analysis and validate against actual availability
- [platform-sre] Add explicit list of deferred work items (the 30% scope cut) with justification for why they're lowest priority
- [security-compliance] Require actual work.items list with per-item effort estimates before any planning can be validated (both reviewers, blocker severity)
- [security-compliance] Obtain calibrated effort estimates from historical data or expert estimation—current uncalibrated defaults invalidate all cost/timeline projections (both reviewers, blocker severity)
- [security-compliance] Resolve the goal/scope contradiction: either get stakeholder approval to defer 30% of findings with compliance risk assessment, or plan for 100% scope (both reviewers, blocker severity)
- [security-compliance] Surface critical gaps (uncalibrated estimates, missing work items, low confidence, goal contradiction) as blockers at document start, not buried in assumptions (both reviewers agree on presentation issue)
- [security-compliance] Obtain named reviewer commitments with confirmed available hours before assuming reviewer capacity exists (both reviewers, blocker severity)
