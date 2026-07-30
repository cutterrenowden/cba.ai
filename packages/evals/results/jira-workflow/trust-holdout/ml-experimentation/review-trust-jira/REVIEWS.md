# Simulated reviews — ml-experimentation (trust, jira packet)

Model: claude-sonnet-4-5 · tokens 18972 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This tool recommends spending $17k of a $240k budget to deliver 70% scope using uncalibrated estimates and heuristic AI-suitability labels, which is indefensible without explaining why we're leaving money unspent and work undelivered.

Reading experience: verbose=true noisy=true scannable=false decision-clear=false — The decision is stated early but buried in qualifications. The cost breakdown table is helpful but the numbers are so low they distract rather than inform. The sensitivity table is dense and hard to interpret quickly. The 'Open clarification questions' at the very end should be surfaced earlier—they're critical gaps. I'd cut: the entire provenance section (move to appendix), the detailed sensitivity table (keep only the flip points), the assumptions list (keep only uncalibrated warning). I'd lead with: recommended option, total cost vs budget, scope delivered vs deferred (with descriptions), and critical gaps requiring resolution.

- **blocker** Recommendation contradicts stated constraints — Budget constraint is $240,000, yet the tool recommends a $16,898 plan that defers 30% of scope. No explanation for why we wouldn't spend more to deliver full scope when we have 14x the budget available.
- **blocker** Cost figures are implausibly low and unexplained — Engineering labor of $7,293 for 5.91 weeks suggests roughly 1 person at ~$25/hour, which doesn't match 'VP of Engineering' context. AI tokens at $118 total is negligible. These numbers need justification or are wrong.
- **blocker** Estimates are uncalibrated defaults — The model admits it has zero logged outcomes and is using defaults. I cannot defend a staffing recommendation built on uncalibrated assumptions to the CFO.
- **blocker** Missing work items and effort estimates — Three work items have no effort estimates, and the backlog context is empty. The recommendation is built on incomplete data.
- **major** AI suitability from heuristics, not analysis — The core premise—that AI can do this work cheaper—rests on heuristic labels, not actual assessment of the work. This is a critical input that's essentially guessed.
- **major** Sensitivity analysis shows model is fragile — The recommendation flips at 0.5x effort estimates or 0.5x AI suitability. Given that estimates are uncalibrated and suitability is heuristic, this means the recommendation is unstable.
- **major** No explanation of what work is deferred — Five items are deferred but I only get ticket IDs. I cannot tell executives what capabilities we're giving up or whether they're actually low priority.
- **major** Reviewer capacity is the bottleneck but not explained — The document states timeline is reviewer-bound and reviewer capacity has 93% duration impact, but doesn't tell me current reviewer capacity, who the reviewers are, or how to address this constraint.
- **major** Rework cost is 22% of total but basis is unclear — Rework is $3,779 of $16,898 (22%) based on 0.2 probability from 'company history,' but no detail on what history, how recent, or whether it applies to AI-heavy work.
- **minor** Input completeness only 85% — The model is missing 15% of weighted context facts it needs. Combined with uncalibrated estimates and heuristic suitability, confidence should be very low.

## Engineering Manager — would_not_use
This analysis recommends cutting 28% of scope to hit a 6-week timeline for under $17k, but the cost is implausibly low, critical inputs are missing or defaulted, and there's no explanation of what functionality gets deferred or whether my team has the required review capacity.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is front-loaded and clear, which is good. The table format scans well. However, the document is conceptually noisy—too many caveats, assumptions, and warnings scattered throughout. The 'Provenance' section with internal IDs and review-gating indices adds no decision value. The sensitivity table is useful but the 'flip multiplier' concept requires explanation. I'd cut: the provenance section, the internal review-gating index, the version note, and consolidate all the calibration warnings into one prominent callout at the top.

- **blocker** Scope cut has no impact analysis — The recommendation defers 5 items (28% of the backlog) but provides zero context on what those items do, why they're safe to defer, or how this affects the stated goal of 'v4 candidates in shadow with platform pieces landed'. I cannot commit to a plan that cuts a third of the work without understanding the functional impact.
- **blocker** Cost estimate is implausibly low — Expected cost of $16,898 for 5.91 weeks of work implies roughly $2,860/week. Even with heavy AI assistance, this is far below realistic loaded engineering costs. The breakdown shows $7,293 expected engineering labor, which at typical loaded rates ($150-200/hr) is only 36-48 hours total—less than one engineer-week for a 6-week project.
- **blocker** Reviewer capacity is critical but unspecified — The document warns that 'review capacity delays packets more than execution does' and shows reviewer time as the second-largest cost bucket ($5,617), but nowhere specifies who the reviewers are, how many hours/week they have available, or whether I actually have that capacity on my team. I cannot commit without knowing if my senior engineers can absorb this load.
- **blocker** Uncalibrated estimates acknowledged but not addressed — The document explicitly states estimates are 'uncalibrated defaults' with 0 logged outcomes, meaning the entire cost and duration forecast is based on guesswork. The sensitivity analysis shows a 2x flip threshold, meaning if estimates are off by 50% (entirely plausible with no calibration), the recommendation changes completely.
- **major** Missing effort estimates for 3 items — Three work items have no effort estimates at all, yet the plan includes them in the 70% scope. This means the cost and timeline are incomplete even within the proposed scope. I don't know if these are 2-hour tasks or 2-week tasks.
- **major** AI orchestration overhead is asserted, not measured — The model assumes 0.15 human hours per AI effort-hour for 'specification, steering, integration, and acceptance' but admits this is 'asserted constant, not yet calibrated'. This is a significant cost component (~$7,100 at 71h × $103/h) based on a guess.
- **major** No dependency or sequencing information — The document mentions 'dependents are also deferred' but provides no dependency graph, critical path, or sequencing constraints. I cannot validate whether the 6-week timeline is achievable or whether work can actually be parallelized as assumed.
- **major** Heuristic task profiles, not actual analysis — The document admits AI suitability and review intensity come from 'labels and defaults, not per-item analysis'. This means the core recommendation—use AI heavily—is based on generic heuristics, not an actual assessment of whether these specific ML tasks are suitable for AI execution.
- **minor** Rework probability source unclear — Rework is 20-40% of total cost ($3,779 expected) and is claimed to come from 'company history', but there's no indication this history is relevant to AI-assisted ML work. Historical rework rates for traditional development may not apply.
- **minor** Input completeness only 85% — The analysis is missing 15% of the weighted context facts it relies on. Combined with uncalibrated estimates and defaulted task profiles, this compounds uncertainty beyond what the ranges suggest.

## Synthesis — highest-confidence actions
- Require effort estimates for MLX-801, MLX-803, and MLX-810 before generating recommendations
- Surface missing information and critical gaps at the top of the document, not buried in 'Open clarification questions'
- When budget constraint is not binding, explain why scope is being deferred or recommend full-scope options
- Provide functional descriptions of deferred items and impact analysis on stated goals
- Consolidate all calibration warnings (uncalibrated estimates, asserted constants, heuristic profiles) into one prominent callout

## Synthesis — reviewer disagreements
- Verbosity: Reviewer A says 'too_verbose: true', Reviewer B says 'too_verbose: false'
- Scannability: Reviewer A says 'easy_to_scan: false', Reviewer B says 'easy_to_scan: true'
- Decision clarity: Reviewer A says 'decision_immediately_clear: false', Reviewer B says 'decision_immediately_clear: true'
- Severity of rework probability issue: Reviewer A rates 'major', Reviewer B rates 'minor'
