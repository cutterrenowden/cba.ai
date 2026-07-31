# Planning analysis — SYNTHETIC — Marlowe & Finch — storefront replatform

Goal: Cut over the storefront before the Nov 13 freeze without blowing the $430k program budget.
Constraints: budget $430,000, deadline 15 weeks, risk tolerance medium.

# Cut over the storefront before the Nov 13 freeze without blowing the $430k program budget.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $89,883, expected duration 6.16w. Overall confidence 0.74 (Moderate).

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Primary tradeoff: **AI-heavy — 70% scope** costs $72,898 less and is 0.33w slower, at risk 0.37 vs 0.07. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $89,883 | $51,551 – $156,726 | 6.16w | 0.07 | 0.67 |
| 2 | AI-heavy — 70% scope | $16,985 | $9,697 – $30,900 | 6.49w | 0.37 | 0.63 |
| 3 | AI-heavy | $23,763 | $13,715 – $41,531 | 8.98w | 0.37 | 0.66 |
| 4 | Balanced hybrid — 70% scope | $47,023 | $26,944 – $83,329 | 6.96w | 0.25 | 0.65 |
| 5 | Balanced hybrid | $66,684 | $38,357 – $116,347 | 9.95w | 0.25 | 0.67 |
| 6 | Contractor boost — 70% scope | $127,356 | $75,478 – $217,688 | 12.28w | 0.07 | 0.68 |
| 7 | Engineer-led | $128,403 | $73,645 – $223,895 | 8.79w | 0.07 | 0.67 |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $43,142 | $75,499 | $132,124 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $5,992 | $10,336 | $17,796 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $734 | $1,103 | $1,653 |
| Rework | $1,683 | $2,945 | $5,153 |
| **Total** | **$51,551** | **$89,883** | **$156,726** |

## Sensitivity
- Work-packet effort estimates: at ×1.25 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×1.25 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×1.25 | 77% | 102% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 1% | 95% |
| ai suitability | Share of work suitable for AI execution | ×1.25 | 81% | 5% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.13 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 9 people at avg $100/h. — calculated
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-ecommerce-replatform-1785375163291@eval.local)
- Analysis created Jul 29, 2026 (id `cms6u9wys003asf8cw8fwc2fn`)
- Version: original analysis (no recompute overrides)
- Overall confidence 0.74 blends inputs completeness (0.85, weighted 40%) with the recommended option's plan confidence (0.67, weighted 60%).


## Open clarification questions the product surfaced
- Provide work.items in company context.
