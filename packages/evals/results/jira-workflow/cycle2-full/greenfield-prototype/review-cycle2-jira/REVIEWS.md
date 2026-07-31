# Simulated reviews — greenfield-prototype (cycle2, jira packet)

Model: claude-sonnet-4-5 · tokens 53344 · simulated reviewers, not customers

## VP of Engineering — would_not_use
The tool failed to produce any recommendation because review capacity is not configured (a data problem, not a planning problem), then buried this fact in 500 lines of JSON describing impossible plans with synthetic effort estimates.

Reading experience: verbose=true noisy=true scannable=false decision-clear=false — The document leads with 'Status: failed' but then dumps 500+ lines of JSON for rejected plans. The critical insight (missing review capacity configuration) is buried in nested rejection reasons. A three-minute scan reveals no recommendation and no path forward. The 'Open clarification questions' section should be at the top with clear prioritization. All the cost/timeline detail for rejected plans should be cut entirely. The document needs an executive summary: 'Cannot generate plan. Missing input: review capacity. Next step: provide team.reviewCapacity in company context.'

- **blocker** No recommendation provided despite being the document's purpose — The document header promises a planning analysis but immediately states 'Status: failed' and 'recommendedPlanId: null'. A VP cannot walk into a meeting with 'the tool produced no output'.
- **blocker** Failure is due to missing input data, not actual constraint violation — Both rejected plans fail because 'the org sustains 0' review capacity. This is a configuration error (the tool doesn't know our review capacity), not a real planning problem. The document treats this as a hard constraint failure rather than flagging missing data.
- **blocker** Critical information buried in nested JSON — The actual reason for failure appears only inside 'rejectionReasons' arrays within rejected plan objects, requiring parsing deeply nested JSON. A three-minute scan cannot extract this.
- **major** Contradictory warnings about AI agent usage — The top warning says 'Review capacity supports 0% of the proposed AI output' and 'full agent execution of this backlog needs 2.43 review h/wk', but all assignments show 'executionMode: human' with no AI agents used. The warning describes a problem that doesn't exist in the plan.
- **major** Cost estimates provided for rejected, unexecutable plans — The document provides detailed cost breakdowns ($23k-$135k optimistic-pessimistic) for plans it has already rejected as infeasible. These numbers are meaningless and create confusion about what is actually being proposed.
- **major** Timeline estimates for impossible plans — The document provides 'durationWeeks' (3.91-15.64 weeks) and detailed Gantt-style schedules for plans it has rejected. This wastes cognitive load on numbers that cannot be acted upon.
- **major** No guidance on how to fix the problem — The document identifies that review capacity is the binding constraint but provides no recommendation on how much capacity is needed, who should provide it, or what the cost/timeline tradeoff would be.
- **major** Synthetic fixture data makes validation impossible — All 16 work packets have identical effort estimates (16/32/64 hours) and are labeled 'synthetic-fixture'. I cannot verify whether these represent real work or placeholder data, making the entire analysis untrustworthy.
- **minor** Confidence score without explanation — Both plans show 'confidence: 0.417' but there is no explanation of what this means, how it was calculated, or why it's the same for both 100% and 70% scope plans.
- **minor** Open questions list is not actionable — The document lists 22 open clarification questions but provides no prioritization, no indication of which are blocking, and no way to answer them within the tool. This is a data collection TODO list, not planning output.

## Engineering Manager — would_not_use
This document cannot support a commit decision because both plans are rejected due to an unexplained review capacity constraint, all effort estimates are missing placeholders, and the analysis ran without foundational inputs like deadlines, dependencies, or historical velocity.

Reading experience: verbose=true noisy=true scannable=false decision-clear=false — The critical information—'no valid plan exists'—is buried in a warning after a 'Status: failed' line. The JSON dump is 400+ lines of rejected plans with identical packet structures repeated 32 times. The open questions are mixed in at the end. I would lead with: 'Cannot generate plan: review capacity is zero. Provide team.reviewCapacity or confirm engineers self-review.' Then list the 16 missing effort estimates. Cut the entire JSON—show a summary table instead.

- **blocker** No valid plan exists, blocking constraint unexplained — Both plans are rejected with 'REVIEWER_CAPACITY_EXCEEDED' but the document never defines what review capacity means, why the org has zero, or what action would unblock this. The warning says 'reduce the agent share or scope, or add review capacity' but there's no agent share in these plans—all assignments show 'executionMode: human'.
- **blocker** All effort estimates are missing—analysis ran on placeholders — Every single task (PROTO-601 through PROTO-616) appears in the open questions asking for effort estimates. The JSON shows identical effort for all 16 tasks (16/32/64 hours), labeled 'synthetic-fixture'. This means the cost, duration, and schedule are all fabricated.
- **blocker** Review load assumptions are nonsensical — The plan claims 'founding-engineers' will review their own code (resourceRef: founding-engineers in reviewChains), allocating 3.2 hours of review per 32-hour task. With 2 engineers doing all work and all reviews, the review capacity should equal their availability, not zero. The math doesn't close.
- **major** Dependencies and sequencing are invisible — All 16 packets show 'dependencies: []' and the schedule is purely serial (each task waits for the previous). Real work has dependencies—auth before billing, data room before upload, deploy pipeline before production. The schedule field shows 'waitedForResources: true' for 15/16 tasks but no dependency graph.
- **major** Critical context questions unanswered — The open questions list asks for org.deadlines, team.reviewCapacity, team.mentorCapacity, work.items, history.velocityPerWeek, and history.cycleTimeHoursByCategory—all foundational inputs. Without these, the analysis is running blind.
- **minor** Cost breakdown includes phantom line items — The cost structure shows 'ai: 0', 'mentor: 0', 'qa: 0', 'securityReview: 0' for a plan with no AI execution, no mentorship, no QA, and no security review. Why surface these? The 'coordination' cost is $37 on a $55k plan—0.07%—reported to two decimal places.
- **minor** Confidence and risk metrics are unexplained — The plan reports 'risk: 0.15' and 'confidence: 0.417' with no definition, scale, or derivation. Is 0.417 confidence good or bad? What does 0.15 risk mean for a prototype with 'risk tolerance: high'?

## Synthesis — highest-confidence actions
- Replace 'Status: failed' + JSON dump with executive summary: 'Cannot generate plan. Root cause: review capacity not configured. Next step: provide team.reviewCapacity in company context or confirm engineers self-review.'
- Move the 22 open questions to the top with clear labels: 'BLOCKING: effort estimates for all 16 tasks' vs 'OPTIONAL: historical velocity for calibration'
- Remove all cost/timeline detail for rejected plans—show only the rejection reason and required fix
- Fix the review capacity logic: if engineers are assigned to review their own work, their review capacity should equal their availability, not zero
- Add dependency modeling: require users to specify task dependencies or infer obvious ones (auth → billing, deploy → production) rather than leaving all empty

## Synthesis — reviewer disagreements
- Reviewer A frames this as 'configuration error' while Reviewer B frames as 'unexplained constraint'—same issue, different emphasis
- Reviewer A focuses on 'cannot defend to executives' while Reviewer B focuses on 'cannot commit team'—different stakeholder concerns
- Reviewer A calls synthetic data 'untrustworthy' while Reviewer B calls it 'placeholder'—same data, different severity framing
