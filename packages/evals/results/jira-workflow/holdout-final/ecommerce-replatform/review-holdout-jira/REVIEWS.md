# Simulated reviews — ecommerce-replatform (holdout, jira packet)

Model: claude-sonnet-4-5 · tokens 16459 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This analysis recommends spending $90k over 6 weeks but relies on uncalibrated estimates, undefined risk metrics, unexplained scope cuts, and doesn't describe the actual work or team—I cannot defend it to executives.

Reading experience: verbose=true noisy=true scannable=false decision-clear=true — The decision is clear (Engineer-led 70% scope, $90k, 6 weeks) but I had to wade through duplicate goal statements, synthetic evaluation metadata, provenance details, and assumption lists to understand the tradeoffs. The ranked options table is good but the 'risk' column is meaningless without definition. The sensitivity table is conceptually noisy—I don't care about 'uncertainty spread' or 'mentor capacity' that show no impact. Cut everything below the ranked options table except a brief 'key assumptions and risks' section. Lead with: decision, cost/timeline, what we're cutting (70% scope means what?), and the one real tradeoff (AI-heavy is $73k cheaper but risk 0.37 vs 0.07—then define risk).

- **blocker** Unexplained massive budget underspend — The goal states a $430k program budget, but the most expensive option costs $223k (pessimistic case for Engineer-led full scope). Either the budget is wrong, major costs are missing, or we're looking at a fraction of the program. No explanation provided.
- **blocker** Risk metric completely undefined — The entire recommendation pivots on 'risk 0.07 vs 0.37' but nowhere does the document define what this number means. Is it probability of failure? Schedule slip? Quality issues? I cannot justify paying 5x more for undefined risk reduction.
- **blocker** No description of what we're building — The document never describes the actual work. What is 'storefront replatform'? What technology? What's in scope vs out? I need this to assess whether the estimates are reasonable.
- **blocker** No team composition or availability — The document mentions '9 people' in coordination overhead but never says who they are, their roles, their availability, or whether we actually have these people. Can't staff a project without knowing the team.
- **blocker** Scope reduction impact unexplained — Cutting 30% of scope (100% to 70%) only reduces timeline from 8.79w to 6.16w (30% reduction) but costs drop from $128k to $90k (only 30% reduction). This suggests the cut scope was cheap/fast work, but no explanation of what was cut or why it matters so little.
- **major** AI cost savings don't make sense — AI-heavy option costs $17k vs $90k for Engineer-led (5.3x difference) but takes only 0.33w longer. If AI is that much cheaper and nearly as fast, why isn't everyone using it? The risk number is the only differentiator but it's undefined. Also, AI usage shows $0 in the cost breakdown for Engineer-led, suggesting the comparison is between human work and AI work, but this isn't explained.
- **major** Uncalibrated estimates admitted — The document explicitly states effort estimates are 'uncalibrated defaults' with 0 logged outcomes. This means the numbers are guesses. Combined with sensitivity showing a 1.25x multiplier flips the recommendation, this is highly unstable.
- **major** Resource contention mentioned but not quantified — The document warns that 'some packets are delayed by resource contention' but doesn't say which resources, how much delay, or whether this affects the recommendation. This could be hiding significant schedule risk.
- **major** Missing work items context — The assumptions section says work.items context is missing and defaults were applied, lowering confidence. This suggests the tool doesn't know what work needs to be done, which undermines all estimates.
- **minor** Contractor option is slower and more expensive — The 'Contractor boost — 70% scope' option costs $127k and takes 12.28w, making it both more expensive and slower than Engineer-led at 6.16w. This suggests contractors aren't actually boosting anything, which is counterintuitive and unexplained.

## Engineering Manager — would_not_use
This analysis clearly presents a recommendation but is built on uncalibrated estimates and missing work breakdown data, making the cost and timeline projections too unreliable to commit my team against a hard deadline and fixed budget.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is front-loaded well, but the ranked options table has too many columns with unexplained metrics (risk, plan confidence). The sensitivity table is conceptually noisy—flip multipliers and impact percentages require too much interpretation. I'd cut the full ranked table to just top 3 options, remove the sensitivity table entirely (or move to appendix), and add a simple critical path diagram. The provenance section adds no value for execution decisions.

- **blocker** Missing work breakdown blocks execution planning — I cannot commit my team without knowing what work packets exist, their dependencies, or sequencing. The document references work packets and dependencies but provides no actual breakdown.
- **blocker** Uncalibrated effort estimates undermine all projections — Zero logged outcomes means these estimates have never been validated against reality. Cost and duration projections built on uncalibrated estimates are speculation, not planning.
- **blocker** Extreme cost uncertainty makes budget commitment impossible — The recommended plan's pessimistic case ($157k) is 3x the expected case ($90k) and represents 36% of the entire program budget. This range is too wide to commit against a $430k program budget.
- **blocker** Fragile recommendation flips with normal estimation variance — A 25% estimation error would flip the recommendation to a different plan. Given uncalibrated estimates, 25% error is optimistic—I'd expect 50-100% variance on first attempts.
- **major** No reviewer capacity validation — The plan assumes $10,336 of reviewer time (expected case) but doesn't identify which senior engineers will provide this or confirm their availability. I need names and confirmed capacity before committing.
- **major** Resource contention delays not quantified — The warning says some packets are delayed by resource contention, but doesn't say which packets, how long the delays are, or whether the 6.16w duration accounts for this. Critical for sequencing.
- **major** No actual dependency graph or critical path — For a 6-week delivery commitment, I need to see the critical path and understand which dependencies could slip the schedule. The document mentions dependencies but shows none.
- **major** 70% scope cut not explained — The recommended plan cuts 30% of scope but doesn't say what gets cut, whether it's negotiable, or how it affects the 'cut over the storefront' goal. I can't assess feasibility without knowing what's in vs out.
- **minor** Coordination overhead formula not validated for this team — The k=0.05 coefficient across 9 people may not reflect this team's actual coordination cost. Without context on whether these 9 people are co-located, distributed, or cross-functional, I can't validate this.
- **minor** Risk scores lack operational meaning — Risk values like 0.07 vs 0.37 are presented without definition. Is this probability of failure? Schedule slip? Cost overrun? I can't use these numbers without knowing what they measure.

## Synthesis — highest-confidence actions
- Add explicit definition of risk metric including what it measures and how it's calculated
- Provide work breakdown showing specific work packets, effort estimates per packet, and dependencies
- Explain what work is included in 70% scope vs what is cut and validate this meets the stated goal
- Calibrate effort estimates using at least 3 logged outcomes from similar past work before presenting cost/duration projections
- Remove or clearly explain the $430k program budget vs $90k-$223k option cost discrepancy

## Synthesis — reviewer disagreements
- Reviewer A calls document 'too verbose'; Reviewer B says 'too_verbose: false'
- Reviewer A emphasizes budget discrepancy ($430k vs $90k) as blocker; Reviewer B focuses on execution feasibility without mentioning budget gap
- Reviewer A questions why AI is so much cheaper; Reviewer B accepts cost difference but questions operational risk definition
- Reviewer A rates coordination overhead as minor issue; Reviewer B also rates it minor but for different reason (formula validation vs team structure)
