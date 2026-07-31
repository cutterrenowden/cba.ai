# Simulated reviews — payments-platform (trust, jira packet)

Model: claude-sonnet-4-5 · tokens 16854 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This document provides a mathematically sophisticated but operationally unusable recommendation because it cannot answer what we're building, why it costs $101k, or why I should trust numbers explicitly labeled as uncalibrated guesses with zero historical validation.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The top-line decision is clear and scannable. However, the document is conceptually noisy: it presents six decimal places of precision ($101,543) alongside admissions of zero calibration; it shows detailed sensitivity analysis while admitting inputs are 85% complete; it ranks options by cost while noting the ranking follows 'risk tolerance' (undefined). The warnings and assumptions are appropriately disclosed but scattered—I'd consolidate them into a single 'Confidence and Limitations' section immediately after the decision. The clarification questions at the bottom should be at the top as blockers. Cut the 'internal review-gating index' line entirely—it's noise.

- **blocker** Zero calibration makes all cost figures untrustworthy — The system explicitly states estimates are uncalibrated with zero historical validation. Every dollar figure is therefore speculative. A CFO would immediately ask why we're requesting $101k based on guesses.
- **blocker** Cannot determine what work is actually included — The document lists 12 deferred items by ticket ID but never describes what the 22 included items are. I cannot tell my CEO what we're building for $101k.
- **blocker** Missing actual scope description — The goal mentions 'payouts launch and audit work' but nowhere does the document describe what features, capabilities, or deliverables are included in the 70% scope recommendation.
- **major** Cost breakdown lacks critical components — QA time is $0, Security review is $0, Mentoring is $0. Either these activities aren't happening (unacceptable for a payments launch) or they're not modeled (making the cost wrong).
- **major** Unexplained 3x cost variance — The pessimistic case is $184k vs optimistic $56k—a 3.3x spread. No explanation of what drives this or which scenario is more likely. The CFO will ask why we can't narrow this.
- **major** Resource contention mentioned but not quantified — The timeline includes delays from 'resource contention' but gives no visibility into what resources are constrained, by how much, or whether we can resolve it. This could blow the schedule.
- **major** Heuristic task profiles undermine AI comparison — The document compares Engineer-led vs AI-heavy options but admits AI suitability comes from 'deterministic heuristics' and 'defaults, not per-item analysis.' The $57k cost difference between options may be fictional.
- **major** Missing risk definition — Options are labeled 'Low' vs 'Moderate' risk but the document never defines what this means. Schedule risk? Quality risk? Business risk? I cannot defend a risk rating I cannot explain.
- **major** Four work items have no estimates at all — Four items are explicitly called out as needing estimates. If these are in scope, the cost is wrong. If they're deferred, we don't know if we can hit the goal.
- **minor** Inputs completeness at 85% is unexplained — The system says it has 85% of needed inputs but doesn't say what's missing in the other 15%. This could be critical context that would change the recommendation.

## Engineering Manager — would_not_use
A well-structured analysis that clearly presents a recommendation, but built on uncalibrated estimates and missing critical inputs, making it unsuitable for committing my team without first gathering the missing effort data and re-running the forecast.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is clear at the top, and the structure is scannable. However, the document is conceptually noisy: the sensitivity table, review-gating index, and provenance details add cognitive load without helping me decide. I'd move sensitivity and provenance to an appendix. The warnings and open questions are valuable but get lost in the middle—I'd surface them immediately after the decision. The 'and 4 more' in deferred items is sloppy and undermines trust.

- **blocker** Critical effort estimates missing — Four work items have no effort estimates, yet the analysis produces specific cost and duration numbers. I cannot commit to a timeline when foundational inputs are missing.
- **blocker** Estimates are uncalibrated defaults — The analysis explicitly states estimates are uncalibrated with zero logged outcomes. This means the $101k cost and 6.25w duration are based on guesses, not historical performance data from my team.
- **blocker** Cannot verify which work is included — The document says 12 items are deferred but only lists 8 explicitly ('and 4 more'). I need to know exactly what's in and out of scope before committing.
- **major** Review capacity assumptions not validated — The sensitivity table shows reviewer capacity can impact duration by 91%, but there's no evidence my senior engineers have confirmed they can provide the required review hours. This is a critical dependency.
- **major** Heuristic task profiles instead of actual analysis — The system used deterministic heuristics rather than analyzing actual work items. This means AI suitability and review intensity are guesses based on labels, not the actual technical content.
- **major** Resource contention delays not explained — The timeline includes delays from resource contention, but I don't know which packets are affected or by how much. This makes the 6.25w estimate opaque.
- **major** Input completeness only 85% — 15% of the weighted context facts the engine needs are missing. I don't know which facts or how their absence affects the recommendation.
- **major** No backlog work items in context — The analysis applied defaults because no backlog items were provided. This suggests the work breakdown itself may be incomplete or defaulted.
- **minor** Coordination overhead calculation unclear — The formula 'k=0.05 across 11 people at avg $104/h' is opaque. I don't know if 11 people is realistic for my team or where k=0.05 comes from.
- **minor** Review-gating index not explained — The 0.72 review-gating index is described as 'not a calibrated probability' but I don't know what it means or whether 0.72 is good or bad.

## Synthesis — highest-confidence actions
- Require all work items to have effort estimates before generating cost/duration projections (block on missing PAY-105, PAY-111, PAY-121, PAY-129)
- Collect at least 3 logged outcomes to calibrate estimates before presenting dollar figures as decision-ready
- Surface missing estimates and open clarification questions as blockers at the top of the document, not buried at the bottom
- Define and document what 'Low' and 'Moderate' risk mean in the explanation layer
- Either explain why QA/security/mentoring are $0 or model them explicitly in the cost breakdown

## Synthesis — reviewer disagreements
- No substantive disagreements found. Both reviewers reach the same 'would_not_use' verdict and identify the same core blockers (uncalibrated estimates, missing effort data, unclear scope).
