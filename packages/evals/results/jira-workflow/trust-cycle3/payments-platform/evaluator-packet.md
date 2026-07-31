# Planning analysis — SYNTHETIC — Brightpath Payments — Q4 platform quarter

Goal: Land the payouts launch and audit work before Nov 6 without breaching the Q4 budget.
Constraints: budget $520,000, deadline 14 weeks, risk tolerance low.

# Land the payouts launch and audit work before Nov 6 without breaching the Q4 budget.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $101,543, expected duration 6.25w. Provisional — see the confirmations below.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Deferred at this scope (12 items): PAY-117, PAY-133, PAY-104, PAY-108, PAY-109, PAY-110, PAY-112, PAY-113 and 4 more — lowest-priority work whose dependents are also deferred.

Evidence: Estimates for 34 items: 30 from story points, 4 defaulted; heuristic task profiles; forecasts not yet calibrated (0 logged outcomes).
The recommendation holds across the tested sensitivity range.

Primary tradeoff: **AI-heavy — 70% scope** costs $57,815 less and is 2.29w slower, at moderate risk vs low. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $101,543 | $56,118 – $184,056 | 6.25w | 4.04w – 9.75w | Low |
| 2 | AI-heavy — 70% scope | $43,728 | $25,717 – $75,702 | 8.54w | 5.55w – 13.37w | Moderate |
| 3 | AI-heavy | $57,192 | $34,081 – $98,031 | 10.64w | 6.92w – 16.68w | Moderate |
| 4 | Balanced hybrid — 70% scope | $68,000 | $38,595 – $121,016 | 7.34w | 4.73w – 11.49w | Low |
| 5 | Balanced hybrid | $93,237 | $53,444 – $164,261 | 10.03w | 6.52w – 15.52w | Low |
| 6 | Engineer-led | $143,207 | $79,922 – $256,409 | 8.35w | 5.44w – 12.91w | Low |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $46,500 | $84,656 | $153,714 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $6,510 | $11,544 | $21,098 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $1,155 | $1,787 | $2,788 |
| Rework | $1,953 | $3,556 | $6,456 |
| **Total** | **$56,118** | **$101,543** | **$184,056** |

## Sensitivity
- No tested variable flips the recommendation within the tested range.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | No flip within tested range | 100% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 2% | 91% |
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
- Task profiles use deterministic heuristics (no AI model configured): AI suitability and review intensity come from labels and defaults, not per-item analysis.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-payments-platform-1785381215529@eval.local)
- Analysis created Jul 29, 2026 (id `cms6xvn1a003gsfu4iegyfkpq`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 85% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.72 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add backlog work items to company context (work.items).
- Estimate effort for "Fix drift between ledger totals and settlement reports" (PAY-105).
- Estimate effort for "Refund webhooks intermittently duplicated" (PAY-111).
- Estimate effort for "Rule editor autosave loses drafts" (PAY-121).
- Estimate effort for "Investigate intermittent 502s at the edge during deploys" (PAY-129).
