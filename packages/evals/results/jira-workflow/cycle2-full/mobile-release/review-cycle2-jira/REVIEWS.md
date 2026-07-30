# Simulated reviews — mobile-release (cycle2, jira packet)

Model: claude-sonnet-4-5 · tokens 11581 · simulated reviewers, not customers

## VP of Engineering — would_not_use
This document reports a complete planning failure with no scenarios, no recommendations, and a laundry list of missing input data—it cannot be used for any planning decision and suggests the tool was run prematurely without proper setup.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The document is mercifully short, and the failure is immediately obvious. However, the JSON dump is visual noise that obscures the actual actionable message. The 'clarification questions' section reads like a TODO list for the tool's developers, not planning guidance. If I had 3 minutes, I'd see 'Status: failed' and 'no exportable recommendation' immediately, which is good, but I'd have no path forward. Cut the JSON entirely, consolidate the missing data into a single 'Prerequisites needed' section, and provide specific guidance on resolving the dependency cycle (which tickets are involved, what they do, suggested resolution).

- **blocker** Complete analysis failure with no fallback — The tool produced zero planning scenarios because of a dependency cycle. A production planning tool should either auto-detect and suggest cycle breaks, produce partial plans excluding the cycle, or at minimum fail gracefully with actionable guidance. Instead it just says 'failed' and dumps empty JSON.
- **blocker** Dependency cycle should have been prevented or auto-resolved — MOB-311 and MOB-312 form a two-item cycle. This is either a data entry error (should be caught at input) or a legitimate mutual dependency (should be modeled as a single work package). The tool punts this entirely to the user instead of offering to merge them, break the cycle, or plan around them.
- **blocker** Missing fundamental input data that should be prerequisites — The tool is asking for org budgets, work items, velocity, and cycle time data as 'clarification questions' during planning. These are foundational inputs that should be required before the tool runs. Running planning analysis without knowing your team's velocity is nonsensical.
- **blocker** Effort estimates missing for 8 backlog items — The tool is asking me to estimate effort for 8 specific tickets during the planning meeting. This is backwards—effort estimation should happen before planning analysis, not be surfaced as a 'clarification question' in the output. I cannot answer these questions in a 3-minute executive review.
- **blocker** No recommendation or decision guidance — The document header says 'Raw analysis (no exportable recommendation)' and the JSON confirms recommendedPlanId is null. There is literally nothing to present. The tool should either produce a recommendation or clearly explain why it cannot (beyond just 'dependency cycle').
- **major** No feasibility assessment of the stated goal — The goal is 'Make the Sep 25 store submission with onboarding v9 and the compliance work in' with an 8-week deadline. Even in failure mode, the tool should tell me whether this goal is remotely achievable, what the gap is, or what tradeoffs exist. Complete silence on feasibility is a planning failure.
- **minor** Unclear what 'SYNTHETIC' means in the title — The document title includes 'SYNTHETIC' which could mean test data, simulated analysis, or something else. If this is synthetic/demo data, it should be clearly labeled as such with a warning. If it's a real analysis, the term is confusing and should be removed.
- **major** Raw JSON dump is not executive-appropriate — The document includes a verbatim JSON blob with empty arrays. This is debugging output, not planning communication. If the tool failed, show me what to fix in plain language, not data structures.

## Engineering Manager — would_not_use
This planning analysis completely failed due to a dependency cycle and missing foundational data, producing zero scenarios, no staffing plan, and no actionable information for the Sep 25 deadline.

Reading experience: verbose=false noisy=true scannable=true decision-clear=true — The failure state is immediately clear, which is good. However, the JSON dump adds no value for a human reader—it just repeats what's already stated in prose. The 12-item bulleted list of missing estimates is noisy; a summary like '12 items lack estimates (MOB-303, 304, 305...)' would suffice. The document correctly surfaces that it cannot help, but doesn't guide me on what to do next beyond 'break the cycle.'

- **blocker** Complete planning failure with no output — The analysis explicitly failed and generated zero planning scenarios. The document states 'Status: failed' and shows empty candidate/rejected arrays with null recommendation.
- **blocker** Dependency cycle blocks all planning — MOB-311 and MOB-312 have circular dependencies that prevent any scenario generation. This is a data quality issue that must be fixed before planning can proceed.
- **blocker** Missing all foundational planning inputs — The system lacks org budgets, work items, velocity data, and cycle time data. Without these, no staffing or timeline analysis is possible.
- **blocker** 12 items lack effort estimates — A third to half of the backlog has no effort estimates. Cannot assess feasibility, staffing needs, or timeline without knowing the size of major work items.
- **blocker** No staffing analysis present — The document title promises 'quarterly staffing analysis' but contains zero information about team size, allocation, hiring needs, or capacity planning.
- **blocker** No timeline or milestone information — Despite an 8-week deadline to Sep 25, there's no breakdown of when work happens, what ships when, or whether the deadline is achievable.
- **major** No risk assessment despite medium risk tolerance — The goal specifies medium risk tolerance but the document provides no risk analysis, contingency plans, or identification of high-risk items.

## Synthesis — highest-confidence actions
- Remove raw JSON dump from user-facing output, replace with plain-language summary
- Move foundational inputs (org.budgets, work.items, velocity, cycle time) from clarification questions to required prerequisites with validation
- Implement dependency cycle detection at input validation stage before planning runs
- Provide specific guidance on resolving detected dependency cycles (show ticket details, suggest merge or break options)
- Generate partial plans or feasibility assessment even when some data is missing, rather than complete failure

## Synthesis — reviewer disagreements
- Reviewer A counts 8 missing estimates explicitly, Reviewer B states 12 total (document shows 8 in clarification questions, source of '12' unclear)
- Reviewer A sees document as 'mercifully short', Reviewer B doesn't comment on length
- Reviewer A trusts dependency cycle detection works correctly, Reviewer B lists nothing in 'what_i_trust'
