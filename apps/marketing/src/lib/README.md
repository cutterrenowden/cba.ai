# `apps/marketing/src/lib`

Non-UI logic and static content for the marketing site.

## Files

| File | Purpose |
|---|---|
| [`sample-analysis.ts`](./sample-analysis.ts) | Wraps `@cba/core` `runDecisionEngine` with placeholder assumptions for the public calculator |
| [`sample-analysis.test.ts`](./sample-analysis.test.ts) | Unit tests for sample analysis helpers |
| [`use-cases.ts`](./use-cases.ts) | Static persona/use-case copy for `/use-cases` and landing references |

## `sample-analysis.ts`

- Runs **entirely in the browser** — no API, no DB, no LLM.
- Used by [`../components/sample-calculator.tsx`](../components/sample-calculator.tsx).
- Returns ranked options, costs, warnings, and a disclaimer string.
- Results must always be presented as **illustrative sample** (see STYLE.md copy tone).

## `use-cases.ts`

Exports `USE_CASES` array: `id`, `persona`, `title`, `summary`, `outcomes`, `notFor`.

Consumed by [`../app/use-cases/page.tsx`](../app/use-cases/page.tsx).

## Style note

This folder has no visual styling. Presentation rules live in **[`../../STYLE.md`](../../STYLE.md)** and [`../components/marketing/`](../components/marketing/README.md).
