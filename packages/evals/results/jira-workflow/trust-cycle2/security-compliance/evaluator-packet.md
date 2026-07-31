# Planning analysis — SYNTHETIC — Helios Health — HIPAA remediation quarter

Goal: Close every mock-audit finding before Oct 12 fieldwork without breaching policy.
Constraints: budget $260,000, deadline 10 weeks, risk tolerance low.

# Close every mock-audit finding before Oct 12 fieldwork without breaching policy.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Balanced hybrid — 70% scope** — expected cost $44,477, expected duration 4.24w.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Evidence: Estimates for 20 items: 20 from story points; heuristic task profiles; forecasts calibrated from logged outcomes.
Sensitivity: Work-packet effort estimates flips the recommendation at ×0.50.

Primary tradeoff: **Engineer-led — 70% scope** costs $4,452 more and is 0.08w slower, at low risk vs low. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Balanced hybrid — 70% scope | $44,477 | $25,481 – $77,546 | 4.24w | 2.83w – 6.36w | Low |
| 2 | Engineer-led — 70% scope | $48,929 | $27,970 – $84,944 | 4.32w | 2.88w – 6.48w | Low |
| 3 | Balanced hybrid | $63,346 | $36,337 – $109,861 | 6.05w | 4.04w – 9.08w | Low |
| 4 | Engineer-led | $69,899 | $39,957 – $121,347 | 6.17w | 4.11w – 9.25w | Low |

## Cost breakdown — Balanced hybrid — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $21,108 | $36,913 | $63,903 |
| AI usage (tokens) | $12 | $17 | $26 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $3,379 | $5,905 | $10,872 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $288 | $432 | $648 |
| Rework | $694 | $1,210 | $2,097 |
| **Total** | **$25,481** | **$44,477** | **$77,546** |

## Sensitivity
- Work-packet effort estimates: at ×0.50 of the current value, the recommendation flips.
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×1.25 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×0.50 | 99% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 11% | 67% |
| ai suitability | Share of work suitable for AI execution | ×1.25 | 10% | 5% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.09 taken from company history. — historical measurement
- AI cost for 6 work items: 30k in / 15k out tokens per effort hour, retry factor 1.18 from model reliability 0.85. — configured assumption
- Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output. — configured assumption
- AI orchestration: 0.15 human hours per AI effort-hour (~11h at avg $97/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review. Asserted constant, not yet calibrated. — calculated
- AI usage priced for anthropic/claude-sonnet-5 at $2/1M input and $10/1M output tokens (pricing snapshot; effective date on the analysis). Cached-token discounts are not modeled. — calculated
- Coordination overhead: k=0.05 across 7 people at avg $97/h. — calculated
- No backlog work items in company context (work.items); defaults applied. — configured assumption

## Warnings
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-security-compliance-1785380429594@eval.local)
- Analysis created Jul 29, 2026 (id `cms6xesgs00gmsfl8aznh9422`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 85% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.74 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add backlog work items to company context (work.items).
