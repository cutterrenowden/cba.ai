# Planning analysis — SYNTHETIC — Helios Health — HIPAA remediation quarter

Goal: Close every mock-audit finding before Oct 12 fieldwork without breaching policy.
Constraints: budget $260,000, deadline 10 weeks, risk tolerance low.

# Close every mock-audit finding before Oct 12 fieldwork without breaching policy.

Decision Support Report

> Decision support only. Not an automated hiring or employment decision.

- **Exported:** Jul 29, 2026 by Eval Admin (eval-security-compliance-1785367546652@eval.local)
- **Analysis:** created Jul 29, 2026 (id `cms6pqnsc00gmsf3oel7tp17x`)
- **Decision:** Approved by Eval Admin on Jul 29, 2026 — reason code: capacity_confirmed
  - Rationale: Synthetic evaluation approval to exercise the review-gated export path.
- **Version:** original analysis (no recompute overrides)
- **Overall confidence:** 0.74 (Moderate) — blends inputs completeness (0.85, weighted 40%) with the recommended option's plan confidence (0.67, weighted 60%).

## Recommendation
**Balanced hybrid — 70% scope** — Split execution: AI-suitable share to agents, rest to engineers (scope 70%, lowest-priority work deferred). Expected cost $43,423 (optimistic $24,778 – pessimistic $75,965), expected duration 4.24w (2.83w–6.36w). Plan confidence 0.67 (Low).

Decision support only: staffing recommendations require human review.

## Ranked options
Recommended option first; remaining options ordered by expected cost. The recommendation is the engine's balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance).

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Balanced hybrid — 70% scope | $43,423 | $24,778 – $75,965 | 4.24w | 0.12 | 0.67 |
| 2 | Engineer-led — 70% scope | $48,929 | $27,970 – $84,944 | 4.32w | 0.07 | 0.67 |
| 3 | Balanced hybrid | $61,840 | $35,332 – $107,601 | 6.05w | 0.12 | 0.67 |
| 4 | Engineer-led | $69,899 | $39,957 – $121,347 | 6.17w | 0.07 | 0.67 |

## Cost breakdown — Balanced hybrid — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $20,423 | $35,887 | $62,364 |
| AI usage (tokens) | $12 | $17 | $26 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $3,379 | $5,905 | $10,872 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $288 | $432 | $648 |
| Rework | $676 | $1,182 | $2,055 |
| **Total** | **$24,778** | **$43,423** | **$75,965** |

## Sensitivity
- Work-packet effort estimates: at ×0.50 of the current value, the recommendation flips.
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×1.25 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×0.50 | 99% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 13% | 67% |
| ai suitability | Share of work suitable for AI execution | ×1.25 | 13% | 5% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.09 taken from company history. — historical measurement
- AI cost for 6 work items: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85. — configured assumption
- Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output. — configured assumption
- Coordination overhead: k=0.05 across 7 people at avg $97/h. — calculated
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z); review AI cost assumptions.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.


## Open clarification questions the product surfaced
- Provide work.items in company context.
