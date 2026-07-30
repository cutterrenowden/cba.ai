# Planning analysis — SYNTHETIC — Cobalt Retail — order-platform extraction

Goal: Finish the extraction inside the $300k program budget; the date can flex.
Constraints: budget $300,000, deadline none, risk tolerance medium.

# Finish the extraction inside the $300k program budget; the date can flex.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**AI-heavy — 70% scope** — expected cost $23,487, expected duration 5.77w.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Deferred at this scope (9 items): MIG-221, MIG-223, MIG-226, MIG-206, MIG-207, MIG-209, MIG-210, MIG-211 and 1 more — lowest-priority work whose dependents are also deferred.

Evidence: Estimates for 26 items: 26 from story points; heuristic task profiles; forecasts not yet calibrated (0 logged outcomes).
Sensitivity: Available reviewer hours per week flips the recommendation at ×0.50.

Primary tradeoff: **Engineer-led — 70% scope** costs $50,874 more and is the same expected duration, at low risk vs moderate. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | AI-heavy — 70% scope | $23,487 | $14,568 – $38,459 | 5.77w | 3.82w – 8.85w | Moderate |
| 2 | AI-heavy | $32,802 | $20,348 – $53,687 | 7.9w | 5.23w – 12.12w | Moderate |
| 3 | Balanced hybrid — 70% scope | $44,318 | $25,962 – $76,727 | 6.45w | 4.3w – 9.67w | Moderate |
| 4 | Balanced hybrid | $61,870 | $36,244 – $107,100 | 8.74w | 5.83w – 13.12w | Moderate |
| 5 | Engineer-led — 70% scope | $74,362 | $42,293 – $131,934 | 5.72w | 3.81w – 8.58w | Low |
| 6 | Contractor boost — 70% scope | $98,144 | $57,305 – $170,768 | 11.98w | 7.99w – 17.97w | Low |
| 7 | Engineer-led | $103,859 | $59,068 – $184,274 | 7.84w | 5.23w – 11.76w | Low |
| 8 | Contractor boost | $135,834 | $79,256 – $236,465 | 17.55w | 11.7w – 26.32w | Low |

## Cost breakdown — AI-heavy — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $7,467 | $11,200 | $16,801 |
| AI usage (tokens) | $125 | $188 | $281 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $4,978 | $8,712 | $15,590 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $109 | $164 | $252 |
| Rework | $1,889 | $3,223 | $5,535 |
| **Total** | **$14,568** | **$23,487** | **$38,459** |

## Sensitivity
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×0.50 of the current value, the recommendation flips.
- Work-packet effort estimates: at ×0.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 219% | 87% |
| ai suitability | Share of work suitable for AI execution | ×0.50 | 217% | 4% |
| effort estimates | Work-packet effort estimates | ×0.50 | 99% | 99% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 99% | 0% |
| ai model price | AI model token pricing | No flip within tested range | 1% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.11 taken from company history. — historical measurement
- AI cost for 17 work items: 30k in / 15k out tokens per effort hour, retry factor 1.14 from model reliability 0.88. — configured assumption
- Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output. — configured assumption
- AI orchestration: 0.15 human hours per AI effort-hour (~118h at avg $95/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review. Asserted constant, not yet calibrated. — calculated
- AI usage priced for anthropic/claude-sonnet-5 at $2/1M input and $10/1M output tokens (pricing snapshot; effective date on the analysis). Cached-token discounts are not modeled. — calculated
- Coordination overhead: k=0.05 across 4 people at avg $95/h. — calculated
- No deadlines in company context (org.deadlines); defaults applied. — configured assumption
- No backlog work items in company context (work.items); defaults applied. — configured assumption

## Warnings
- Task profiles use deterministic heuristics (no AI model configured): AI suitability and review intensity come from labels and defaults, not per-item analysis.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-data-migration-1785381216429@eval.local)
- Analysis created Jul 29, 2026 (id `cms6xvnjg006zsfu4b12m0has`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 80% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.73 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add deadlines to company context (org.deadlines).
- Add backlog work items to company context (work.items).
