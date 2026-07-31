# Simulated reviews — platform-sre (trust, jira packet)

Model: claude-sonnet-4-5 · tokens 17601 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This document recommends a $53k, 9-week plan based entirely on uncalibrated estimates that would flip at 1.25× effort, contains a cost calculation error, contradicts itself on approval status, and admits the full backlog isn't even in the system—I would send it back for fundamental rework before any planning discussion.

Reading experience: verbose=true noisy=true scannable=false decision-clear=false — The decision is stated early but immediately undermined by contradictory approval status. Critical information is scattered: deadline risk buried in middle, cost reconciliation error invisible, uncalibrated estimates mentioned in three different places. The sensitivity table is useful but overwhelming. Would cut: the duplicate goal header, the synthetic approval details, the provenance section. Would lead with: expected cost $52,930 (±$44k), 9w timeline (pessimistic 14w misses deadline), UNCALIBRATED ESTIMATES in red. The 'internal review-gating index' is jargon that adds no decision value.

- **blocker** Contradictory approval status creates liability exposure — The document simultaneously claims to be approved ('Approved by Eval Admin on Jul 29, 2026') with 'next action: none' while stating it's 'Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.' This is legally and operationally incoherent—either it's approved or it requires review.
- **blocker** Cost breakdown doesn't reconcile to stated total — The expected cost breakdown sums to $53,130 ($43,180 + $7,112 + $306 + $2,332) but the stated expected cost is $52,930. This is a $200 discrepancy that suggests calculation errors throughout.
- **blocker** Estimates are completely uncalibrated — The entire financial and timeline recommendation rests on effort estimates that are explicitly uncalibrated defaults with zero historical validation. This is not a forecast—it's a guess dressed up with false precision.
- **blocker** Recommendation is fragile to normal estimation error — The sensitivity analysis shows the recommendation flips at 1.25× effort estimates. Since estimates are uncalibrated and typical software estimation error is 2-4×, this means the recommendation is essentially arbitrary.
- **blocker** Missing critical work items undermines scope claim — The document admits there are no backlog work items in the system and asks to add them, yet claims to recommend '70% scope' with specific deferred items. How can it know what 70% means without knowing the full backlog?
- **major** Task profiles based on heuristics, not analysis — The AI suitability and review intensity—key drivers of the cost difference between options—come from 'deterministic heuristics' and 'labels and defaults, not per-item analysis.' This means the core trade-off analysis is based on guesswork.
- **major** Pessimistic timeline exceeds deadline by 3 weeks — The document buries that the pessimistic case (14.13w) misses the 11-week deadline by 28%, which is a material risk for a 'peak-ready' goal with 'low risk tolerance.' This should be prominently flagged, not mentioned once mid-document.
- **major** Two work items have no effort estimates at all — The document admits two items have no estimates but doesn't explain how they're handled in the cost/timeline calculations or whether they're in the 70% scope or the deferred 30%.
- **major** Input completeness only 85% with no explanation of gaps — 15% of weighted context facts are missing, but the document doesn't explain which facts or how that affects the recommendation. This is material uncertainty presented as a footnote.
- **minor** Synthetic approval undermines document authenticity — The approval is explicitly synthetic ('Synthetic evaluation approval to exercise the review-gated export path'), which means this document has never been through actual review. Presenting it as approved is misleading.

## Engineering Manager — would_not_use
A well-structured analysis that clearly presents a recommendation I cannot trust because it's built on uncalibrated effort estimates, missing data for critical work items, and a fragile recommendation that flips at normal estimation variance.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is front-loaded well, and the table format scans easily. However, the provenance section adds noise (internal review-gating index, export metadata) that doesn't help me decide. The sensitivity table is conceptually dense—I had to read it twice to understand flip multipliers. I'd cut the provenance details and move open questions higher since they're blockers.

- **blocker** Uncalibrated effort estimates undermine all projections — The entire cost and timeline analysis rests on effort estimates that are explicitly uncalibrated defaults with zero historical validation. This means the $52,930 cost and 9.08w duration are guesses, not forecasts.
- **blocker** Missing effort estimates for in-scope work — Two work items lack effort estimates entirely, yet the analysis produces precise cost and duration numbers. I cannot assess whether the plan is realistic when foundational inputs are missing.
- **blocker** Recommendation is extremely fragile to effort uncertainty — The recommended plan flips if effort estimates are 25% higher—well within normal estimation error, especially for uncalibrated defaults. This suggests the recommendation is arbitrary given the input uncertainty.
- **major** Cannot verify which work is in-scope vs deferred — The document lists 8 deferred items but says estimates exist for 22 items total. I cannot determine what the 14 in-scope items are, whether they achieve the goal, or validate the sequencing without seeing the work breakdown.
- **major** Reviewer capacity assumption is unverified — The plan is sensitive to reviewer capacity (flips at 0.5×) but I see no evidence the assumed capacity was confirmed with my senior engineers. The expected $7,112 in reviewer time could represent significant load I haven't validated.
- **major** Heuristic task profiles instead of actual analysis — AI suitability and review intensity come from labels and defaults, not analysis of the actual work. This means the engineer-led vs AI-heavy comparison may be based on incorrect task characterization.
- **major** Pessimistic timeline exceeds deadline by 3 weeks — While expected duration meets the deadline, the pessimistic case (14.13w) misses by 3 weeks. Given uncalibrated estimates, I cannot assess whether this is realistic risk or understated.
- **minor** Resource contention delays are opaque — The timeline includes delays from resource contention, but I cannot see which packets are delayed, by how much, or whether the assumed resource pool is realistic for my team.
- **minor** Cannot trace recommendation origin — The document says this is 'the balanced pick across cost, schedule, and risk' but doesn't explain the scoring or tradeoff logic. I cannot verify why engineer-led beats balanced hybrid when they have the same risk rating and similar duration.
- **minor** Inputs completeness at 85% is unexplained — 15% of weighted context facts are missing, but I don't know which ones or how they affect the recommendation. This could be minor or could hide critical gaps.

## Synthesis — highest-confidence actions
- Fix the $200 arithmetic error in cost breakdown (deterministic_planning layer)
- Obtain actual effort estimates for SRE-409 and SRE-417 before presenting plan (missing_info_handling layer)
- Remove contradictory approval status: either mark as draft requiring review or remove 'Decision support only' disclaimer (product_presentation layer)
- Front-load uncalibrated estimates warning prominently, ideally before the recommendation (product_presentation layer)
- Import actual backlog work items to validate 70% scope claim (jira_normalization layer)

## Synthesis — reviewer disagreements
- Severity of contradictory approval status: Reviewer A calls it a 'blocker' creating 'liability exposure,' Reviewer B doesn't mention it
- Severity of synthetic approval: Reviewer A flags it as 'misleading' (minor), Reviewer B doesn't mention it
- Verbosity assessment: Reviewer A says 'too_verbose: true,' Reviewer B says 'too_verbose: false'
- Whether recommendation origin is traceable: Reviewer B flags inability to verify 'balanced pick' logic (minor), Reviewer A doesn't specifically call this out
