# Calibration-readiness design (2026-07-30)

Decisions below follow three independent audits (statistical validity,
historical-replay/data-integrity, design-partner usability) run against
the baseline in `BASELINE.md`. Audit evidence is summarized inline;
where auditors quantified a claim, the numbers are cited. Subagent
conclusions were treated as evidence, not instructions; disagreements
and rejections are recorded.

## Principles

- The `PlanningAnalysis` row is already the immutable forecast snapshot
  (never mutated; recompute is append-only). We extend it; we do not
  introduce a parallel "frozen forecast" object. **Rejected
  alternative:** a separate `ForecastSnapshot` table written at
  approval time — it would duplicate ~all of `PlanningAnalysis`,
  create a second source of truth, and still not cover analyses relied
  upon without formal approval.
- Calibration must be computed against the **raw, pre-correction**
  baseline. The statistical audit demonstrated that ratios computed
  against corrected predictions make the correction un-learn itself
  (period-2 oscillation: a true 1.4× bias corrected in generation k
  yields ratios ≈ 1.0 in generation k+1, so the factor collapses back
  to 1.0 and the bias returns). One stored number — the applied
  factor — fixes this; we store it and divide out.
- Coefficients are **proposed by deterministic calculation and applied
  only after human approval**, versioned with rollback. **Rejected
  alternatives:** (a) current constrained-auto at n=3 — at log-sigma
  0.4 an unbiased org has a ~41% chance of receiving a >25% spurious
  correction from 3 samples; (b) observation-only — under-uses the
  pilot and fails §6's requirement that updates be possible at all;
  (c) auto-apply at higher n (≥8, sign-consistent) — statistically
  defensible but a silent forecast shift mid-pilot is a trust risk the
  approval step removes at the cost of one click.
- No LLM touches coefficient computation or approval (unchanged).
- Missing actuals stay missing. Partial comparisons only over fields
  that exist; counts-first reporting (no percentages below n=20, no
  probability-style confidence numbers).

## W1 — Always-pinned formula inputs + version stamping

- `NormalizedInputs.costConfig` is **always** persisted (spread of
  `DEFAULT_PLAN_COST_CONFIG` + calibrated rework override when
  present). Today it is pinned only when `history.reworkRate` exists,
  so recompute of most analyses reads the *live* defaults — the replay
  audit traced three fall-through sites (scenario.ts:548, :515,
  sensitivity.ts:165) covering 10 numeric assumptions.
- `@cba/core` exports `PLAN_ENGINE_VERSION`; analyses stamp it plus
  `engineConfigHash` (hash of the effective cost config) and
  `outputHash` (hash of scenario+sensitivity JSON) so formula drift on
  old rows is *detectable* in one query.
- Recompute uses `stored.costConfig ?? live` with an explicit
  "predates config pinning" warning — the same pattern as pricing.
- **Boundary (documented tradeoff):** structural constants that live
  in code (risk-score weights, scope ladder, probe multipliers,
  planner logic) are NOT individually pinned — replaying them requires
  the old build, which git provides. The version stamp + output hash
  make the drift detectable and attributable; a golden test fails when
  engine output changes without a version bump. **Rejected
  alternative:** pinning an `engineConfig` blob consumed by the
  engine — it would require threading config through every planner
  function for constants nobody has yet needed to vary per-analysis,
  i.e. architecture ahead of evidence.
- The applied effort correction is stored numerically:
  `NormalizedInputs.calibrationApplied = {effortCorrectionFactor,
  parameterId, parameterVersion, sampleCount} | null`. Evidence
  derivation reads these fields; prose labels stay for humans only
  (today the evidence panel regex-scrapes assumption sentences).
- Jira source fingerprint: `llmMeta.workItemSource.items[]` gains
  `{externalKey, contentHash, syncedAt, remoteUpdatedAt, title}` so
  post-cutoff Jira drift is detectable and items remain humanly
  identifiable months later (titles are currently dropped entirely).

## W2 — Outcome model

Schema (migration, additive + two nullability fixes):

- `companyId` (denormalized, backfilled from `analysisRun` — defense
  in depth; scoping today is transitive-only),
- `executedPlanId String?` — validated against the stored scenario
  set's candidate ids,
- `status String @default("delivered")` — `delivered |
  partially_delivered | abandoned`; abandoned/partial outcomes are
  excluded from ratio metrics but **counted and disclosed**,
- `actualAiSpendUsd Float?`, `unplannedHours Float?`,
  `undeliveredPacketIdsJson Json?` (delivered-scope drift: predicted
  effort is prorated over delivered packets the same way planned
  deferrals already are; unplanned hours are subtracted from actual
  hours for the effort ratio and disclosed),
- `deadlineMet Boolean?` (tri-state; the checkbox lied — unchecked was
  indistinguishable from "missed"),
- `actualQualityScore Float?` (silent default of 1 removed; UI never
  sent it),
- `actualSupervisionHours` finally wired into input + UI (the column
  existed but no write path did) — this is the only route to ever
  calibrating the 0.15 orchestration assumption.

Contracts: `OutcomeInput`/`OutcomeRecord` Zod schemas (contracts
1.7.0); server-side finite/non-negative validation (today NaN
persists). Outcomes remain append-only; **calibration and reporting
collapse to the latest outcome per analysis run** (the statistical
audit showed k≥⌈(n+1)/2⌉ duplicates of one project fully determine the
median at pilot n; the repo's own e2e test crossed the sample minimum
by logging one analysis 3 times).

Adopted plan: `submitReviewDecision` validates `selectedOption` ∈
stored candidate ids (approve may carry it optionally; override
already does). Attachment order for comparisons:
`outcome.executedPlanId` → latest decision's validated
`selectedOption` → `scenarioSetJson.recommendedPlanId`. A post-hoc
override no longer silently redefines what actuals compare against.

## W3 — Accuracy reporting (counts-first)

Pure core function over deduped, eligible samples; API + client
surfaces. Reports: per-analysis forecast-vs-actual rows (predicted
triplet, actual, ratio, within-range flag, eligibility & why-not),
company summary (distinct-analysis n, median + range of ratios,
over/under sign counts, interval-coverage counts "k of n", cost-bias
residual diagnostic, denominator disclosure "N analyses have no logged
outcome"), per-component rows only where actuals exist. Calibration
standing states: `no_evidence (0) / early_evidence (1–2) / observed
(3–4) / provisional (5–9, sign-consistent → proposable) / established
(≥10 applied)` — thresholds justified by the audit's variance math.
Coverage percentages are withheld below n=20 (a 4/6 coverage has a
95% CI of [0.22, 0.96]).

**Metrics rejected:** MAPE at pilot n (outlier-dominated, asymmetric);
coverage percentages below n=20; any probability-style confidence
score; scope-adjusted error without per-packet delivered flags (now
expressible via `undeliveredPacketIds`, so computed only when
provided); pooled per-component ratios across selectively-filled
fields (per-component n reported separately, abstain below 3).

## W4 — Versioned company parameters

New model `CalibrationParameter`: `{id, companyId, key
("effort_correction_factor"; namespace ready for
"ai_orchestration_fraction"), proposedValue, appliedValue,
baselineValue, method ("median_ratio_v1"), sampleCount,
sourceOutcomeIdsJson, evidenceJson, status
(proposed|approved|rejected|superseded|rolled_back), proposedAt,
decidedById, decidedAt, effectiveAt, version, previousId}`.

- Proposals are **computed deterministically** (median of deduped
  raw-baseline ratios) and become proposable only at n≥5 distinct
  analyses with sign-consistency (≥80% same side).
- Approval (admin/manager) applies the value to future analyses via
  `loadCalibration`; each analysis stamps the parameter id+version it
  used. Rejection is recorded. Rollback marks the version
  `rolled_back` and restores the previous approved version (or none).
- **Behavior change (deliberate):** the previous auto-apply at n≥3 is
  removed. Existing analyses are unaffected (their packets embed
  whatever correction was applied at their creation; stored rows never
  change).
- Orchestration (0.15): **observation-only this cycle.** Supervision
  actuals become loggable; the accuracy report compares supervision
  *share* (actualSupervision/actualTime vs predicted
  orchestration/total) which the audit identified as the
  least-confounded observable; no proposal is generated below 5
  supervision-logged distinct analyses. The versioned pathway exists
  when the data does.
- Clamp [0.5, 2] retained; when it binds, the label discloses
  "measured X, capped at Y".

## W5 — Replay proofs and leakage tests

- Fixture-based leakage tests: post-cutoff Jira mutation, pricing
  move, cost-constant change, context update, and outcome existence
  each provably cannot alter a stored forecast or its recompute.
- Real-Jira replay: a changelog-shaped fixture contract plus a pure
  `reconstructIssueAsOf(issue, cutoff)` feeding the existing
  `mapJiraIssue → toWorkPacket` pipeline, with identity and replay
  equivalence tests. **No claim of real historical replay is made** —
  that requires real Atlassian changelog data (deleted issues leave no
  tombstone; changelog retention truncates) and is documented as a
  real-data blocker.
- Seed guard hardened: `db:seed`'s unscoped deleteMany also refuses
  non-local `DATABASE_URL` without an explicit env acknowledgment
  (today only env markers guard it — a dev shell pointed at a pilot DB
  sails through).

## W6 — Copy and marketing (evidence-backed only)

- ActualsPanel: remove the false "calibrates … rework estimates"
  claim; define what "actual cost" includes; say which analysis
  version to log against; show logged outcomes (read-back) and warn on
  duplicates.
- Calibration strings: no raw config paths ("history.reworkRate") in
  customer copy; "log outcomes to calibrate" removed where outcomes do
  not in fact calibrate the value; cost-bias parenthetical humanized;
  rework probability shown as %.
- Marketing (Meridian): fix `$412k` → `$400k` (the visible triplets
  give 4.3M − 3.9M; no unrounded source exists — a checkable
  arithmetic error); explain the $4.3M "realistic" figure as the
  review-capacity correction in the AI-heavy one-liner and landing
  row; surface the absorption-ceiling definition at first use on
  /sample-analysis; add the win criterion + scope caveat to the
  Meridian rationale; add "(±9d)" to the landing "Lands" tile.
  **Not changed** (with recorded reasons): "Lands" wording,
  synthetic/fictional label density, landing row order, highlight
  treatment, all animation/motion code.

## Deferred with rationale (not gaps we failed to see)

- Context onboarding forms (JSON-paste burden): real (the
  design-partner audit ranked it #4) but a screen-building expansion;
  the controlled pilot is operator-assisted onboarding by design.
  Recorded as an open real-customer question.
- `ContextFactLog` stores fact status, not values — analysis-time
  snapshots already preserve what forecasts used.
- Recompute children not inheriting parent warnings; per-process login
  limiter; soft concurrent spending cap; idempotency keys —
  pre-existing accepted risks, unchanged.
- Automatic coefficient updates of any kind.
