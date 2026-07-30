# Planning analysis — SYNTHETIC — Harborline Logistics — platform & SRE quarter

Goal: Be peak-ready by Oct 16: alert noise halved, static keys gone, capacity plan approved.
Constraints: budget $180,000, deadline 11 weeks, risk tolerance low.

# Be peak-ready by Oct 16: alert noise halved, static keys gone, capacity plan approved.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $52,349, expected duration 8.42w.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Evidence: Estimates for 22 items: 20 from story points, 2 defaulted; heuristic task profiles; forecasts calibrated from logged outcomes.
Sensitivity: Work-packet effort estimates flips the recommendation at ×1.50.

Primary tradeoff: **AI-heavy — 70% scope** costs $26,128 less and is 1.54w slower, at moderate risk vs low. Full comparison below.

Deadline risk: expected duration 8.42w meets the 11-week deadline; pessimistic duration 12.98w exceeds it by 1.98 weeks.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $52,349 | $28,977 – $95,069 | 8.42w | 5.49w – 12.98w | Low |
| 2 | AI-heavy — 70% scope | $26,221 | $15,132 – $47,129 | 9.96w | 6.2w – 16.92w | Moderate |
| 3 | Balanced hybrid — 70% scope | $37,074 | $20,807 – $67,768 | 8.93w | 5.52w – 15.52w | Low |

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
| reviewer capacity | Available reviewer hours per week | ×0.50 | 29% | 42% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.18 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 4 people at avg $113/h. — calculated
- No backlog work items in company context (work.items); defaults applied. — configured assumption

## Warnings
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-platform-sre-1785380428879@eval.local)
- Analysis created Jul 29, 2026 (id `cms6xerx200dfsfl868ylkljy`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 85% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.72 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add backlog work items to company context (work.items).
- Estimate effort for "Root-cause the weekly latency spike on the routing API" (SRE-409).
- Estimate effort for "Fix flaky deploy pipeline on Mondays" (SRE-417).
