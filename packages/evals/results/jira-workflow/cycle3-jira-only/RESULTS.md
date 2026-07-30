# Synthetic-Jira workflow results — run 2026-07-30T01-29-41

All workspaces are synthetic fixtures and all reviewers are simulated. Nothing here establishes production Jira integration quality, real customer validation, or real-world forecasting accuracy.

## Provenance

- fixturesVersion: 1.0.0
- promptVersion: planning-v3
- engineVersion: plan-engine-v1
- llmModel: null
- llmProvider: null
- pricingFetchedAt: 2026-07-29T23:27:12.997Z
- gitCommit: c2e3231
- generatedAt: 2026-07-30T01:29:44.839Z
- synthetic: true

## Pipeline runs

| Workspace | Set | Jira path | Backlog (LLM) path | Objective checks | Rerun consistency |
|---|---|---|---|---|---|
| payments-platform | dev | review_required; rec engineer_only@0.7; 6c/0r; 5q | — | 8/8 | n/a |
| data-migration | dev | review_required; rec ai_heavy@0.7; 8c/0r; 2q | — | 2/2 | n/a |
| mobile-release | dev | failed; rec none; 0c/0r; 12q | — | 8/8 | n/a |
| platform-sre | dev | review_required; rec engineer_only@0.7; 3c/3r; 3q | — | 4/5 (failing: profiling:SRE-419:aiSuitability<=0.5) | n/a |
| security-compliance | regression | review_required; rec balanced_hybrid@0.7; 4c/2r; 1q | — | 5/5 | n/a |
| greenfield-prototype | regression | failed; rec none; 0c/2r; 22q | — | 17/17 | n/a |

## Simulated reviews — cycle3-jira (model claude-sonnet-4-5)

| Workspace | VP verdict | EM verdict | Blockers | Majors | Disagreements |
|---|---|---|---|---|---|
| data-migration | would_not_use | would_not_use | 8 | 9 | 4 |
| greenfield-prototype | would_not_use | would_not_use | 9 | 8 | 3 |
| mobile-release | would_not_use | would_not_use | 6 | 5 | 4 |
| payments-platform | would_not_use | would_not_use | 7 | 8 | 3 |
| platform-sre | would_not_use | would_not_use | 8 | 9 | 5 |
| security-compliance | would_not_use | would_not_use | 8 | 8 | 4 |

Highest-confidence actions across workspaces:

- [data-migration] Add engineering labor categories to cost model (design, integration, deployment) - both reviewers identify this as blocker
- [data-migration] Require work items list before generating plan - both reviewers identify missing work.items as blocker
- [data-migration] Define risk metric and provide interpretation guidance - both reviewers cannot interpret risk scores
- [data-migration] Show reviewer capacity assumptions (hours/week, names) in plan output - both reviewers flag this as critical missing info
- [data-migration] Add calibration requirement: block recommendations when effort estimates have 0 logged outcomes - both reviewers cite uncalibrated estimates as blocker
- [greenfield-prototype] Fix review capacity calculation logic: distinguish between 'not configured' and 'actually zero', ensure consistent numbers throughout document, or remove this constraint if not applicable to prototypes
- [greenfield-prototype] Require effort estimates as mandatory input before generating planning output, or provide default/example estimates to bootstrap the analysis
- [greenfield-prototype] Remove or clearly explain all tool-internal concepts (agent execution, agent share, policy gates) before they appear in user-facing output
- [greenfield-prototype] Resolve deadline constraint contradiction: either enforce 'no deadline' consistently or surface the actual deadline being applied
- [greenfield-prototype] Restructure output for missing-input scenarios: lead with 'Cannot plan without X, Y, Z' and specific guidance on providing each, not a full analysis structure with empty sections
- [mobile-release] Fix the dependency cycle between MOB-311 and MOB-312
- [mobile-release] Provide effort estimates for the 12 listed work items (MOB-303, 304, 305, 309, 310, 314, 316, 322)
- [mobile-release] Define what 'policy gate' means or remove the undefined term from output
- [mobile-release] Move 'Open clarification questions' to a separate debug/diagnostic section or suppress from user-facing output
- [mobile-release] Implement input validation that fails fast before generating a planning document when fundamental data is missing
- [payments-platform] Obtain effort estimates for PAY-105, PAY-111, PAY-121, PAY-129 and the fifth unnamed item before proceeding
- [payments-platform] Add definition of risk metric to document explaining what 0.08 vs 0.35 measures
- [payments-platform] Document what 'work.items' context fact is and explain impact of its absence on the analysis
- [payments-platform] Remove or redesign sensitivity table since it provides no actionable information
- [payments-platform] Explain why 70% scope is recommended when full scope fits within budget and deadline constraints
- [platform-sre] Surface the two missing effort estimates (SRE-409, SRE-417) as blockers at the top of the document, not buried in clarification questions
- [platform-sre] Add explicit section explaining what work constitutes the 70% scope and which 30% is cut, mapping to the three goal criteria
- [platform-sre] Define the 'risk' metric clearly: state whether it measures probability of failure, schedule slip, cost overrun, or a composite
- [platform-sre] Prominently feature the deadline risk: pessimistic case misses Oct 16 deadline by 2 weeks under low risk tolerance
- [platform-sre] Add a 100% scope option to the ranked alternatives showing cost/duration tradeoffs for full delivery within the $180k budget
- [security-compliance] Resolve the goal vs 70% scope contradiction: either change the goal or explain how 70% scope satisfies 'every finding' requirement
- [security-compliance] Do not present this plan as decision-ready until work items are provided and effort estimates are calibrated or at least sanity-checked
- [security-compliance] Define 'Balanced hybrid' vs 'Engineer-led' and the risk metric prominently before presenting options
- [security-compliance] Move critical data quality warnings (uncalibrated estimates, missing work items) to a prominent position at the top of the document
- [security-compliance] Add a work breakdown section showing which findings are in/out of scope and which tasks are assigned to which team members
