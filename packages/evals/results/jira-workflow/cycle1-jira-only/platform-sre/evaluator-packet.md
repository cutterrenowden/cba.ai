# Planning analysis — SYNTHETIC — Harborline Logistics — platform & SRE quarter

Goal: Be peak-ready by Oct 16: alert noise halved, static keys gone, capacity plan approved.
Constraints: budget $180,000, deadline 11 weeks, risk tolerance low.

# Be peak-ready by Oct 16: alert noise halved, static keys gone, capacity plan approved.

Decision Support Report

> Decision support only. Not an automated hiring or employment decision.

- **Exported:** Jul 29, 2026 by Eval Admin (eval-platform-sre-1785367545984@eval.local)
- **Analysis:** created Jul 29, 2026 (id `cms6pqnbe00dfsf3ox96bymqo`)
- **Decision:** Approved by Eval Admin on Jul 29, 2026 — reason code: capacity_confirmed
  - Rationale: Synthetic evaluation approval to exercise the review-gated export path.
- **Version:** original analysis (no recompute overrides)
- **Overall confidence:** 0.72 (Moderate) — blends inputs completeness (0.85, weighted 40%) with the recommended option's plan confidence (0.64, weighted 60%).

## Recommendation
**Engineer-led — 70% scope** — Engineer-led delivery (scope 70%, lowest-priority work deferred). Expected cost $52,349 (optimistic $28,977 – pessimistic $95,069), expected duration 8.42w (5.49w–12.98w). Plan confidence 0.64 (Low).

Deadline risk: expected duration 8.42w meets the 11-week deadline; pessimistic duration 12.98w exceeds it by 1.98 weeks.

Decision support only: staffing recommendations require human review.

## Ranked options
Recommended option first; remaining options ordered by expected cost. The recommendation is the engine's balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance).

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $52,349 | $28,977 – $95,069 | 8.42w | 0.08 | 0.64 |
| 2 | AI-heavy — 70% scope | $18,850 | $10,351 – $35,674 | 9.96w | 0.33 | 0.60 |
| 3 | Balanced hybrid — 70% scope | $32,652 | $17,939 – $60,896 | 8.93w | 0.23 | 0.59 |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $23,587 | $42,721 | $77,630 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $3,931 | $7,037 | $12,809 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $185 | $284 | $438 |
| Rework | $1,274 | $2,307 | $4,192 |
| **Total** | **$28,977** | **$52,349** | **$95,069** |

## Sensitivity
- Work-packet effort estimates: at ×1.50 of the current value, the recommendation flips.
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×1.50 | 50% | 50% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 38% | 42% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.18 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 4 people at avg $113/h. — calculated
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z); review AI cost assumptions.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.


## Open clarification questions the product surfaced
- Provide work.items in company context.
- Estimate effort for "Root-cause the weekly latency spike on the routing API" (SRE-409).
- Estimate effort for "Fix flaky deploy pipeline on Mondays" (SRE-417).
