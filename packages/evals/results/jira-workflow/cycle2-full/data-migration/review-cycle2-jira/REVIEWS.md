# Simulated reviews — data-migration (cycle2, jira packet)

Model: claude-sonnet-4-5 · tokens 16069 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This analysis recommends spending $12k (4% of budget) on 70% scope with zero engineering labor and uncalibrated estimates — the numbers are incoherent and I cannot defend this to executives.

Reading experience: verbose=true noisy=true scannable=false decision-clear=false — The recommendation is buried after metadata, disclaimers, and confidence scores. The critical issue (recommending $12k for a $300k project) is never highlighted. The 8-option comparison table is noise when only one is recommended. The cost breakdown should lead, not follow. Multiple redundant headers ('Finish the extraction...' appears twice). The sensitivity table is detailed but I need to hunt for what matters. Cut 60% of this and lead with: recommended approach, total cost vs budget, what's included/excluded, and top 3 risks.

- **blocker** Recommended cost is 96% below budget with no explanation — The goal is to 'Finish the extraction inside the $300k program budget' but the recommendation is $11,916 (4% of budget). Either the budget is wildly wrong, the estimate is wildly wrong, or there's a massive scope mismatch. No explanation is provided for this 25x gap.
- **blocker** Zero engineering labor for an engineering project — The cost breakdown shows $0 engineering labor for extracting an order platform. This is either a catastrophic calculation error or means we're not actually doing the work. An extraction project cannot have zero engineering cost.
- **blocker** Recommending 70% scope with no justification — The recommendation cuts 30% of scope but provides no explanation of what gets cut, why, or whether this satisfies the business goal. The goal says 'finish the extraction' not 'finish 70% of the extraction.'
- **blocker** Effort estimates are completely uncalibrated — The document explicitly states effort estimates are uncalibrated defaults with 0 of 3 required logged outcomes. This means all cost and duration numbers are based on guesses, not data.
- **blocker** Missing critical work breakdown — The analysis references '26 work items' but provides no detail on what they are, their size, or their priority. I cannot defend a plan without knowing what work is included or excluded.
- **major** Low confidence (0.62) on recommended option — The tool itself rates the recommended plan confidence as 0.62 (Low). I cannot walk into an executive meeting with a plan the tool itself doesn't trust.
- **major** Reviewer time dominates cost but capacity is fragile — Reviewer time is $8,780 of the $11,916 cost (74%), yet sensitivity shows at 0.5x reviewer capacity the recommendation flips entirely and cost could increase 516%. This is a house of cards.
- **major** AI suitability assumption is unvalidated — The plan assumes a certain share of work is suitable for AI execution, but at 0.5x that assumption the recommendation flips and cost increases 510%. We have no validation this assumption is correct for order platform extraction.
- **major** Synthetic/fake approval in production export — The document shows a synthetic evaluation approval with a test email address, suggesting this is test data or the approval workflow is not real. I cannot present fake approvals to executives.
- **minor** No actual deadline despite 'date can flex' framing — The goal says 'the date can flex' but there's no baseline date to flex from. Missing org.deadlines context means we don't know if 5.69 weeks is acceptable.

## Engineering Manager — would_not_use
I would not use this analysis because it recommends a plan with zero engineering labor cost, relies on uncalibrated effort estimates with no historical validation, and lacks critical details about what work is being done and who will review it.

Reading experience: verbose=true noisy=true scannable=false decision-clear=true — The recommendation is clear at the top, which is good. However, the document is verbose with too many metadata fields (export timestamps, user IDs, version info, decision history) that distract from the decision. The 8-option comparison table is useful but overwhelming—I'd lead with top 3 options only. The sensitivity table is conceptually noisy (flip multipliers, max impacts) when I just need to know 'what assumptions matter most'. The assumptions section mixes critical gaps (missing work items) with technical details (token counts, retry factors) that could be footnoted. I'd cut: all the metadata header, the full 8-option table (show top 3), the detailed sensitivity table (keep only the flip risks), and consolidate warnings/assumptions into one 'risks' section. Lead with: recommendation, cost/duration, what's being cut (30% scope), top 3 risks.

- **blocker** Zero engineering labor cost is implausible — The recommended option shows $0 engineering labor in all scenarios (optimistic, expected, pessimistic). A platform extraction cannot be done with zero engineering time—someone has to architect, integrate, test end-to-end, and handle the 30% descoped work eventually.
- **blocker** No work item breakdown provided — I cannot judge if AI execution is realistic without seeing what the 26 work items actually are. Are they API endpoints? Database migrations? Service configurations? The document references 'work.items' as missing context.
- **blocker** Effort estimates are uncalibrated with zero historical data — The estimates have never been validated against actual outcomes. The document explicitly states 0 of 3 required logged outcomes exist. I cannot commit my team to a plan built on unvalidated assumptions.
- **blocker** Plan confidence too low for commitment — The recommended option has 0.62 plan confidence, labeled as 'Low'. The overall confidence is 0.69, also 'Low'. I need higher confidence to commit my team to execution.
- **blocker** Review load not validated against team capacity — The plan assumes $8,780 expected reviewer time but doesn't tell me how many hours that is, which engineers would do it, or whether it conflicts with their other work. The sensitivity analysis says at 0.50× reviewer capacity the recommendation flips entirely.
- **major** 30% scope cut not explained — The recommended option defers 'lowest-priority work' but doesn't specify what gets cut or the business impact. I need to know what we're not delivering.
- **major** AI suitability assumption not validated — The sensitivity analysis shows that if AI suitability is 0.50× current assumptions, the recommendation flips. But there's no evidence provided that the work is actually suitable for AI execution—it's just an assumption.
- **major** Rework cost seems low for AI-generated code — Expected rework is only $2,790 (23% of total cost) for AI-generated platform extraction code. This seems optimistic given the 0.88 model reliability and 11% rework probability.
- **major** No dependency sequencing visible — Platform extractions have critical path dependencies (data migration before cutover, API contracts before consumers, etc.). The document mentions 'Timeline includes resource waits' but shows no dependency graph or sequencing logic.
- **minor** Cost range is extremely wide — The pessimistic case ($22,337) is 3.3× the optimistic case ($6,763), indicating high uncertainty. Combined with low confidence scores, this makes the estimate unreliable for budget commitment.

## Synthesis — highest-confidence actions
- Investigate why engineering labor cost is $0 in the deterministic planning layer for AI-heavy options
- Require work.items context before generating recommendations (missing_info_handling should block or use better defaults)
- Add explanation logic to flag and explain large budget-estimate gaps (>50% variance)
- Redesign product presentation to lead with recommendation, cost vs budget, scope decisions, and top risks
- Implement calibration requirements: block low-confidence recommendations or require explicit override when effort estimates have 0 logged outcomes

## Synthesis — reviewer disagreements
- Reviewer A says 'decision_immediately_clear: false' while Reviewer B says 'decision_immediately_clear: true'
- Reviewer A frames the core issue as budget-estimate mismatch; Reviewer B frames it as zero engineering labor implausibility
- Reviewer A emphasizes executive defensibility; Reviewer B emphasizes team commitment and execution feasibility
