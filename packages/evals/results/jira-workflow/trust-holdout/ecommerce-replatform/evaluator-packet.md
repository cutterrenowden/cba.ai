# Planning analysis — SYNTHETIC — Marlowe & Finch — storefront replatform

Goal: Cut over the storefront before the Nov 13 freeze without blowing the $430k program budget.
Constraints: budget $430,000, deadline 15 weeks, risk tolerance medium.

# Cut over the storefront before the Nov 13 freeze without blowing the $430k program budget.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**AI-heavy — 70% scope** — expected cost $31,094, expected duration 6.49w.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Deferred at this scope (11 items): SHOP-714, SHOP-725, SHOP-704, SHOP-706, SHOP-708, SHOP-709, SHOP-710, SHOP-712 and 3 more — lowest-priority work whose dependents are also deferred.

Evidence: Estimates for 30 items: 30 from story points; heuristic task profiles; forecasts not yet calibrated (0 logged outcomes).
Sensitivity: Available reviewer hours per week flips the recommendation at ×0.50.

Primary tradeoff: **Engineer-led — 70% scope** costs $59,529 more and is 0.17w faster, at low risk vs moderate. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | AI-heavy — 70% scope | $31,094 | $19,159 – $50,909 | 6.49w | 4.29w – 9.93w | Moderate |
| 2 | AI-heavy | $43,209 | $26,679 – $70,700 | 8.98w | 5.93w – 13.8w | Moderate |
| 3 | Balanced hybrid — 70% scope | $55,679 | $32,774 – $95,077 | 7.19w | 4.79w – 10.78w | Low |
| 4 | Balanced hybrid | $78,352 | $46,135 – $133,849 | 9.95w | 6.63w – 14.92w | Moderate |
| 5 | Engineer-led — 70% scope | $90,623 | $51,980 – $158,013 | 6.32w | 4.22w – 9.48w | Low |
| 6 | Engineer-led | $128,403 | $73,645 – $223,895 | 8.79w | 5.86w – 13.19w | Low |
| 7 | Contractor boost — 70% scope | $131,269 | $77,928 – $224,143 | 11.95w | 7.96w – 17.92w | Low |

## Cost breakdown — AI-heavy — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $10,156 | $15,594 | $24,022 |
| AI usage (tokens) | $141 | $212 | $317 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $6,060 | $10,557 | $18,572 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $128 | $194 | $297 |
| Rework | $2,674 | $4,537 | $7,701 |
| **Total** | **$19,159** | **$31,094** | **$50,909** |

## Sensitivity
- Available reviewer hours per week: at ×0.50 of the current value, the recommendation flips.
- Work-packet effort estimates: at ×0.50 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×0.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| reviewer capacity | Available reviewer hours per week | ×0.50 | 195% | 89% |
| effort estimates | Work-packet effort estimates | ×0.50 | 119% | 98% |
| ai suitability | Share of work suitable for AI execution | ×0.50 | 192% | 3% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 99% | 0% |
| ai model price | AI model token pricing | No flip within tested range | 1% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.13 taken from company history. — historical measurement
- AI cost for 18 work items: 30k in / 15k out tokens per effort hour, retry factor 1.15 from model reliability 0.87. — configured assumption
- Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output. — configured assumption
- AI orchestration: 0.15 human hours per AI effort-hour (~131h at avg $100/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review. Asserted constant, not yet calibrated. — calculated
- AI usage priced for anthropic/claude-sonnet-5 at $2/1M input and $10/1M output tokens (pricing snapshot; effective date on the analysis). Cached-token discounts are not modeled. — calculated
- Coordination overhead: k=0.05 across 4 people at avg $100/h. — calculated
- No backlog work items in company context (work.items); defaults applied. — configured assumption

## Warnings
- Task profiles use deterministic heuristics (no AI model configured): AI suitability and review intensity come from labels and defaults, not per-item analysis.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-ecommerce-replatform-1785381288199@eval.local)
- Analysis created Jul 29, 2026 (id `cms6xx73j003asf4401wfwv0h`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 85% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.75 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add backlog work items to company context (work.items).
