# Simulated reviews — payments-platform (cycle3, jira packet)

Model: claude-sonnet-4-5 · tokens 20820 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This tool recommends cutting 30% of scope to save 30% of cost despite being $420k under budget and 8 weeks ahead of schedule, based on uncalibrated effort estimates with 5 tickets completely unestimated—the optimization logic appears fundamentally broken.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is front-loaded and clear, the table is scannable, but there's conceptual noise: risk scores without definitions, confidence metrics without methodology, sensitivity tables that say nothing, assumptions that raise more questions than they answer. The 'primary tradeoff' callout is good but doesn't explain why we're not taking it. I'd cut the entire sensitivity section (adds no information), move the 5 missing estimates to the top as a blocker, and add one sentence explaining what the risk number means.

- **blocker** Recommended plan delivers only 70% scope when full scope costs 43% more for 43% more time — The tool recommends spending $100k for 70% scope in 5.85 weeks when option 6 delivers 100% scope for $143k in 8.35 weeks. That's 43% more money for 43% more scope and 43% more time—a linear tradeoff that makes the 70% recommendation indefensible. Why would I cut 30% of scope to save only 30% of cost?
- **blocker** All options finish in 6-11 weeks but the stated deadline is 14 weeks — The goal says 'deadline 14 weeks' but every option finishes between 5.85 and 10.64 weeks. Either the tool ignored the deadline constraint entirely, or the deadline isn't actually a constraint. If we have 14 weeks, why are we even considering scope cuts?
- **blocker** Budget constraint of $520k is never approached—highest option costs $256k pessimistic — The stated budget is $520k but the most expensive option costs $143k expected, $256k pessimistic. We're nowhere near the budget constraint, yet the tool is recommending scope cuts. This suggests the optimization didn't actually use the budget constraint.
- **blocker** Five work items have no effort estimates, undermining all cost projections — The tool lists 5 tickets with missing effort estimates in the clarification questions. If we don't know how long these take, the cost and duration numbers are fiction. The CEO will ask 'what's in the 30% we're cutting' and I can't answer.
- **major** Risk scores are unexplained and implausibly precise — Risk values like 0.08, 0.24, 0.35 appear with no definition of what they measure. Is this probability of failure? Schedule slip? Cost overrun? The precision (0.08 vs 0.24) implies a rigorous model but there's no explanation of inputs or calculation.
- **major** Effort estimates are 'uncalibrated defaults' with 0 logged outcomes — The assumptions section admits the effort estimates are defaults with zero historical validation. This means every cost and duration number is based on guesses, not data. I cannot defend these numbers to finance.
- **major** Missing 'work.items' context fact with no explanation of impact — The tool says 'Missing context fact: work.items (defaults applied, confidence lowered)' but doesn't explain what work.items is, what defaults were applied, or how this affects the recommendation. This could be critical or trivial—I can't tell.
- **major** AI-heavy option costs $73k less but is only 1.8 weeks slower—tradeoff not explored — The document mentions AI-heavy saves $73k for 1.8 weeks delay but doesn't explain why this isn't recommended given we have 14 weeks. With 8 weeks of schedule slack, why isn't cost optimization prioritized?
- **minor** Coordination overhead formula is opaque — The coordination overhead is 'k=0.05 across 11 people at avg $104/h' but there's no explanation of what k=0.05 means, why 11 people, or how this was calculated. Is this Brooks' Law? A proprietary formula?
- **minor** Sensitivity analysis shows no flip points, suggesting narrow testing range — Every sensitivity variable says 'No flip within tested range' which either means the recommendation is extremely robust, or the tool didn't test wide enough ranges. Given the other issues, I suspect undertesting.

## Engineering Manager — would_not_use
Cannot commit to this plan because five work items lack effort estimates and all estimates are uncalibrated defaults, making the $100k cost and 5.85 week timeline unreliable despite clear presentation of the recommendation.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is front and center which is good. The ranked options table is scannable. However, the sensitivity table is noise—it says nothing flips within tested range for every variable, so why show it? The confidence score formula in provenance is conceptual clutter. The duplicate goal statement at the top is redundant. I would cut the sensitivity table entirely and move open questions higher since they are blockers.

- **blocker** Missing effort estimates for 5 work items blocks any commitment — The document lists five tickets without effort estimates in the open questions. These are core work items. Without knowing if PAY-105 is 2 days or 2 weeks, the $100k budget and 5.85w timeline are fiction.
- **blocker** Uncalibrated defaults admitted but impact unclear — The assumptions section states effort estimates are uncalibrated defaults with 0 logged outcomes. This means the system guessed at effort for everything. Combined with 5 missing estimates, I have no idea what portion of the $100k is real vs placeholder.
- **blocker** No visibility into what work is actually included — The document never lists what work packets are in scope. I see 5 ticket IDs in the questions section, but what are the other items? What does 70% scope mean—70% of what baseline? I cannot assess feasibility without seeing the work breakdown.
- **major** Resource contention mentioned but not quantified — The document states some packets are delayed by resource contention, not dependencies. This is critical for planning—if my senior engineers are bottlenecked on reviews, the timeline slips. But there is no breakdown of where or how much contention exists.
- **major** Review load not validated against actual capacity — The cost breakdown shows $11,407 expected reviewer time, but I have no idea if this is 10 hours or 100 hours, or which engineers are expected to provide it. My seniors will reject this if the load is unrealistic.
- **major** Risk score lacks explanation — The recommended plan shows risk 0.08 while AI-heavy shows 0.35. These numbers are meaningless without knowing what they measure. Is 0.08 schedule risk, quality risk, delivery risk? I cannot assess whether low risk tolerance justifies 4x cost increase without understanding the metric.
- **major** Dependency sequencing completely absent — There is no mention of dependencies between work items. Payouts launch likely depends on audit work or vice versa. Without understanding sequencing, the 5.85w timeline could be wildly optimistic if critical path items are unidentified.
- **minor** Confidence score unexplained and suspiciously precise — Overall confidence 0.73 blends inputs completeness and plan confidence with specific weights, but this precision is false given missing estimates and uncalibrated defaults. The formula is explained but the output is not credible.

## Synthesis — highest-confidence actions
- Obtain effort estimates for PAY-105, PAY-111, PAY-121, PAY-129 and the fifth unnamed item before proceeding
- Add definition of risk metric to document explaining what 0.08 vs 0.35 measures
- Document what 'work.items' context fact is and explain impact of its absence on the analysis
- Remove or redesign sensitivity table since it provides no actionable information
- Explain why 70% scope is recommended when full scope fits within budget and deadline constraints

## Synthesis — reviewer disagreements
- Reviewer A focuses on broken optimization logic (ignoring constraints, irrational tradeoffs); Reviewer B focuses on missing execution details (dependencies, capacity validation)
- Reviewer A emphasizes the strategic problem (why cut scope when under budget); Reviewer B emphasizes the tactical problem (cannot commit team without estimates)
- Reviewer A questions the recommendation's rationality; Reviewer B questions the timeline's feasibility
