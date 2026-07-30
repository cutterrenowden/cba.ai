# Synthetic-Jira workflow results — run 2026-07-30T03-13-35

All workspaces are synthetic fixtures and all reviewers are simulated. Nothing here establishes production Jira integration quality, real customer validation, or real-world forecasting accuracy.

## Provenance

- fixturesVersion: 1.0.0
- promptVersion: planning-v3
- engineVersion: plan-engine-v1
- llmModel: null
- llmProvider: null
- pricingFetchedAt: 2026-07-29T23:27:12.997Z
- gitCommit: 05a265b
- generatedAt: 2026-07-30T03:13:39.265Z
- synthetic: true

## Pipeline runs

| Workspace | Set | Jira path | Backlog (LLM) path | Objective checks | Rerun consistency |
|---|---|---|---|---|---|
| payments-platform | dev | review_required; rec engineer_only@0.7; 6c/0r; 5q | — | 8/8 | n/a |
| data-migration | dev | review_required; rec ai_heavy@0.7; 8c/0r; 2q | — | 2/2 | n/a |
| mobile-release | dev | failed; rec none; 0c/0r; 12q | — | 8/8 | n/a |
| platform-sre | dev | review_required; rec engineer_only@0.7; 3c/3r; 3q | — | 4/5 (failing: profiling:SRE-419:aiSuitability<=0.5) | n/a |
| security-compliance | regression | review_required; rec balanced_hybrid@0.7; 4c/2r; 1q | — | 5/5 | n/a |
| greenfield-prototype | regression | review_required; rec engineer_only@0.7; 2c/0r; 22q | — | 17/17 | n/a |

## Simulated reviews — trust-jira (model claude-sonnet-4-5)

| Workspace | VP verdict | EM verdict | Blockers | Majors | Disagreements |
|---|---|---|---|---|---|
| data-migration | would_not_use | would_not_use | 7 | 10 | 3 |
| greenfield-prototype | would_not_use | would_not_use | 7 | 10 | 3 |
| mobile-release | would_not_use | would_not_use | 8 | 9 | 3 |
| payments-platform | would_not_use | would_not_use | 6 | 11 | 1 |
| platform-sre | would_not_use | would_not_use | 8 | 8 | 4 |
| security-compliance | would_not_use | would_not_use | 8 | 10 | 5 |

Highest-confidence actions across workspaces:

- [data-migration] Block export until at least 3 logged outcomes are available to calibrate effort estimates (both reviewers, blocker severity)
- [data-migration] Require actual backlog work items (MIG-xxx tickets) instead of defaults before generating recommendations (both reviewers, blocker severity)
- [data-migration] Surface critical warnings (uncalibrated estimates, missing work items, heuristic profiles) as decision blockers at top of document, not buried in Assumptions section
- [data-migration] Require explicit statement of reviewer capacity assumption and validation from team before recommending AI-heavy approach (Reviewer B blocker, Reviewer A major)
- [data-migration] Provide business impact analysis for the 9 deferred items before recommending 70% scope cut (both reviewers, blocker/major severity)
- [greenfield-prototype] Require actual effort estimates for all 16 work items before presenting cost/timeline projections as actionable
- [greenfield-prototype] Add prominent warning at document top stating all estimates are defaulted and projections are exploratory only
- [greenfield-prototype] Include descriptions of all work items (not just ticket IDs) so scope cuts are comprehensible
- [greenfield-prototype] Configure review capacity or remove reviewer time costs from projections until capacity is known
- [greenfield-prototype] Investigate why AI token costs are $0 and correct the model or explain the assumption
- [mobile-release] Provide context for dependency cycle: show item titles/descriptions for MOB-311 and MOB-312, suggest which link is likely incorrect based on task semantics
- [mobile-release] Implement partial planning: analyze and plan the subset of work with estimates, show what's blocked separately, indicate coverage percentage
- [mobile-release] Add critical path analysis: identify which unestimated items block the Sep 25 goal vs. which are deferrable, prioritize estimation work
- [mobile-release] Define and explain policy gates: list what gates exist, which failed, why they failed, and whether they're negotiable constraints
- [mobile-release] Provide deadline feasibility assessment: even without complete data, indicate if 8 weeks is aggressive/reasonable/conservative based on known scope and typical velocity
- [payments-platform] Require all work items to have effort estimates before generating cost/duration projections (block on missing PAY-105, PAY-111, PAY-121, PAY-129)
- [payments-platform] Collect at least 3 logged outcomes to calibrate estimates before presenting dollar figures as decision-ready
- [payments-platform] Surface missing estimates and open clarification questions as blockers at the top of the document, not buried at the bottom
- [payments-platform] Define and document what 'Low' and 'Moderate' risk mean in the explanation layer
- [payments-platform] Either explain why QA/security/mentoring are $0 or model them explicitly in the cost breakdown
- [platform-sre] Fix the $200 arithmetic error in cost breakdown (deterministic_planning layer)
- [platform-sre] Obtain actual effort estimates for SRE-409 and SRE-417 before presenting plan (missing_info_handling layer)
- [platform-sre] Remove contradictory approval status: either mark as draft requiring review or remove 'Decision support only' disclaimer (product_presentation layer)
- [platform-sre] Front-load uncalibrated estimates warning prominently, ideally before the recommendation (product_presentation layer)
- [platform-sre] Import actual backlog work items to validate 70% scope claim (jira_normalization layer)
- [security-compliance] Add explicit statement of whether deferred items HEL-516, 517, 502, 504, 506, 508, 510 are mock-audit findings and whether deferral violates the goal
- [security-compliance] Front-load warning that estimates are uncalibrated defaults with zero validation before presenting specific cost/duration numbers
- [security-compliance] Include work breakdown showing what the 20 items are, what work they involve, and how they map to cost
- [security-compliance] Remove or explain synthetic/test data markers (eval-security-compliance email, 'exercise the review-gated export path') if this is production output
- [security-compliance] Explain what differentiates 'Balanced hybrid' from 'Engineer-led' options and why $3,783 savings justifies the recommendation
