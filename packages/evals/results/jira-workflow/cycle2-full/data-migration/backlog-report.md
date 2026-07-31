# Finish the extraction inside the $300k program budget; the date can flex.

Decision Support Report

> Decision support only. Not an automated hiring or employment decision.

- **Exported:** Jul 29, 2026 by Eval Admin (eval-data-migration-1785371030605@eval.local)
- **Analysis:** created Jul 29, 2026 (id `cms6s05ea00kisf30jmqtalu2`)
- **Decision:** Approved by Eval Admin on Jul 29, 2026 — reason code: capacity_confirmed
  - Rationale: Synthetic evaluation approval to exercise the review-gated export path.
- **Version:** original analysis (no recompute overrides)
- **Overall confidence:** 0.72 (Moderate) — blends inputs completeness (0.80, weighted 40%) with the recommended option's plan confidence (0.66, weighted 60%).

## Recommendation
**Engineer-led — 70% scope** — Engineer-led delivery (scope 70%, lowest-priority work deferred). Expected cost $79,107 (optimistic $45,078 – pessimistic $140,057), expected duration 9.02w (6.01w–13.53w). Plan confidence 0.66 (Low).

Decision support only: staffing recommendations require human review.

## Ranked options
Recommended option first; remaining options ordered by expected cost. The recommendation is the engine's balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance).

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Risk | Plan confidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $79,107 | $45,078 – $140,057 | 9.02w | 0.07 | 0.66 |
| 2 | Contractor boost — 70% scope | $101,047 | $58,915 – $175,928 | 12.53w | 0.07 | 0.67 |
| 3 | Engineer-led | $113,009 | $64,397 – $200,080 | 12.88w | 0.07 | 0.66 |
| 4 | Contractor boost | $144,352 | $84,164 – $251,325 | 17.89w | 0.07 | 0.67 |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $34,843 | $61,488 | $109,526 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $8,285 | $14,390 | $25,117 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $800 | $1,200 | $1,800 |
| Rework | $1,150 | $2,029 | $3,614 |
| **Total** | **$45,078** | **$79,107** | **$140,057** |

## Sensitivity
- No tested variable flips the recommendation within the tested range.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | No flip within tested range | 100% | 100% |
| labor rates | Loaded hourly labor rates | No flip within tested range | 100% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 1% | 95% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability 0.11 taken from company history. — historical measurement
- Coordination overhead: k=0.05 across 8 people at avg $95/h. — calculated
- Missing context fact: org.deadlines (defaults applied, confidence lowered). — configured assumption
- Missing context fact: work.items (defaults applied, confidence lowered). — configured assumption

## Warnings
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "high" based on task content.
- Security sensitivity raised from declared "none" to "low" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Security sensitivity raised from declared "none" to "high" based on task content.
- Security sensitivity raised from declared "none" to "medium" based on task content.
- Timeline is reviewer-bound, not effort-bound: review capacity delays packets more than execution does. The plan stays feasible — the schedule stretches to fit review capacity.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.
