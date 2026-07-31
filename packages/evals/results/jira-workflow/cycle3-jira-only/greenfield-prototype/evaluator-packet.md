# Planning analysis — SYNTHETIC — Quill Labs — contract-review copilot prototype

Goal: Ship the design-partner prototype loop (upload → summary → redline export) inside the runway allocation.
Constraints: budget $60,000, deadline none, risk tolerance high.

## Decision

No plan is recommended: no candidate cleared every constraint and policy gate.

Why:
- Review capacity supports 0% of the proposed AI output: full agent execution of this backlog needs 2.43 review h/wk and the org sustains 0 (demand exceeds capacity by 2.43 h/wk). Agent-heavy plans remain schedulable — their timelines stretch to fit review capacity — and are only rejected when a deadline, budget, or policy makes that stretch infeasible.
- No policy-valid plan exists for this input; see rejected candidates for the binding constraints.

What was evaluated and rejected:
- engineer_only@1: Plan needs 6.55 review h/wk but the org sustains 0 (review capacity supports 0% of the plan's demand). This plan is infeasible at current review capacity: reduce the agent share or scope, or add review capacity. (Reviewer-bound plans that CAN stretch their timeline are not rejected - they carry a timeline warning instead.)
- engineer_only@0.7: Plan needs 6.54 review h/wk but the org sustains 0 (review capacity supports 0% of the plan's demand). This plan is infeasible at current review capacity: reduce the agent share or scope, or add review capacity. (Reviewer-bound plans that CAN stretch their timeline are not rejected - they carry a timeline warning instead.)

Next action: resolve the blockers above (or relax the binding deadline, budget, capacity, or policy) and run the analysis again.

## Open clarification questions the product surfaced
- Provide org.deadlines in company context.
- Provide team.mentorCapacity in company context.
- Provide team.reviewCapacity in company context.
- Provide work.items in company context.
- Provide history.velocityPerWeek in company context.
- Provide history.cycleTimeHoursByCategory in company context.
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
