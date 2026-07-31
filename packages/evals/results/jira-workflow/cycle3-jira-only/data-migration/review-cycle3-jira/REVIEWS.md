# Simulated reviews — data-migration (cycle3, jira packet)

Model: claude-sonnet-4-5 · tokens 16345 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This analysis recommends a $12k AI-heavy approach to platform extraction based on uncalibrated effort estimates and shows zero engineering labor cost, making it indefensible to executive leadership without substantial additional validation and missing work breakdown.

Reading experience: verbose=true noisy=true scannable=false decision-clear=false — The decision is stated twice in headers but the critical context (zero engineering labor, uncalibrated estimates, low confidence) is buried in tables and assumptions. I'd cut: the duplicate goal header, the full 8-option table (show top 3), the provenance detail, and the synthetic approval. I'd lead with: recommended option, cost breakdown showing the $0 engineering labor, the 'uncalibrated estimates' warning, and what's missing (work items list). The sensitivity table is valuable but too detailed—just show the three variables that flip the decision. The document reads like a data dump rather than decision support.

- **blocker** Zero engineering labor for software extraction — The recommended option shows $0 engineering labor for extracting an order platform. This is implausible—even if AI does execution, someone must write specifications, validate outputs, integrate code, and deploy. The cost breakdown is missing critical labor categories.
- **blocker** Uncalibrated effort estimates undermine all cost projections — The document explicitly states effort estimates have zero calibration data. Every cost and duration projection depends on these estimates, making all numbers speculative. I cannot defend a $12k budget based on guesses.
- **blocker** Implausible cost differential between options — The recommended AI-heavy approach costs $11,916 while the engineer-led approach for the same 70% scope costs $72,702—a 6x difference. Without explanation of what work is eliminated (not just who does it), this suggests the options aren't actually delivering the same scope.
- **blocker** Missing critical cost categories — QA time, security review, and mentoring time are all $0. For a platform extraction touching order processing, security review is mandatory. The absence of QA for AI-generated code is a quality risk the CFO will immediately question.
- **major** Recommendation flips with 50% changes to three critical inputs — The sensitivity analysis shows the recommendation is unstable—halving reviewer capacity, AI suitability, or effort estimates all flip the decision. This fragility means small estimation errors invalidate the recommendation.
- **major** Low confidence score not explained in context — Overall confidence of 0.69 is labeled 'Low' but the document doesn't explain what this means for decision-making. Should we reject plans below 0.7? Is this acceptable risk? The CFO will ask what confidence level we require.
- **major** Missing work breakdown makes scope unknowable — The document references '26 work items' but doesn't list them. I cannot assess whether 70% scope is acceptable without knowing what's included vs. cut. The CEO will ask what we're not delivering.
- **major** Risk scores lack interpretation — Risk values (0.38, 0.26, 0.07) are presented without definition. Is 0.38 a 38% chance of failure? Cost overrun? Schedule slip? Without knowing what risk measures, I cannot evaluate the tradeoff between the 0.38 risk option and 0.07 alternatives.
- **major** Reviewer time dominates cost but capacity is fragile — Reviewer time is $8,780 of the $11,916 budget (74%), yet halving reviewer capacity causes a 516% cost increase. This suggests the plan depends on unrealistic reviewer availability that will break in practice.
- **minor** Synthetic approval undermines credibility — The approval is marked as synthetic evaluation data, not a real capacity confirmation. Presenting this as if it's been validated is misleading.

## Engineering Manager — would_not_use
This plan recommends AI agents execute a platform extraction for $11,916 with zero engineering labor, but relies on uncalibrated estimates, missing work item definitions, and unvalidated assumptions about AI capability that make it unusable for committing my team.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is front-loaded well, and the table format scans easily. However, the conceptual model is noisy: 'overall confidence' blends two different things (input completeness and plan confidence), risk is a number without interpretation, and the sensitivity table mixes flip conditions with impact percentages in ways that require re-reading. The cost breakdown shows dollars but not hours, making it hard to validate. I'd cut the provenance detail and expand the 'what is AI actually doing' section. The 'Decision support only' disclaimer at the top is good but the document then makes a firm recommendation anyway.

- **blocker** Zero engineering labor for platform extraction is not credible — The recommended plan shows $0 engineering labor cost. Platform extraction requires understanding existing architecture, data flows, API contracts, and migration sequencing. This cannot be done by AI agents alone, regardless of review capacity.
- **blocker** Work items are completely undefined — I cannot assess whether 26 work items of unknown scope and complexity can be AI-executed. The document admits this is missing and applied defaults.
- **blocker** Effort estimates are uncalibrated defaults — The plan explicitly states estimates have zero calibration data. I have no basis to believe the 5.69w timeline or that AI can execute this work.
- **blocker** Extreme sensitivity to reviewer capacity — At 0.5x reviewer capacity, the recommendation flips entirely and cost increases 516%. This means if my senior engineers have half the assumed review time available, the entire plan collapses. I need to know the assumed reviewer hours to validate this.
- **major** No breakdown of what AI is actually doing — The plan says 'AI cost for 26 work items' but doesn't specify which items are AI-suitable vs. human-required. For platform extraction, I need to know what's being automated.
- **major** Review load assumptions are invisible — Reviewer time is $8,780 expected cost but I don't know how many hours this represents, which engineers, or whether this is realistic given their other commitments. The cost breakdown doesn't show hours.
- **major** No dependency or sequencing information — Platform extraction has critical sequencing: you can't migrate consumers before the new service exists. The document mentions dependencies but shows none.
- **major** Rework assumptions may not apply to AI-generated code — The 0.11 rework probability is from company history, presumably human work. AI-generated platform code may have different failure modes (architectural misunderstanding, not typos).
- **minor** Risk score of 0.38 is unexplained — I don't know what 0.38 risk means in practice. Is this probability of failure? Expected overrun? The comparison shows Engineer-led has 0.07 risk, but no interpretation is provided.
- **minor** Coordination overhead seems low for 4 people — Only $162 expected coordination cost for 4 people over 5.69 weeks seems optimistic for platform work requiring alignment with consumers.

## Synthesis — highest-confidence actions
- Add engineering labor categories to cost model (design, integration, deployment) - both reviewers identify this as blocker
- Require work items list before generating plan - both reviewers identify missing work.items as blocker
- Define risk metric and provide interpretation guidance - both reviewers cannot interpret risk scores
- Show reviewer capacity assumptions (hours/week, names) in plan output - both reviewers flag this as critical missing info
- Add calibration requirement: block recommendations when effort estimates have 0 logged outcomes - both reviewers cite uncalibrated estimates as blocker

## Synthesis — reviewer disagreements
- Reviewer A rates presentation as 'not easy to scan' and 'decision not immediately clear'; Reviewer B rates 'easy to scan' and 'decision immediately clear'
- Reviewer A rates document as 'too verbose'; Reviewer B rates 'not too verbose'
- Reviewer A flags synthetic approval as 'minor' issue; Reviewer B does not mention it
- Reviewer A emphasizes CFO/CEO perspective on missing items; Reviewer B emphasizes team commitment perspective
