# Synthetic-Jira workflow results — run 2026-07-29T23-25-44

All workspaces are synthetic fixtures and all reviewers are simulated. Nothing here establishes production Jira integration quality, real customer validation, or real-world forecasting accuracy.

## Provenance

- fixturesVersion: 1.0.0
- promptVersion: planning-v2
- engineVersion: plan-engine-v1
- llmModel: null
- llmProvider: null
- pricingFetchedAt: 2026-07-10T04:05:00.557Z
- gitCommit: db751d3
- generatedAt: 2026-07-29T23:25:47.521Z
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
