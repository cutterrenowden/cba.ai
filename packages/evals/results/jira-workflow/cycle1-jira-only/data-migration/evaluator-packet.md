# Planning analysis — SYNTHETIC — Cobalt Retail — order-platform extraction

Goal: Finish the extraction inside the $300k program budget; the date can flex.
Constraints: budget $300,000, deadline none, risk tolerance medium.

# Finish the extraction inside the $300k program budget; the date can flex.

Decision Support Report

> Decision support only. Not an automated hiring or employment decision.

- **Exported:** Jul 29, 2026 by Eval Admin (eval-data-migration-1785367544951@eval.local)
- **Analysis:** created Jul 29, 2026 (id `cms6pqmjf006zsf3oet7yd8os`)
- **Decision:** Approved by Eval Admin on Jul 29, 2026 — reason code: capacity_confirmed
  - Rationale: Synthetic evaluation approval to exercise the review-gated export path.
- **Version:** original analysis (no recompute overrides)
- **Overall confidence:** 0.69 (Low) — blends inputs completeness (0.80, weighted 40%) with the recommended option's plan confidence (0.62, weighted 60%).

## Recommendation
**AI-heavy — 70% scope** — AI implementation with human review (scope 70%, lowest-priority work deferred). Expected cost $11,916 (optimistic $6,763 – pessimistic $22,337), expected duration 5.69w (3.71w–9.35w). Plan confidence 0.62 (Low).

Decision support only: staffing recommendations require human review.

## Ranked options
Recommended option first; remaining options ordered by expected cost. The recommendation is the engine's balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance).

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | AI-heavy — 70% scope | $11,916 | $6,763 – $22,337 | 5.69w | 0.38 | 0.62 |
| 2 | AI-heavy | $16,639 | $9,573 – $29,443 | 7.9w | 0.38 | 0.66 |
| 3 | Balanced hybrid — 70% scope | $36,785 | $20,906 – $66,552 | 6.12w | 0.26 | 0.64 |
| 4 | Balanced hybrid | $52,173 | $29,779 – $92,553 | 8.74w | 0.26 | 0.66 |
| 5 | Engineer-led — 70% scope | $72,702 | $41,348 – $128,993 | 5.49w | 0.07 | 0.66 |
| 6 | Contractor boost — 70% scope | $95,083 | $55,479 – $165,525 | 12.28w | 0.07 | 0.67 |
| 7 | Engineer-led | $103,859 | $59,068 – $184,274 | 7.84w | 0.07 | 0.66 |
| 8 | Contractor boost | $135,834 | $79,256 – $236,465 | 17.55w | 0.07 | 0.67 |

## Cost breakdown — AI-heavy — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $0 | $0 | $0 |
| AI usage (tokens) | $122 | $184 | $275 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $4,929 | $8,780 | $16,925 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $106 | $162 | $267 |
| Rework | $1,606 | $2,790 | $4,870 |
| **Total** | **$6,763** | **$11,916** | **$22,337** |

## Sensitivity
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×0.50 of the current value, the recommendation flips.
- Work-packet effort estimates: at ×0.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 516% | 85% |
| ai suitability | Share of work suitable for AI execution | ×0.50 | 510% | 4% |
| effort estimates | Work-packet effort estimates | ×0.50 | 358% | 93% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 99% | 0% |
| ai model price | AI model token pricing | No flip within tested range | 2% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.11 taken from company history. — historical measurement
- AI cost for 26 work items: 30k in / 15k out tokens per effort hour, retry factor 1.14 from model reliability 0.88. — configured assumption
- Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output. — configured assumption
- Coordination overhead: k=0.05 across 4 people at avg $95/h. — calculated
- Missing context fact: org.deadlines (defaults applied, confidence lowered). — configured assumption
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z); review AI cost assumptions.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.


## Open clarification questions the product surfaced
- Provide org.deadlines in company context.
- Provide work.items in company context.
