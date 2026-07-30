# Simulated reviews — data-migration (trust, jira packet)

Model: claude-sonnet-4-5 · tokens 18742 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This document recommends spending $23k of a $300k budget to deliver 70% scope using uncalibrated estimates on phantom work items, making it indefensible despite clear presentation.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is front-loaded and clear. The table format scans well. However, the document is conceptually noisy: it surfaces internal machinery (review-gating index, provenance IDs, reason codes) that distracts from the decision. The assumptions section is thorough but mixes critical gaps (no backlog items) with implementation details (token pricing). I'd cut the provenance section entirely and move the critical warnings (uncalibrated, no work items) to the top.

- **blocker** Recommended plan delivers only 70% of scope with massive budget headroom unexplained — The top recommendation delivers 70% scope for $23k against a $300k budget. The full-scope option costs only $33k. Either we massively over-budgeted (by 10x), the estimates are wrong, or critical work is missing. No explanation is provided for this enormous gap, making the recommendation indefensible.
- **blocker** Zero logged outcomes means all estimates are uncalibrated defaults — The document explicitly states estimates are uncalibrated with 0 of 3 required outcomes logged. This means every number is a guess. I cannot defend a staffing plan built entirely on unvalidated assumptions.
- **blocker** AI orchestration cost is asserted constant and uncalibrated — The model assumes 0.15 human hours per AI effort-hour but admits this is 'asserted constant, not yet calibrated.' This is a major cost driver (~$11k of engineering labor) based on a guess.
- **blocker** No actual backlog work items were provided to the model — The analysis admits no actual work items were in the input context - it used defaults. This means the model has no idea what work we're actually doing, yet recommends deferring 9 specific tickets by ID.
- **major** Task profiles use deterministic heuristics, not actual analysis — AI suitability judgments come from labels and defaults, not per-item analysis. The core recommendation (AI-heavy vs engineer-led) depends entirely on which work is AI-suitable, but that classification is mechanical, not reasoned.
- **major** Deferred work rationale is circular and unverifiable — The document says deferred items are 'lowest-priority work whose dependents are also deferred' but provides no priority ranking, dependency graph, or business impact analysis. I cannot verify this is the right 30% to cut.
- **major** Inputs completeness is only 80% with no breakdown — The model had only 80% of the inputs it wanted, but doesn't say which 20% is missing or how that affects the recommendation. This is a material gap in a planning document.
- **major** Sensitivity analysis shows the recommendation is extremely fragile — Three different variables flip the recommendation at 0.5x their current value. If reviewer capacity, AI suitability, or effort estimates are off by 50%, we picked the wrong plan. Given zero calibration, this is highly likely.
- **minor** Review-gating index is disclosed as non-calibrated heuristic — The 0.73 review-gating index is explicitly 'not a calibrated probability' yet appears to have gated this export. It's unclear what threshold was used or why this passed.
- **major** No explanation of why AI-heavy is recommended over engineer-led at same duration — AI-heavy and engineer-led have nearly identical durations (5.77w vs 5.72w) but AI-heavy costs $51k less. The only stated difference is risk (moderate vs low). Why accept higher risk for cost savings we don't need against a $300k budget?

## Engineering Manager — would_not_use
This plan recommends a $23k, 5.77-week AI-heavy approach with 30% scope cut, but relies entirely on uncalibrated effort estimates, unvalidated reviewer capacity, and heuristic task assignments — I cannot commit my team without actual data on these critical inputs.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is front-loaded and clear ($23k, 5.77w, AI-heavy 70% scope). The table format scans well. However, the Assumptions section is conceptually noisy — it mixes configured assumptions, calculations, and warnings without clear hierarchy. The sensitivity table is hard to interpret (what does 'flip multiplier ×0.50' mean in practice?). The provenance section adds audit metadata that clutters the decision context. I'd cut the internal review-gating index (0.73) — it's explicitly not calibrated so why show it? The warnings are buried mid-document but contain critical information (heuristic task profiles, resource waits). Overall: good structure, but key uncertainties are scattered across Assumptions, Warnings, and Sensitivity sections rather than surfaced as decision blockers.

- **blocker** Zero calibration on AI effort estimates — The entire cost and duration forecast depends on AI effort estimates that have never been validated. The document admits '0 of 3 required logged outcomes' and states estimates are 'uncalibrated defaults'. I have no basis to trust the $23k or 5.77w numbers.
- **blocker** Reviewer capacity assumption is invisible and critical — The sensitivity analysis shows that halving 'Available reviewer hours per week' flips the recommendation entirely, yet nowhere does the document state what reviewer capacity was assumed or whether my senior engineers have confirmed availability. This is the most fragile assumption and it's completely opaque.
- **blocker** 70% scope cut with no impact analysis — The plan defers 9 items including MIG-221, MIG-223, MIG-226, etc., but provides zero information about what these are, why they're lowest priority, or what business capability we lose. I cannot approve a 30% scope cut without understanding the tradeoff.
- **major** AI suitability determination is heuristic, not analyzed — The plan assumes 17 work items are AI-suitable, but admits this comes from 'labels and defaults, not per-item analysis'. For a migration extraction, I need to know which specific tasks are being handed to AI agents and why they're appropriate.
- **major** Rework cost model assumes human fixes AI output — The plan prices rework at human rates ($3,223 expected) but doesn't explain how rework probability (0.11) interacts with AI reliability (0.88) or what triggers human intervention vs. AI retry. The cost breakdown shows rework as 14% of total cost but the mechanism is unclear.
- **major** AI orchestration overhead is asserted, not measured — The plan assumes 0.15 human hours per AI effort-hour (~118h total) for 'specification, steering, integration, and acceptance' but admits this is 'Asserted constant, not yet calibrated'. This is $11k of labor cost based on a guess.
- **major** Resource contention delays are mentioned but not quantified — The timeline warning states 'some packets are delayed by resource contention, not dependencies' but doesn't show which packets, how much delay, or what resources are contested. This could significantly affect the 5.77w estimate.
- **major** No backlog work items in context — The analysis admits 'No backlog work items in company context (work.items); defaults applied' which means the 26 items being estimated are defaults, not our actual migration tickets. How can I trust a plan built on placeholder work?
- **minor** Input completeness only 80% — The provenance section shows only 80% of weighted context facts were provided. I don't know which 20% is missing or whether it affects the core recommendation.

## Synthesis — highest-confidence actions
- Block export until at least 3 logged outcomes are available to calibrate effort estimates (both reviewers, blocker severity)
- Require actual backlog work items (MIG-xxx tickets) instead of defaults before generating recommendations (both reviewers, blocker severity)
- Surface critical warnings (uncalibrated estimates, missing work items, heuristic profiles) as decision blockers at top of document, not buried in Assumptions section
- Require explicit statement of reviewer capacity assumption and validation from team before recommending AI-heavy approach (Reviewer B blocker, Reviewer A major)
- Provide business impact analysis for the 9 deferred items before recommending 70% scope cut (both reviewers, blocker/major severity)

## Synthesis — reviewer disagreements
- Reviewer A calls the budget gap ($23k vs $300k) a 'blocker' suggesting fundamental misunderstanding; Reviewer B doesn't highlight this as a primary issue
- Reviewer A focuses on executive defensibility; Reviewer B focuses on team commitment and execution risk
- Reviewer A rates 'review-gating index disclosure' as minor; Reviewer B rates 'input completeness 80%' as minor (different emphasis on metadata issues)
