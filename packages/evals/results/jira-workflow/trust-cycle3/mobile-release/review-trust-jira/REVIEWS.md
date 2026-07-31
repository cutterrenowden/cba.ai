# Simulated reviews — mobile-release (trust, jira packet)

Model: claude-sonnet-4-5 · tokens 12621 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This tool performed input validation, found the backlog incomplete and misconfigured, and stopped without attempting any planning analysis or providing any staffing recommendation.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The decision is immediately clear (there isn't one), and the document is scannable, but it's conceptually noisy because it mixes configuration errors, data gaps, and backlog issues without prioritization. The 'clarification questions' section is particularly confusing—it reads like helpful suggestions but is actually a list of missing prerequisites. I'd cut everything except: (1) the dependency cycle with item titles/descriptions, (2) which estimates are missing and why they matter, (3) one concrete next step.

- **blocker** No recommendation means no planning value — The entire purpose of a planning tool is to produce a staffing recommendation. This document explicitly states it has none, making it useless for the stated purpose of defending a plan to executives.
- **blocker** Dependency cycle detection without resolution guidance — The tool found a cycle (MOB-311 -> MOB-312 -> MOB-311) but provides zero context about what these items are, why they're circular, which dependency is likely wrong, or what the business impact of breaking the cycle would be. I cannot fix this without investigating the backlog myself.
- **blocker** Missing effort estimates block analysis but no fallback provided — Eight work items lack effort estimates, preventing planning. A useful tool would either use historical data to infer estimates, show a plan with uncertainty ranges, or at minimum indicate which items are critical path vs. nice-to-have. Instead it just lists them and stops.
- **major** Configuration gaps presented as user error — The tool blames missing configuration (no AI model, no budgets, no velocity data) but doesn't explain whether these are optional features or required inputs, what the impact of each gap is, or whether any planning is possible without them. This feels like the tool punting responsibility.
- **major** No partial or degraded analysis offered — Even with missing data, a planning tool should offer something: estimated timeline ranges, critical path analysis of known items, sensitivity analysis, or risk assessment. This tool provides literally nothing when it hits obstacles.
- **blocker** Zero cost or staffing information — The document title promises 'quarterly staffing analysis' but contains no headcount numbers, no cost estimates, no capacity analysis, no hiring recommendations—nothing that would inform a staffing decision.
- **major** Unclear what 'policy gate' means or which failed — The rejection reason mentions policy gates but never defines them, lists which ones exist, or explains which specific policies failed. I cannot address constraints I cannot identify.
- **major** No indication of what work IS plannable — The backlog has 12+ items mentioned. Even if some are blocked, surely some subset could be planned. The tool doesn't indicate what percentage of work is affected, what could proceed, or what the partial delivery would look like.
- **major** Missing context on goal feasibility — The stated goal is 'Make the Sep 25 store submission' with an 8-week deadline. The tool never assesses whether this goal is remotely achievable, overly conservative, or impossible—even in qualitative terms.
- **minor** Clarification questions are data entry tasks, not clarifications — The 'clarification questions' section is mislabeled—these are missing required inputs, not questions needing judgment. The framing suggests the tool is trying to help when it's actually listing prerequisites.

## Engineering Manager — would_not_use
This is a configuration error report, not a staffing analysis—it provides no plan, no workload assessment, no capacity analysis, and no actionable recommendation beyond 'fix your data and try again.'

Reading experience: verbose=false noisy=false scannable=true decision-clear=true — The presentation is actually fine—clear structure, scannable, decision up front. The problem is the decision is 'I have no plan for you' and the content is a configuration checklist, not a staffing analysis. It's well-formatted failure.

- **blocker** No plan delivered despite being a planning analysis — The document is titled 'Planning analysis' but explicitly states 'No plan is recommended: no candidate cleared every constraint and policy gate.' There is no staffing analysis, no workload breakdown, no timeline, no resource allocation—nothing to execute against.
- **blocker** Dependency cycle blocks all planning but provides no resolution guidance — A circular dependency (MOB-311 -> MOB-312 -> MOB-311) prevents any plan from being generated, but the document offers no analysis of which dependency is likely incorrect, what the tasks actually are, or how breaking the cycle would affect scope or timeline.
- **blocker** Twelve work items lack effort estimates with no prioritization guidance — The document lists 12 unestimated items but provides no indication of which are critical path, which block the Sep 25 deadline, or which could be descoped. As EM, I cannot determine if these are 2-hour bugs or 2-week features.
- **blocker** Missing foundational data prevents any capacity or velocity analysis — The tool requests budgets, work items, historical velocity, and cycle times—all baseline inputs for staffing analysis. Without these, there's no basis for determining if 8 weeks is feasible or how many engineers are needed.
- **major** No explanation of what 'policy gate' means or which policies failed — The document states no candidate cleared 'every constraint and policy gate' but never defines what these gates are, which ones failed, or whether they're negotiable. I cannot assess if this is a tooling quirk or a genuine planning constraint.
- **major** Deterministic heuristics disclaimer undermines trust without quantifying impact — The tool warns that task profiles use 'deterministic heuristics' instead of AI analysis, but doesn't explain what this means for accuracy, which tasks are affected, or whether the output would be materially different with AI enabled.
- **major** No assessment of whether Sep 25 deadline is achievable — The stated goal is 'Make the Sep 25 store submission' but the document provides zero analysis of feasibility—no timeline, no critical path, no risk assessment. The only guidance is to 'relax the binding deadline' with no data on by how much.
- **major** No indication of what work is actually in scope — Beyond the goal statement mentioning 'onboarding v9 and the compliance work,' there's no inventory of what's included, what the 12+ unestimated items represent, or what the total scope is. I cannot assess team capacity without knowing the workload.

## Synthesis — highest-confidence actions
- Provide context for dependency cycle: show item titles/descriptions for MOB-311 and MOB-312, suggest which link is likely incorrect based on task semantics
- Implement partial planning: analyze and plan the subset of work with estimates, show what's blocked separately, indicate coverage percentage
- Add critical path analysis: identify which unestimated items block the Sep 25 goal vs. which are deferrable, prioritize estimation work
- Define and explain policy gates: list what gates exist, which failed, why they failed, and whether they're negotiable constraints
- Provide deadline feasibility assessment: even without complete data, indicate if 8 weeks is aggressive/reasonable/conservative based on known scope and typical velocity

## Synthesis — reviewer disagreements
- Reviewer A counts 8 unestimated items, Reviewer B counts 12 (B may be including the 4 items with estimates: MOB-306, 307, 308, 311, 312, 313, 315, 317 based on typical backlog structure, but document only lists 8 explicitly)
- Reviewer A rates 'visually_or_conceptually_noisy: true', Reviewer B rates it 'false' (A focuses on conceptual mixing, B on visual layout)
- Reviewer A calls the clarification questions issue 'minor' severity, while B doesn't separately rate it (implicit in major issues)
