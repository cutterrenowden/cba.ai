# Planning analysis — SYNTHETIC — Vantage Freight — ETA model platform

Goal: Have v4 candidates in shadow with the platform pieces landed before the Q1 review.
Constraints: budget $240,000, deadline none, risk tolerance medium.

# Have v4 candidates in shadow with the platform pieces landed before the Q1 review.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**AI-heavy — 70% scope** — expected cost $16,898, expected duration 5.91w. Provisional — see the confirmations below.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

Deferred at this scope (5 items): MLX-816, MLX-802, MLX-808, MLX-809, MLX-810 — lowest-priority work whose dependents are also deferred.

Evidence: Estimates for 18 items: 15 from story points, 3 defaulted; heuristic task profiles; forecasts not yet calibrated (0 logged outcomes).
Sensitivity: Work-packet effort estimates flips the recommendation at ×0.50.

Primary tradeoff: **Balanced hybrid — 70% scope** costs $13,356 more and is 0.15w slower, at moderate risk vs moderate. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | AI-heavy — 70% scope | $16,898 | $9,977 – $29,147 | 5.91w | 3.81w – 9.41w | Moderate |
| 2 | AI-heavy | $23,844 | $14,044 – $41,268 | 8.11w | 5.15w – 13.18w | Moderate |
| 3 | Balanced hybrid — 70% scope | $30,254 | $17,035 – $54,129 | 6.06w | 3.9w – 9.63w | Moderate |
| 4 | Balanced hybrid | $42,672 | $23,970 – $76,597 | 8.15w | 5.22w – 13.26w | Moderate |
| 5 | Engineer-led — 70% scope | $49,940 | $27,430 – $90,754 | 6.65w | 4.31w – 10.35w | Low |
| 6 | Engineer-led | $70,432 | $38,596 – $128,353 | 8.72w | 5.63w – 13.65w | Low |

## Cost breakdown — AI-heavy — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $4,696 | $7,293 | $11,433 |
| AI usage (tokens) | $76 | $118 | $185 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $3,040 | $5,617 | $10,571 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $59 | $91 | $145 |
| Rework | $2,106 | $3,779 | $6,813 |
| **Total** | **$9,977** | **$16,898** | **$29,147** |

## Sensitivity
- Work-packet effort estimates: at ×0.50 of the current value, the recommendation flips.
- Share of work suitable for AI execution: at ×0.50 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×0.50 | 99% | 99% |
| ai suitability | Share of work suitable for AI execution | ×0.50 | 137% | 4% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 99% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 1% | 93% |
| ai model price | AI model token pricing | No flip within tested range | 1% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.2 taken from company history. — historical measurement
- AI cost for 13 work items: 30k in / 15k out tokens per effort hour, retry factor 1.19 from model reliability 0.84. — configured assumption
- Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output. — configured assumption
- AI orchestration: 0.15 human hours per AI effort-hour (~71h at avg $103/h) priced as engineering labor — specification, steering, integration, and acceptance beyond formal review. Asserted constant, not yet calibrated. — calculated
- AI usage priced for anthropic/claude-sonnet-5 at $2/1M input and $10/1M output tokens (pricing snapshot; effective date on the analysis). Cached-token discounts are not modeled. — calculated
- Coordination overhead: k=0.05 across 3 people at avg $103/h. — calculated
- No backlog work items in company context (work.items); defaults applied. — configured assumption

## Warnings
- Task profiles use deterministic heuristics (no AI model configured): AI suitability and review intensity come from labels and defaults, not per-item analysis.
- Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-ml-experimentation-1785381289213@eval.local)
- Analysis created Jul 29, 2026 (id `cms6xx7o9006dsf44ongp9j04`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 85% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.73 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add backlog work items to company context (work.items).
- Estimate effort for "ETA model v4: error analysis on cold-chain lanes" (MLX-801).
- Estimate effort for "Try gradient-boosted quantile heads vs the current point estimate" (MLX-803).
- Estimate effort for "Label quality: audit late-delivery ground truth" (MLX-810).
