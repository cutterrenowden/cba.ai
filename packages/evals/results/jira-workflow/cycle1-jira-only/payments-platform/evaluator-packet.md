# Planning analysis — SYNTHETIC — Brightpath Payments — Q4 platform quarter

Goal: Land the payouts launch and audit work before Nov 6 without breaching the Q4 budget.
Constraints: budget $520,000, deadline 14 weeks, risk tolerance low.

# Land the payouts launch and audit work before Nov 6 without breaching the Q4 budget.

Decision Support Report

> Decision support only. Not an automated hiring or employment decision.

- **Exported:** Jul 29, 2026 by Eval Admin (eval-payments-platform-1785367544061@eval.local)
- **Analysis:** created Jul 29, 2026 (id `cms6pqm1i003gsf3oimw6ehwn`)
- **Decision:** Approved by Eval Admin on Jul 29, 2026 — reason code: capacity_confirmed
  - Rationale: Synthetic evaluation approval to exercise the review-gated export path.
- **Version:** original analysis (no recompute overrides)
- **Overall confidence:** 0.73 (Moderate) — blends inputs completeness (0.85, weighted 40%) with the recommended option's plan confidence (0.65, weighted 60%).

## Recommendation
**Engineer-led — 70% scope** — Engineer-led delivery (scope 70%, lowest-priority work deferred). Expected cost $100,247 (optimistic $55,946 – pessimistic $179,484), expected duration 5.85w (3.81w–9.03w). Plan confidence 0.65 (Low).

Decision support only: staffing recommendations require human review.

## Ranked options
Recommended option first; remaining options ordered by expected cost. The recommendation is the engine's balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance).

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $100,247 | $55,946 – $179,484 | 5.85w | 0.08 | 0.65 |
| 2 | AI-heavy — 70% scope | $26,800 | $15,085 – $49,501 | 7.66w | 0.35 | 0.62 |
| 3 | AI-heavy | $37,653 | $21,402 – $67,683 | 10.64w | 0.35 | 0.64 |
| 4 | Balanced hybrid — 70% scope | $57,491 | $32,188 – $104,345 | 7.02w | 0.24 | 0.64 |
| 5 | Balanced hybrid | $81,514 | $45,837 – $146,052 | 10.03w | 0.24 | 0.65 |
| 6 | Engineer-led | $143,207 | $79,922 – $256,409 | 8.35w | 0.08 | 0.65 |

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
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z); review AI cost assumptions.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.


## Open clarification questions the product surfaced
- Provide work.items in company context.
- Estimate effort for "Fix drift between ledger totals and settlement reports" (PAY-105).
- Estimate effort for "Refund webhooks intermittently duplicated" (PAY-111).
- Estimate effort for "Rule editor autosave loses drafts" (PAY-121).
- Estimate effort for "Investigate intermittent 502s at the edge during deploys" (PAY-129).
