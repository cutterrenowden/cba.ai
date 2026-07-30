# Calibration-readiness baseline (2026-07-30, branch pilot/calibration-readiness)

Snapshot of what exists at `e521e39` before any calibration work. Every
claim below was read from code this session (file:line), not from prior
reports. Full workspace suite green at this commit (`pnpm -r test` exit 0).

## What already works

- **Analyses are immutable in practice.** `PlanningAnalysis` rows are
  never updated after creation; recompute creates a new row with
  `parentId` (`packages/api/src/planning.ts:312-376`), replays stored
  inputs, never calls the LLM, and is byte-deterministic
  (`planning.test.ts:139-177`). The read path returns stored JSON
  verbatim (`planning.ts:919-988`).
- **Forecast inputs are substantially preserved.**
  `normalizedInputsJson` (`planning.ts:70-88`) carries packets (effort
  triplets + `effortProvenance` + `profileProvenance`), profiles,
  policy, goal/constraints, calibration labels, and — since `6dcf298` —
  pinned `aiPricing` + `pricingFetchedAt`. `contextSnapshotJson`,
  `scenarioSetJson` (per-candidate cost buckets + `deferredPacketIds`),
  `sensitivityJson`, `assumptionsJson`, `warningsJson` are all stored.
- **Actuals exist minimally.** `OutcomeRecord`
  (`schema.prisma:345-360`): actualCost, actualTimeHours,
  actualQualityScore, actualReworkHours?, actualSupervisionHours?,
  actualReviewHours?, deadlineMet, notes; written by
  `logAnalysisOutcome` (`packages/api/src/calibration.ts:97-132`),
  tenant-checked, RBAC `logOutcomes`, audited. NULL rework/review hours
  are distinguished from zero.
- **Calibration machinery is statistically careful where it exists:**
  median ratios, min 3 samples, clamp [0.5, 2], scope-aware predicted
  effort (`predictedEffortForSample` excludes deferred packets), cost
  bias reported-not-applied, holdout-guarded
  (`packages/evals/src/calibration-holdout.test.ts`).
- **Review and export**: append-only `ReviewDecision` with reviewer +
  timestamp; export gated on review; markdown brief carries buckets,
  sensitivity, assumptions, provenance.

## Objective gaps blocking valid calibration

1. **Cost constants are only conditionally pinned.** `costConfig` is
   persisted only when `history.reworkRate` exists
   (`planning.ts:220-223`); otherwise recompute falls through to the
   *live* `DEFAULT_PLAN_COST_CONFIG` (`cost.ts:82`), so changing a core
   constant (e.g. orchestration 0.15) silently changes recomputed
   results of old analyses. No formula-version field exists on
   `PlanningAnalysis`; `"plan-engine-v1"` (`planning.ts:758-761`) is a
   never-bumped literal.
2. **The applied effort-correction factor is not stored numerically.**
   Packets are stored post-correction; the factor and sample count
   live only in prose assumption strings (scraped back by regex,
   `evidence.ts:120-129`). Raw pre-correction estimates are not
   reconstructable, and corrections compound invisibly across
   generations.
3. **Outcome attachment is incomplete.** No `executedPlanId` (assumes
   the recommended plan was executed; review `override` can even rewrite
   `recommendedOption` afterwards); no delivered-scope record (scope
   changes are indistinguishable from forecast error); `deadlineMet` is
   a checkbox with no unknown state; `actualQualityScore` silently
   defaults to 1 (UI never sends it); `actualSupervisionHours` column
   exists but is never written (`LogOutcomeInput` lacks the field) — so
   the orchestration assumption is uncalibratable; no AI-spend actual;
   no Zod contract; rework/review inputs accept NaN
   (`actions.ts:224-225`).
4. **Sample eligibility is loose.** `loadCalibration` takes the last 20
   `OutcomeRecord` rows company-wide; multiple outcomes for one
   analysis all enter the window (the e2e test logs 3 against one
   analysis), so one repeatedly-logged project can dominate. `samples`
   reports raw row count, not valid-ratio count. No
   abandoned/partial-delivery representation.
5. **No forecast-vs-actual surface exists at all.** `outcomeRecord` is
   never read outside `loadCalibration`; no list/detail UI, no accuracy
   report, no public API, no export. A pilot cannot see what it logged
   or how the forecast compared.
6. **No versioned parameter management.** The effort correction
   auto-applies from the rolling window — it changes implicitly as
   outcomes arrive, with no version, approval, effective date, or
   rollback. (`CostAssumption`, the one model with versioning fields,
   is dead code — never read.)
7. **Jira source drift is undetectable.** `ExternalWorkItem` is
   overwritten in place on sync (`jira-sync.ts:116`); analyses do not
   record the `contentHash`/`syncedAt` of the items they consumed, so
   nothing can prove what an issue said at planning time, or even that
   it changed since.
8. **Tenant-isolation tests don't cover outcomes/calibration.** Code
   scopes correctly (transitive via `analysisRun.companyId`), but no
   test asserts cross-tenant outcome logging is refused or that tenant
   B's outcomes cannot enter tenant A's window.
9. Smaller: JSON export omits bucket costs/deferred scope/pricing date;
   the brief omits `pricingFetchedAt`; audit UI has no label for
   `outcome.logged`; `Recommendation.recommendedOption` drops the
   `@scope` qualifier (the stored scenario set retains it).

## What is explicitly NOT broken (verified claims from prior reports)

- Pricing pinning + replay under moved snapshots (tests at
  `planning.test.ts:192-234`).
- Deterministic reruns, scope-aware predicted effort, median
  robustness, holdout non-degradation.
- Tenant isolation for analyses/reviews/reports (live-probed overnight;
  tests in `tenant-isolation.test.ts`).

One prior claim disproved this session: overnight VERIFICATION.md #11
("no `.next` path references anywhere") — CI and the Dockerfile both
still verified/copied stale `.next` paths; fixed in `e521e39`.
