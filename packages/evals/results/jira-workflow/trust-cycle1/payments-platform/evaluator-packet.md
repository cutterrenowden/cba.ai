# Planning analysis — SYNTHETIC — Brightpath Payments — Q4 platform quarter

Goal: Land the payouts launch and audit work before Nov 6 without breaching the Q4 budget.
Constraints: budget $520,000, deadline 14 weeks, risk tolerance low.

# Land the payouts launch and audit work before Nov 6 without breaching the Q4 budget.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $100,247, expected duration 5.85w. Provisional — see the confirmations below.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Evidence: Estimates for 34 items: 30 from story points, 4 defaulted; heuristic task profiles; forecasts calibrated from logged outcomes.
The recommendation holds across the tested sensitivity range.

Primary tradeoff: **AI-heavy — 70% scope** costs $73,446 less and is 1.81w slower, at moderate risk vs low. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $100,247 | $55,946 – $179,484 | 5.85w | 3.81w – 9.03w | Low |
| 2 | AI-heavy — 70% scope | $26,800 | $15,085 – $49,501 | 7.66w | 4.9w – 12.52w | Moderate |
| 3 | AI-heavy | $37,653 | $21,402 – $67,683 | 10.64w | 6.92w – 16.68w | Moderate |
| 4 | Balanced hybrid — 70% scope | $57,491 | $32,188 – $104,345 | 7.02w | 4.57w – 10.97w | Low |
| 5 | Balanced hybrid | $81,514 | $45,837 – $146,052 | 10.03w | 6.52w – 15.52w | Low |
| 6 | Engineer-led | $143,207 | $79,922 – $256,409 | 8.35w | 5.44w – 12.91w | Low |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $46,410 | $83,653 | $150,011 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $6,497 | $11,407 | $20,590 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $1,090 | $1,673 | $2,583 |
| Rework | $1,949 | $3,514 | $6,300 |
| **Total** | **$55,946** | **$100,247** | **$179,484** |

## Sensitivity
- No tested variable flips the recommendation within the tested range.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | No flip within tested range | 100% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 2% | 96% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.14 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 11 people at avg $104/h. — calculated
- No backlog work items in company context (work.items); defaults applied. — configured assumption

## Warnings
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-payments-platform-1785380006890@eval.local)
- Analysis created Jul 29, 2026 (id `cms6x5qf2003gsffcl5u36cm2`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 85% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.73 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add backlog work items to company context (work.items).
- Estimate effort for "Fix drift between ledger totals and settlement reports" (PAY-105).
- Estimate effort for "Refund webhooks intermittently duplicated" (PAY-111).
- Estimate effort for "Rule editor autosave loses drafts" (PAY-121).
- Estimate effort for "Investigate intermittent 502s at the edge during deploys" (PAY-129).
