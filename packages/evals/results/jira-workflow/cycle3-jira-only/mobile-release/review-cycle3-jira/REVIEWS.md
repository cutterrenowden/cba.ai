# Simulated reviews — mobile-release (cycle3, jira packet)

Model: claude-sonnet-4-5 · tokens 11158 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This document fails to deliver any staffing analysis and instead reports basic data quality issues that should have been caught before generating output, making it unusable for planning decisions.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is immediately clear (don't use this plan) but for the wrong reason—it's clear because there IS no plan. The 'Open clarification questions' section is noisy and distracting; it reads like a debug log rather than executive-facing output. The document is mercifully short, but that's because it contains no actual analysis. The structure is scannable, but there's nothing of value to scan.

- **blocker** Document delivers zero staffing analysis despite title claiming it — The document is titled 'Planning analysis — SYNTHETIC — Lumen Fitness — v9 mobile release' and I was told this is a 'quarterly staffing analysis for your organization.' However, it contains no headcount numbers, no hiring recommendations, no capacity analysis, no team composition suggestions, and no resource allocation. It's a complete mismatch between promise and delivery.
- **blocker** Fails on trivial data quality issue that should be pre-validated — The only substantive output is identifying a dependency cycle between two tickets. This is a basic data validation error that should be caught when tickets are created or linked, not surfaced as the primary output of a quarterly planning tool. This is like a financial planning tool refusing to run because of a typo in a spreadsheet cell.
- **blocker** Missing all fundamental planning inputs — The tool is asking for org budgets, work items, velocity, and cycle time—these are table stakes for any planning analysis. If these weren't provided, the tool should have failed immediately with clear input requirements, not generated a document. This suggests either broken input validation or the tool was run without proper setup.
- **major** Missing effort estimates for 9 out of scope items — The tool lists 9 work items without effort estimates. But these items (MOB-303 through MOB-322) don't appear anywhere else in the document and aren't connected to the stated goal. Why are these items being surfaced? Are they in scope? Out of scope? This creates confusion rather than clarity.
- **major** No connection between goal and analysis — The goal mentions 'onboarding v9 and the compliance work' but none of the listed work items (MOB-303 through MOB-322) appear to relate to onboarding or compliance. The dependency cycle involves MOB-311 and MOB-312, which aren't described. There's no traceability between what we're trying to achieve and what's being analyzed.
- **major** Constraint parameters appear fabricated or meaningless — The document claims 'budget none' which is nonsensical for a staffing analysis—every organization has budget constraints. 'Risk tolerance medium' is vague without definition. These look like placeholder values that were never properly configured, yet the tool proceeded anyway.
- **major** Recommended action is circular and unhelpful — The tool says to 'resolve the blockers above (or relax the binding deadline, budget, capacity, or policy) and run the analysis again.' But it just told me there's no budget constraint ('budget none'), and it hasn't analyzed capacity at all. This recommendation doesn't help me make progress—it's just 'fix your data and try again.'
- **minor** No indication of what 'policy gate' means or which ones failed — The decision mentions 'no candidate cleared every constraint and policy gate' but never defines what policy gates exist, which ones failed, or what candidates were evaluated. This jargon is unexplained and creates more questions than answers.

## Engineering Manager — would_not_use
The tool correctly identified data quality issues but failed to produce any actionable planning guidance, leaving me unable to commit to the Sep 25 deadline or even understand what's feasible.

Reading experience: verbose=false noisy=false scannable=true decision-clear=true — The presentation is actually fine—clear structure, decision up front, blockers listed. The problem is the decision itself is 'I cannot help you' rather than 'here are your options.' The format would work well if the content were actionable. I'd want the missing estimates grouped by priority (must-have for v9 vs. nice-to-have) so I know what to estimate first.

- **blocker** Dependency cycle should have been caught earlier — The tool found a cycle between MOB-311 and MOB-312. This is a data hygiene issue that should be caught in backlog refinement, not during quarterly planning. The tool treating this as a planning blocker wastes everyone's time—I need to know what's feasible given the backlog I have, even if imperfect.
- **blocker** Twelve missing effort estimates blocks all planning — The tool lists 12 work items without effort estimates. This suggests the analysis was run on an unrefined backlog. As an EM, I need to know: can we make the date if we estimate these conservatively? Optimistically? The tool should have produced scenarios, not refused to run.
- **blocker** Missing context data makes this unusable for iteration — The tool asks for org.budgets, work.items, velocity, and cycle time data from company context. Without knowing what data I need to provide or how to provide it, I cannot fix this and re-run. This is a setup failure, not a planning output.
- **major** No fallback plan or risk mitigation offered — Given a hard deadline (Sep 25, 8 weeks out) and medium risk tolerance, I expected the tool to say 'here's what fits if we cut scope' or 'here's the probability distribution.' Instead it says 'no plan recommended' with no alternatives. I still have to go into a planning meeting today.
- **minor** Unclear what 'policy gate' means — The document mentions 'policy gate' but never defines it. Is this a compliance requirement? A code review policy? An architectural review? I don't know if this is something I can waive or must escalate.

## Synthesis — highest-confidence actions
- Fix the dependency cycle between MOB-311 and MOB-312
- Provide effort estimates for the 12 listed work items (MOB-303, 304, 305, 309, 310, 314, 316, 322)
- Define what 'policy gate' means or remove the undefined term from output
- Move 'Open clarification questions' to a separate debug/diagnostic section or suppress from user-facing output
- Implement input validation that fails fast before generating a planning document when fundamental data is missing

## Synthesis — reviewer disagreements
- Severity of missing goal-to-work-item connection: Reviewer A calls it 'major', Reviewer B doesn't mention it
- Whether 'budget none' is a significant issue: Reviewer A rates it 'major', Reviewer B doesn't mention it
- Presentation quality: Reviewer A says 'visually_or_conceptually_noisy: true', Reviewer B says 'false'
- Whether the format/structure is good: Reviewer A criticizes it as having 'nothing of value to scan', Reviewer B says 'presentation is actually fine—clear structure'
