# Planning analysis — SYNTHETIC — Cobalt Retail — order-platform extraction

Goal: Finish the extraction inside the $300k program budget; the date can flex.
Constraints: budget $300,000, deadline none, risk tolerance medium.

# Finish the extraction inside the $300k program budget; the date can flex.

Decision Support Report

> Decision support only. Not an automated hiring or employment decision.

- **Exported:** Jul 29, 2026 by Eval Admin (eval-data-migration-1785366811647@eval.local)
- **Analysis:** created Jul 29, 2026 (id `cms6pawpb006rsflcx38trz0x`)
- **Decision:** Approved by Eval Admin on Jul 29, 2026 — reason code: capacity_confirmed
  - Rationale: Synthetic evaluation approval to exercise the review-gated export path.
- **Version:** original analysis (no recompute overrides)
- **Overall confidence:** 0.72 (Moderate) — blends inputs completeness (0.80, weighted 40%) with the recommended option's plan confidence (0.66, weighted 60%).

## Recommendation
**Engineer-led — 70% scope** — Engineer-led delivery (scope 70%, lowest-priority work deferred). Expected cost $77,163 (optimistic $43,992 – pessimistic $136,572), expected duration 22w (14.66w–32.99w). Plan confidence 0.66 (Low).

Decision support only: staffing recommendations require human review.

## Ranked options
Recommended option first; remaining options ordered by expected cost. The recommendation is the engine's balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance).

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $77,163 | $43,992 – $136,572 | 22w | 0.07 | 0.66 |
| 2 | AI-heavy — 70% scope | $15,245 | $8,752 – $27,054 | 22.16w | 0.38 | 0.65 |
| 3 | AI-heavy | $16,520 | $9,494 – $29,260 | 22.36w | 0.38 | 0.66 |
| 4 | Balanced hybrid — 70% scope | $40,942 | $23,438 – $72,524 | 22.25w | 0.26 | 0.66 |
| 5 | Balanced hybrid | $52,613 | $30,064 – $93,269 | 22.5w | 0.26 | 0.65 |
| 6 | Contractor boost — 70% scope | $98,536 | $57,451 – $171,594 | 22.63w | 0.07 | 0.67 |
| 7 | Engineer-led | $104,398 | $59,427 – $185,082 | 22.2w | 0.07 | 0.66 |
| 8 | Contractor boost | $135,090 | $78,759 – $235,349 | 23.11w | 0.07 | 0.67 |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $34,843 | $61,488 | $109,525 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $6,954 | $12,078 | $21,082 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $1,045 | $1,568 | $2,351 |
| Rework | $1,150 | $2,029 | $3,614 |
| **Total** | **$43,992** | **$77,163** | **$136,572** |

## Sensitivity
- Work-packet effort estimates: at ×1.25 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×1.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×1.25 | 75% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 2% | 98% |
| ai suitability | Share of work suitable for AI execution | ×1.50 | 80% | 1% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.11 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 6 people at avg $95/h. — calculated
- Missing context fact: org.deadlines (defaults applied, confidence lowered). — configured assumption
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z); review AI cost assumptions.
- Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.


## Open clarification questions the product surfaced
- Provide org.deadlines in company context.
- Provide work.items in company context.
