# Planning analysis — SYNTHETIC — Harborline Logistics — platform & SRE quarter

Goal: Be peak-ready by Oct 16: alert noise halved, static keys gone, capacity plan approved.
Constraints: budget $180,000, deadline 11 weeks, risk tolerance low.

# Be peak-ready by Oct 16: alert noise halved, static keys gone, capacity plan approved.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $52,930, expected duration 9.08w.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Deferred at this scope (8 items): SRE-418, SRE-403, SRE-405, SRE-408, SRE-411, SRE-412, SRE-414, SRE-415 — lowest-priority work whose dependents are also deferred.

Evidence: Estimates for 22 items: 20 from story points, 2 defaulted; heuristic task profiles; forecasts not yet calibrated (0 logged outcomes).
Sensitivity: Work-packet effort estimates flips the recommendation at ×1.25.

Primary tradeoff: **AI-heavy — 70% scope** costs $24,640 less and is 1.34w slower, at moderate risk vs low. Full comparison below.

Deadline risk: expected duration 9.08w meets the 11-week deadline; pessimistic duration 14.13w exceeds it by 3.13 weeks.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $52,930 | $29,026 – $97,265 | 9.08w | 5.89w – 14.13w | Low |
| 2 | AI-heavy — 70% scope | $28,291 | $16,329 – $49,842 | 10.42w | 6.74w – 16.46w | Moderate |
| 3 | Balanced hybrid — 70% scope | $38,311 | $21,498 – $69,214 | 8.88w | 5.71w – 14.14w | Low |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $23,616 | $43,180 | $79,400 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $3,936 | $7,112 | $13,101 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $199 | $306 | $477 |
| Rework | $1,275 | $2,332 | $4,287 |
| **Total** | **$29,026** | **$52,930** | **$97,265** |

## Sensitivity
- Work-packet effort estimates: at ×1.25 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×0.50 of the current value, the recommendation flips.
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×1.25 | 50% | 50% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| ai suitability | Share of work suitable for AI execution | ×0.50 | 23% | 3% |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 0% | 20% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.18 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 4 people at avg $113/h. — calculated
- No backlog work items in company context (work.items); defaults applied. — configured assumption

## Warnings
- Task profiles use deterministic heuristics (no AI model configured): AI suitability and review intensity come from labels and defaults, not per-item analysis.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-platform-sre-1785381217695@eval.local)
- Analysis created Jul 29, 2026 (id `cms6xvojh00dfsfu4o5ipnz2g`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 85% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.72 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add backlog work items to company context (work.items).
- Estimate effort for "Root-cause the weekly latency spike on the routing API" (SRE-409).
- Estimate effort for "Fix flaky deploy pipeline on Mondays" (SRE-417).
