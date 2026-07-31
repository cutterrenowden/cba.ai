# Planning analysis — SYNTHETIC — Lumen Fitness — v9 mobile release

Goal: Make the Sep 25 store submission with onboarding v9 and the compliance work in.
Constraints: budget none, deadline 8 weeks, risk tolerance medium.

## Decision

No plan is recommended: no candidate cleared every constraint and policy gate.

Why:
- Task profiles use deterministic heuristics (no AI model configured): AI suitability and review intensity come from labels and defaults, not per-item analysis.
- Dependency cycle in the backlog: MOB-311 -> MOB-312 -> MOB-311. Break the cycle (edit the dependency links on these items) to plan this backlog.

Next action: resolve the blockers above (or relax the binding deadline, budget, capacity, or policy) and run the analysis again.

## Open clarification questions the product surfaced
- Add budgets to company context (org.budgets).
- Add backlog work items to company context (work.items).
- Add historical velocity to company context (history.velocityPerWeek).
- Add historical cycle times to company context (history.cycleTimeHoursByCategory).
- Estimate effort for "Fix login" (MOB-303).
- Estimate effort for "Polish UI" (MOB-304).
- Estimate effort for "Apple Watch: workout sync drops sets after backgrounding" (MOB-305).
- Estimate effort for "Improve app start time" (MOB-309).
- Estimate effort for "Crash on Android 15 when rotating during rest timer" (MOB-310).
- Estimate effort for "Share workout summary to Instagram" (MOB-314).
- Estimate effort for "Restore purchases flow fails on account switch" (MOB-316).
- Estimate effort for "Rebuild the exercise video pipeline" (MOB-322).
