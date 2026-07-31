# Cut over the storefront before the Nov 13 freeze without blowing the $430k program budget.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $97,634, expected duration 10.15w. Overall confidence 0.74 (Moderate).

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

Primary tradeoff: **Contractor boost — 70% scope** costs $36,789 more and is 2.48w slower, at risk 0.07 vs 0.07. Full comparison below.

Deadline risk: expected duration 10.15w meets the 15-week deadline; pessimistic duration 15.23w exceeds it by 0.23 weeks.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $97,634 | $56,108 – $169,915 | 10.15w | 0.07 | 0.67 |
| 2 | Contractor boost — 70% scope | $134,423 | $79,578 – $229,850 | 12.63w | 0.07 | 0.68 |
| 3 | Engineer-led | $139,479 | $80,155 – $242,736 | 14.51w | 0.07 | 0.67 |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $43,142 | $75,499 | $132,124 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $10,071 | $17,372 | $29,910 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $1,212 | $1,818 | $2,728 |
| Rework | $1,683 | $2,945 | $5,153 |
| **Total** | **$56,108** | **$97,634** | **$169,915** |

## Sensitivity
- Work-packet effort estimates: at ×1.50 of the current value, the recommendation flips.
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×1.50 | 50% | 50% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 1% | 49% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.13 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 9 people at avg $100/h. — calculated
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-ecommerce-replatform-1785375163291@eval.local)
- Analysis created Jul 29, 2026 (id `cms6ujngg007esf8cxj2nx8sp`)
- Version: original analysis (no recompute overrides)
- Overall confidence 0.74 blends inputs completeness (0.85, weighted 40%) with the recommended option's plan confidence (0.67, weighted 60%).
