# Have v4 candidates in shadow with the platform pieces landed before the Q1 review.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $52,938, expected duration 9.21w. Overall confidence 0.72 (Moderate).

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Primary tradeoff: **Engineer-led** costs $22,688 more and is 3.95w slower, at risk 0.09 vs 0.09. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $52,938 | $29,014 – $96,493 | 9.21w | 0.09 | 0.63 |
| 2 | Engineer-led | $75,626 | $41,448 – $137,847 | 13.16w | 0.09 | 0.63 |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $22,470 | $41,026 | $74,756 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $4,890 | $8,977 | $16,501 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $306 | $474 | $751 |
| Rework | $1,348 | $2,461 | $4,485 |
| **Total** | **$29,014** | **$52,938** | **$96,493** |

## Sensitivity
- No tested variable flips the recommendation within the tested range.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | No flip within tested range | 100% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 1% | 97% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.2 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 5 people at avg $103/h. — calculated
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "medium" to "high" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "low" to "medium" based on task content.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-ml-experimentation-1785375618263@eval.local)
- Analysis created Jul 29, 2026 (id `cms6uot7g00d1sf8cvcdxzxn7`)
- Version: original analysis (no recompute overrides)
- Overall confidence 0.72 blends inputs completeness (0.85, weighted 40%) with the recommended option's plan confidence (0.63, weighted 60%).
