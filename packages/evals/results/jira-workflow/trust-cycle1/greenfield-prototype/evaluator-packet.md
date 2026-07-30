# Planning analysis — SYNTHETIC — Quill Labs — contract-review copilot prototype

Goal: Ship the design-partner prototype loop (upload → summary → redline export) inside the runway allocation.
Constraints: budget $60,000, deadline none, risk tolerance high.

# Ship the design-partner prototype loop (upload → summary → redline export) inside the runway allocation.

> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.

## Decision
**Engineer-led — 70% scope** — expected cost $39,011, expected duration 5.48w. Provisional — see the confirmations below.

Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance. Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

Evidence: Estimates for 16 items: 16 defaulted; heuristic task profiles; forecasts not yet calibrated (0 logged outcomes).
Sensitivity: Work-packet effort estimates flips the recommendation at ×2.00.

Primary tradeoff: **Engineer-led** costs $16,719 more and is 2.34w slower, at low risk vs low. Full comparison below.

Next action: none — approved by Eval Admin on Jul 29, 2026 (reason code: capacity_confirmed).

## Ranked options
Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.

| Rank | Option | Expected cost | Cost range (optimistic–pessimistic) | Expected duration | Duration range | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (recommended) | Engineer-led — 70% scope | $39,011 | $16,428 – $94,437 | 5.48w | 2.74w – 10.95w | Low |
| 2 | Engineer-led | $55,730 | $23,468 – $134,909 | 7.82w | 3.91w – 15.64w | Low |

## Cost breakdown — Engineer-led — 70% scope
| Cost bucket | Optimistic | Expected | Pessimistic |
| --- | --- | --- | --- |
| Engineering labor | $14,336 | $34,048 | $82,432 |
| AI usage (tokens) | $0 | $0 | $0 |
| Mentoring time | $0 | $0 | $0 |
| Reviewer time | $1,434 | $3,405 | $8,243 |
| QA time | $0 | $0 | $0 |
| Security review | $0 | $0 | $0 |
| Coordination overhead | $13 | $26 | $52 |
| Rework | $645 | $1,532 | $3,710 |
| **Total** | **$16,428** | **$39,011** | **$94,437** |

## Sensitivity
- Work-packet effort estimates: at ×2.00 of the current value, the recommendation flips.
- Loaded hourly labor rates: at ×2.00 of the current value, the recommendation flips.

| Variable | Description | Flip multiplier | Max cost impact | Max duration impact |
| --- | --- | --- | --- | --- |
| effort estimates | Work-packet effort estimates | ×2.00 | 50% | 50% |
| labor rates | Loaded hourly labor rates | ×2.00 | 50% | 0% |
| ai model price | AI model token pricing | No flip within tested range | 0% | 0% |
| ai suitability | Share of work suitable for AI execution | No flip within tested range | 0% | 0% |
| mentor capacity | Available mentor hours per week | No flip within tested range | 0% | 0% |
| reviewer capacity | Available reviewer hours per week | No flip within tested range | 0% | 0% |
| uncertainty spread | Estimate uncertainty spread | No flip within tested range | 0% | 0% |

## Assumptions
- Effort estimates are uncalibrated defaults (0 of 3 required logged outcomes). Log actual outcomes to calibrate. — configured assumption
- Rework probability uses the engine's uncalibrated default (0.15); provide history.reworkRate or log outcomes to calibrate. — configured assumption
- Coordination overhead: k=0.05 across 2 people at avg $95/h. — calculated
- No deadlines in company context (org.deadlines); defaults applied. — configured assumption
- No weekly mentor capacity in company context (team.mentorCapacity); defaults applied. — configured assumption
- No weekly review capacity in company context (team.reviewCapacity); defaults applied. — configured assumption
- No backlog work items in company context (work.items); defaults applied. — configured assumption
- No historical velocity in company context (history.velocityPerWeek); defaults applied. — configured assumption
- No historical cycle times in company context (history.cycleTimeHoursByCategory); defaults applied. — configured assumption

## Warnings
- Review capacity is not configured, so the absorption ceiling cannot be computed. Plans assume reviews consume general engineering time; add weekly review capacity to check how much AI output your team can absorb.
- Timeline includes resource waits: some packets are delayed by resource contention, not dependencies.

## Review decision history
- Jul 29, 2026 — Approved by Eval Admin. Reason code: capacity_confirmed. Synthetic evaluation approval to exercise the review-gated export path.

## Provenance
- Exported Jul 29, 2026 by Eval Admin (eval-greenfield-prototype-1785380010491@eval.local)
- Analysis created Jul 29, 2026 (id `cms6x5syy00jhsffcqub4hqsk`)
- Version: original analysis (no recompute overrides)
- Inputs completeness 60% (share of the weighted context facts the engine relies on that were provided).
- Internal review-gating index 0.49 — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.


## Open clarification questions the product surfaced
- Add deadlines to company context (org.deadlines).
- Add weekly mentor capacity to company context (team.mentorCapacity).
- Add weekly review capacity to company context (team.reviewCapacity).
- Add backlog work items to company context (work.items).
- Add historical velocity to company context (history.velocityPerWeek).
- Add historical cycle times to company context (history.cycleTimeHoursByCategory).
- Estimate effort for "Landing page with waitlist" (PROTO-601).
- Estimate effort for "Upload contract, get clause summary" (PROTO-602).
- Estimate effort for "Auth (magic link is fine)" (PROTO-603).
- Estimate effort for "Clause-diff view against our standard template" (PROTO-604).
- Estimate effort for "Billing: Stripe checkout for the pilot tier" (PROTO-605).
- Estimate effort for "Try LlamaParse vs our own PDF extraction" (PROTO-606).
- Estimate effort for "Redline export to Word" (PROTO-607).
- Estimate effort for "Basic org/teams so partners can invite counsel" (PROTO-608).
- Estimate effort for "Prompt eval harness for clause extraction quality" (PROTO-609).
- Estimate effort for "Data room: encrypt uploads, delete on request" (PROTO-610).
- Estimate effort for "Demo dataset of public contracts" (PROTO-611).
- Estimate effort for "Feedback widget + session replay" (PROTO-612).
- Estimate effort for "Deploy pipeline (staging + prod)" (PROTO-613).
- Estimate effort for "SOC 2 lite: answer the security questionnaire" (PROTO-614).
- Estimate effort for "Figure out pricing page copy" (PROTO-615).
- Estimate effort for "Make the app not look like a prototype" (PROTO-616).
