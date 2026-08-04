/**
 * Version of the deterministic planning engine's FORMULAS, stamped on every
 * analysis so a later reader can tell which engine semantics produced it.
 *
 * Bump this when any change alters engine output for identical
 * ScenarioInputs (cost formulas, planner templates, risk weights, scope
 * ladder, sensitivity probes, default constants). The golden corpus in
 * @cba/evals pins outputs for the current version: if goldens move while
 * this string does not, the change is either a bug or an unversioned
 * formula change — both must be fixed before merging.
 */
/**
 * plan-engine-v11 — a workspace's RECORDED AI usage finally reaches the
 * estimator, along the two routes the accuracy standard requires to stay
 * separate:
 *
 *  - `ScenarioInputs.aiActuals` (new, optional) carries the AI-usage actuals
 *    logged against completed analyses. `scenario.ts` derives a
 *    plausibility-GATED Layer-1 calibration from them
 *    (`deriveAiCalibrationFromOutcomes(...).companyCalibration`, which
 *    CHANGES the estimate, so a mis-logged rate must never become the
 *    forecast) and an UNGATED Layer-3 measurement
 *    (`deriveAiScaleEvidence`, which only CHECKS it, so an implausible
 *    measurement is still reported rather than suppressed).
 *  - Every AI-staffed `EvaluatedPlan` gains `aiUsageLedger`: the
 *    `reconcileAiUsage` partition of price into billed token categories,
 *    plus whether any measurement stands behind the token VOLUME that price
 *    multiplies. `estimateAiUsage` resolves the cost profile internally and
 *    does not return it, so the reconciliation is built here, from the same
 *    `resolveAiCostProfile` call Layer 2 ran.
 *
 * Until this, `scenario.ts` passed neither `calibration` nor `evidence`:
 * recorded actuals reached the calibration REPORT and stopped there, so
 * `company_history_burn` and `comparable_completed_projects` reported
 * `unavailable` on every workspace and no scale check anywhere in the
 * estimate was backed by measurement. `repository_scale` still reports
 * `unavailable` — no VCS, lines-of-code or codebase-size signal exists
 * anywhere in this system, and that remains the largest unvalidated term.
 *
 * Why this bumps despite moving no golden: for identical ScenarioInputs
 * WITHOUT `aiActuals` the numbers are byte-identical (pinned by
 * scenario.test.ts "the wiring is inert for a workspace with no recorded
 * actuals"), and the golden corpus supplies none — but a workspace that has
 * recorded three qualifying outcomes now gets a forecast scaled to its own
 * measured burn, which a v10 run could never produce, and every AI-staffed
 * plan carries an output field it did not before. Same reason v6, v7 and v10
 * bumped for additive facts: a reader must be able to tell which semantics
 * produced an analysis. No pinned NUMBER moved.
 *
 * plan-engine-v9 — the SCHEDULE stops promising dates the AI staffing cannot
 * deliver, and every surface gets one canonical reason per human-owned item:
 *
 *  - AI resources are scheduled at the capacity the AI operating model
 *    already declares: an agent-week delivers
 *    `activeHoursPerDay × 5 ÷ agentHoursPerEffortHour` human-equivalent
 *    effort-hours (20 at the default benchmarks), under the same
 *    `maxConcurrentAgents` ceiling the usage estimate meters with, with a
 *    per-item floor mirroring `MIN_AGENT_HOURS_PER_AI_ITEM`. The scheduler
 *    previously ran an agent at `baseWeekHours` (40 effort-hours/week), as
 *    though it were a full-time engineer, so whenever declared review
 *    capacity stopped binding the plan compressed onto that fiction: on a
 *    335-hour backlog at >=10 declared review h/week the page reported
 *    "Completion: about 2 weeks and 1 working day" beside its own
 *    "Schedule check: the plan's 11 elapsed working days hold 352 agent
 *    operating hours ... fewer than the 670 the AI work needs" (evaluator
 *    reproduction on the rendered app). The schedule now lengthens to the
 *    date the agents can hit, and `exceedsCalendarCapacity` cannot be true
 *    for a scheduled plan.
 *
 *    Agent-hours remain WORK-bound (v8): the calendar is still not an input
 *    to tokens or AI cost in either direction, so this lengthening costs the
 *    AI estimate nothing. `declared-review-capacity.test.ts` and the S37/S38
 *    matrix rows pin that and pass unchanged.
 *  - Plans gain `humanOwnershipReasons`: the ONE canonical reason each fully
 *    human-owned item is not AI-executed (`policy_restricted` |
 *    `low_ai_suitability`), preferring policy whenever policy would keep a
 *    security-sensitive item human. `policyReroutedPacketIds` answers a
 *    NARROWER question (what AI would otherwise have built) and is unchanged;
 *    surfaces that had been using it as the reason disagreed with each other
 *    on exactly the AI-heavy plans where agents do the most work.
 *
 * What moved in the golden corpus: durations (and therefore
 * coordination-scaled `cost.total`, Pareto membership, named picks, target
 * overages) on plans whose AI lane was the binding constraint —
 * `balanced_hybrid` +68% on the hybrid baseline (9.36 -> 15.76 weeks),
 * `ai_heavy` +1% where review capacity still binds, and 0% on every
 * AI-free plan. `engineer_only` takes "fastest" and the balanced pick on the
 * baseline cases as a result. AI tokens and AI cost moved NOWHERE. Review
 * wait figures fell (work arrives at review more spread out).
 * `humanOwnershipReasons` is newly pinned and additive.
 *
 * plan-engine-v8 — AI consumption stops being a function of elapsed
 * calendar in BOTH directions, and reduced scope selects deliverables
 * wherever it is requested from:
 *
 *  - Layer 1 agent operating hours are the WORK term alone:
 *    `max(aiEffortHours × agentHoursPerEffortHour, aiItems × 1)`. v5 billed
 *    the calendar (`agents × activeHoursPerDay × workingDays`), which
 *    inflated the bill when review waits stretched the schedule; v7's
 *    `min(calendarCapacity, workDrivenNeed)` fixed that direction and broke
 *    the other one — a schedule compressed by ample review capacity pushed
 *    the calendar term below the work requirement, so raising declared
 *    review capacity from 3.2 to 80 h/week cut an unchanged backlog's
 *    forecast from 418M tokens/$540 to 297M/$390 on the rendered app.
 *    `calendarCapacityHours` is still reported, now as information, with a
 *    "Schedule check" assumption in both directions;
 *    `workload.agentHoursBasis` is replaced by
 *    `workload.exceedsCalendarCapacity`.
 *  - `ScenarioInputs.scopeLadder` lets a caller pin the scope rungs, so a
 *    customer-declared scope target runs the engine's own `applyScope`
 *    whole-item deferral instead of the retired effort multiplier (which
 *    produced a "70% scope" plan that delivered every item at 0.7× effort
 *    and deferred nothing). Plans gain `deliveredEffortShare` — what they
 *    actually deliver, as opposed to the target they were generated at.
 *  - The per-phase critical-path badge fires on ANY critical-path item
 *    (`criticalCount > 0`), not on a majority: a mixed phase carrying the
 *    critical path used to render as if it had slack, silencing the badge
 *    on the longest phase of the reported plan.
 *
 * What moved in the golden corpus: AI token totals and AI cost (hence
 * `cost.total`, Pareto membership, and named picks) on the plans whose
 * agents were previously calendar-bound. No phase risk is pinned in the
 * goldens, so the badge change moves no golden; the default scope ladder is
 * unchanged, so the scope change moves no golden either.
 *
 * plan-engine-v7 — the reviewer-bound signal becomes a counterfactual, and
 * wait bookkeeping stops charging idle time to capacity:
 *
 *  - `timeline.capacityWait.reviewerBound` is now decided by re-running the
 *    expected pass at 4x review capacity: true when that takes >=15% AND
 *    >=0.5 weeks off the plan. The previous wait-ratio definition
 *    (`reviewWait >= totalWait / 2`) inverted at BOTH extremes of declared
 *    review capacity — it named a review bottleneck on a plan with 200
 *    declared h/week (4.7% used) and denied one on the same plan stretched
 *    2.5x-22x by review scarcity, because a dependency chain puts review on
 *    the critical path without ever queueing. Two evaluators reproduced both
 *    independently on the rendered app.
 *  - `capacityWait` gains `moreReviewCapacity` (the counterfactual itself)
 *    and `reviewConstrainedPacketIds` (its per-item form, which the phase
 *    badge now reads instead of the execution-contention flag).
 *  - A recorded "wait" is now the overlap with the resource's REAL occupancy
 *    rather than the whole gap to its next-free pointer, and waits under
 *    0.05 weeks are not reported. The pointer moves in topological packet
 *    order, so the raw gap counted hours a reviewer spent idle: the fixture
 *    plan booked 2.97 review-wait weeks inside a 2.6-week schedule.
 *
 * No cost, duration, risk, phase count, phase-parallel flag, recommendation,
 * named pick, or target overage moved anywhere in the golden corpus. What
 * moved: `reviewerBound` false -> true on 23 of the corpus's plans (0 the
 * other way), and 5 review-wait figures.
 *
 * plan-engine-v6 — review capacity becomes a scheduling constraint, and the
 * reviewer-bound / phase-parallel signals become typed facts:
 *
 *  - REVIEWER_CAPACITY_EXCEEDED is hard only at ZERO declared capacity. A
 *    plan whose review demand exceeds capacity stretches to fit it (the
 *    timeline already modelled this) instead of being removed, so candidate
 *    vs rejected membership changes for those inputs.
 *  - `timeline.capacityWait` is a new output: typed wait facts including
 *    `reviewerBound`, replacing prose-matching at the surfaces.
 *  - `phase.parallelWithPrevious` is true only on genuine, non-dependent
 *    overlap (97 of 133 non-first phases in the dev corpus were flagged
 *    parallel before; 26 after, all flips true -> false).
 *
 * No pinned NUMBER moved: the golden diff for this bump is purely additive.
 *
 * plan-engine-v10 — the engine measures the SMALLEST review capacity that
 * meets the deadline, instead of only a fixed 4x counterfactual:
 *
 *  - `capacityWait.reviewCapacityToMeetDeadline` is a new output: the least
 *    declared review capacity (on the 0.1 h/week grid the edit form accepts)
 *    at which the scheduler's own deadline test passes, plus the duration
 *    measured at that capacity — or null when no capacity up to the
 *    contract's 1000 h/week cap reaches it. Never extrapolated; the floor is
 *    the declared figure, since lowering review capacity is not a lever this
 *    product offers.
 *  - Bisected on the same `runPass` the 4x counterfactual already used, so
 *    "the engine says this meets the deadline" and "no deadline overage" are
 *    one fact. Bounded at 16 scheduler re-runs per plan (7-8 typical).
 *
 * Why this bumps despite moving no existing number: the version exists so a
 * reader can tell which semantics produced an analysis, and output for
 * identical ScenarioInputs now carries a measured field it did not before —
 * the same reason v6 and v7 bumped for additive `capacityWait` fields. A v9
 * payload and a v10 payload are distinguishable, and the surfaces treat
 * `undefined` (not measured) and `null` (measured, none exists) differently.
 * No pinned NUMBER moved, so the golden corpus is unchanged.
 *
 * plan-engine-v12 — Layer 1 becomes phase-structured and repository-aware, and
 * Layer 3 gains a route that a mis-scaled effort estimate cannot divide out:
 *
 *  - `workload.phases` is a new output: per-phase AI effort, item count,
 *    concurrency, complexity, operating hours, loops and tokens, over the SAME
 *    bands `derivePlanPhases` draws the customer's timeline from
 *    (`derivePhaseBands`, extracted from phases.ts so the two cannot diverge).
 *    The phase table sums to the plan headline exactly, per category and per
 *    band, with the residue landing on the last phase.
 *  - `workload.driverSet` is a new output: the nineteen workload drivers Layer
 *    1 infers, each with a range, an origin from a closed union, why this
 *    value for this project, whether it is company-specific, and the factor
 *    most likely to move it. `driverProblems` reports structural defects and
 *    is raised by Layer 3 as `DRIVER_INTEGRITY`.
 *  - `workload.repository` is a new output, and `ScenarioInputs.repositorySignals`
 *    a new input. When a repository is known, its size sets the per-loop
 *    codebase context — the largest single term in the forecast, previously a
 *    constant no project attribute varied. The mapping is logarithmic and
 *    bounded, and is a labeled benchmark; the codebase SIZE is a measurement.
 *  - `validation.topDown` is a new output: independent top-down routes and
 *    their consensus band. `backlog_operating_hours` bounds operating hours
 *    per AI-assigned item against a complexity envelope keyed on the backlog,
 *    so a 10x effort error now fails validation instead of passing every
 *    check. New failure codes `INDEPENDENT_SCALE_MISMATCH` and
 *    `DRIVER_INTEGRITY`; new ledger methods `backlog_operating_hours`,
 *    `company_history_per_item`, `schedule_capacity`, and a `repository_scale`
 *    row that can now report something other than `unavailable`.
 *
 * Why this bumps: output for identical ScenarioInputs carries four new fields
 * and can reach `unresolved` where v11 reached `passed`. NO pinned number
 * moved — the plan's operating hours, loops, tokens and cost are computed
 * exactly as in v11 and the phases decompose those totals rather than
 * determining them, deliberately, so that bands derived from the SCHEDULE can
 * never move what agents consume (the v5/v7 defect, in both its directions).
 * The golden corpus is unchanged apart from the additive fields.
 */
export const PLAN_ENGINE_VERSION = "plan-engine-v12";
