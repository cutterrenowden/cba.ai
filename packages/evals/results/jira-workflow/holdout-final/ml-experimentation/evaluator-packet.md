# Planning analysis — SYNTHETIC — Vantage Freight — ETA model platform

Goal: Have v4 candidates in shadow with the platform pieces landed before the Q1 review.
Constraints: budget $240,000, deadline none, risk tolerance medium.

# Have v4 candidates in shadow with the platform pieces landed before the Q1 review.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**AI-heavy — 70% scope** — expected cost $9,271, expected duration 5.89w. Overall confidence 0.69 (Low).

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

Primary tradeoff: **Balanced hybrid — 70% scope** costs $16,242 more and is the same expected duration, at risk 0.27 vs 0.39. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | AI-heavy — 70% scope | $9,271 | $4,973 – $17,983 | 5.89w | 0.39 | 0.58 |
| 2 | AI-heavy | $12,937 | $7,035 – $24,121 | 8.11w | 0.39 | 0.61 |
| 3 | Balanced hybrid — 70% scope | $25,513 | $13,886 – $47,547 | 5.92w | 0.27 | 0.60 |
| 4 | Balanced hybrid | $36,128 | $19,764 – $66,309 | 8.15w | 0.27 | 0.62 |
| 5 | Engineer-led — 70% scope | $49,303 | $27,017 – $89,847 | 6.11w | 0.09 | 0.64 |
| 6 | Engineer-led | $70,432 | $38,596 – $128,353 | 8.72w | 0.09 | 0.63 |

## Cost breakdown — AI-heavy — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $0 | $0 | $0 |
| AI usage (tokens) | $75 | $116 | $183 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $3,044 | $5,763 | $11,574 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $56 | $91 | $157 |
| Rework | $1,798 | $3,301 | $6,069 |
| **Total** | **$4,973** | **$9,271** | **$17,983** |

## Sensitivity
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.
- Work-packet effort estimates: at ×0.50 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×0.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 435% | 91% |
| effort estimates | Work-packet effort estimates | ×0.50 | 299% | 91% |
| ai suitability | Share of work suitable for AI execution | ×0.50 | 305% | 2% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 99% | 0% |
| ai model price | AI model token pricing | No flip within tested range | 1% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.2 taken from company history. — historical measurement
- AI cost for 18 work items: 30k in / 15k out tokens per effort hour, retry factor 1.19 from model reliability 0.84. — configured assumption
- Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output. — configured assumption
- Coordination overhead: k=0.05 across 3 people at avg $103/h. — calculated
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-ml-experimentation-1785375618263@eval.local)
- Analysis created Jul 29, 2026 (id `cms6ujnvx00a9sf8ceg5wcdne`)
- Version: original analysis (no recompute overrides)
- Overall confidence 0.69 blends inputs completeness (0.85, weighted 40%) with the recommended option's plan confidence (0.58, weighted 60%).


## Open clarification questions the product surfaced
- Provide work.items in company context.
- Estimate effort for "ETA model v4: error analysis on cold-chain lanes" (MLX-801).
- Estimate effort for "Try gradient-boosted quantile heads vs the current point estimate" (MLX-803).
- Estimate effort for "Label quality: audit late-delivery ground truth" (MLX-810).
