# `apps/marketing/src/lib`

Non-UI logic and static content for the marketing site.

## Files

| File | Purpose |
|---|---|
| [`sample-analysis.ts`](./sample-analysis.ts) | Wraps `@cba/core` `runDecisionEngine` with placeholder assumptions for the public sample demo |
| [`sample-analysis.test.ts`](./sample-analysis.test.ts) | Unit tests for sample analysis helpers |
| [`use-cases.ts`](./use-cases.ts) | Static persona copy for the `/product` persona strip |

## `sample-analysis.ts`

- Runs **entirely in the browser** — no API, no DB, no LLM.
- Used by [`../components/sample-demo.tsx`](../components/sample-demo.tsx).
- Exports preset Jira-style scenarios plus decoy ticket rows for the scan animation.
- Scenario inputs use structured task categories, named complexity bands, and explicit task-signal selections.
- Resolves scenario signals such as incidents, integrations, accuracy, sensitive judgment, and stakeholder coordination.
- Returns ranked options, costs, warnings, and a `taskInsight` rationale that explains how selected signals affected the recommendation.

## `use-cases.ts`

Exports `USE_CASES` array: `id`, `persona`, `value`.

Consumed by [`../app/product/page.tsx`](../app/product/page.tsx).

## Style note

This folder has no visual styling. Presentation rules live in **[`../../STYLE.md`](../../STYLE.md)** and [`../components/marketing/`](../components/marketing/README.md).
