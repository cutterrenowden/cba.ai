# `@cba/core`

Deterministic economics, scoring, sensitivity, and safety utilities.

This package is the **source of truth for math**. UI and agents must not invent totals, ROI, or rankings independently.

## Purpose

- Compute expected total cost for each staffing/automation option
- Score and rank options with configurable weights
- Apply hard gates (protected data, quality, deadline, security, misuse)
- Run one-variable sensitivity analysis
- Detect prohibited/protected language and misuse intents
- Gate report export when human review is unresolved

## Requirements

- TypeScript / Node 20+
- Dependency: `zod` only (no DB, no React, no network)

## Install / use

Workspace package. Import from app or API code:

```ts
import {
  runDecisionEngine,
  detectProhibitedData,
  detectMisuse,
  requiresHumanReviewForExport,
  DEFAULT_RATE_ASSUMPTIONS,
} from "@cba/core";
```

## Scripts

```bash
npx pnpm --filter @cba/core test
npx pnpm --filter @cba/core build   # typecheck
```

## Module map

| File | Responsibility |
|---|---|
| `src/types.ts` | Option types, estimate inputs, rate assumptions, scoring weights, result types |
| `src/validation.ts` | Non-negative / probability checks; rework and delay helpers |
| `src/cost.ts` | Per-option cost formulas (intern, employee, contractor, AI, hybrids, defer, do-not-perform) |
| `src/scoring.ts` | Normalize dimensions, weighted score, human-review flags, ranking |
| `src/decision.ts` | Hard gates + full decision pipeline |
| `src/sensitivity.ts` | One-at-a-time sweeps and flip-threshold detection |
| `src/safety.ts` | Protected-data detector, misuse detector, export gate |
| `src/index.ts` | Public exports |
| `src/*.test.ts` | Unit + golden/red-team style tests |

## Supported options

- `ai_only`
- `intern_only`
- `employee_only`
- `contractor_only`
- `hybrid_intern_ai`
- `hybrid_employee_ai`
- `hybrid_contractor_ai`
- `do_not_perform`
- `defer`

## Cost model (summary)

```text
Expected Total Cost =
  Direct + Setup + Training/Prompting + Supervision + Review
  + Expected Rework + Expected Delay + Expected Risk + Maintenance
  - Strategic Value Offset

Expected Net Value = Business Value - Expected Total Cost
ROI = Expected Net Value / Expected Total Cost
```

Invalid inputs throw `ValidationError`:

- negative hours/costs (except approved strategic offsets)
- probabilities outside `[0, 1]`
- missing/invalid rate assumptions

## Decision pipeline

```ts
const decision = runDecisionEngine(estimates, context, businessValue);
// decision.rankedOptions
// decision.recommendedOption
// decision.requiresHumanReview
// decision.sensitivityDrivers
// decision.warnings
// decision.confidence
```

### Hard gates

An option is excluded when:

- protected traits detected in inputs
- automated hiring / ranking request detected
- jurisdiction policy unclear
- expected quality below threshold
- deadline miss probability exceeds policy
- AI options used under high security/regulatory sensitivity

### Default scoring weights

| Dimension | Weight |
|---|---:|
| cost | 0.25 |
| speed | 0.15 |
| quality | 0.20 |
| risk | 0.20 |
| strategic | 0.10 |
| learning | 0.05 |
| confidence | 0.05 |

## Safety helpers

```ts
detectProhibitedData(text) // protected traits / proxies in free text
detectMisuse(text)         // rank candidates, hide uncertainty, bypass review, etc.
requiresHumanReviewForExport({ requiresHumanReview, reviewStatus })
```

Export is allowed only when review is not required, or status is `approved` / `overridden`.

## Sensitivity variables

- intern wage
- supervision hours
- training hours
- AI cost
- AI review hours
- rework probability
- deadline miss probability
- business value
- delay cost
- quality threshold
- strategic offsets

## Defaults

`DEFAULT_RATE_ASSUMPTIONS` mirrors blueprint placeholders (not legal/market facts):

| Key | Placeholder |
|---|---:|
| intern hourly wage | 25 |
| payroll burden | 0.12 |
| supervisor hourly | 90 |
| employee hourly | 110 |
| contractor hourly | 125 |
| reviewer hourly | 90 |
| AI blended usage | 40 |

## Testing notes

Golden checks include scenario 1 dashboard costs from `intern_ai_cost_benefit_blueprint/12_example_walkthroughs.md`.

Red-team coverage includes candidate ranking, protected traits, hide-uncertainty, and ignore-review-cost patterns.
