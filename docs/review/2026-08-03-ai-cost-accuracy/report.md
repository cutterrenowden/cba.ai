# Verification round — AI-toggle blocker, edit-input truth, review lever, and AI-cost validation

Branch `rescue/planning-experience`. Local work only: nothing pushed,
merged, or deployed; no production secrets touched; `apps/marketing`
frozen at six minimal contradiction fixes made in an earlier round.

## 1. Agent integration summary

Six agents ran across this round, scoped so their file ownership could
not overlap:

| Agent | Scope | Outcome |
|---|---|---|
| AI-toggle + labels | engine, api, contracts, edit panel, e2e | P0 + P1 fixed |
| Review lever + AI price | levers, hero, AI panel, core tests | P1 fixed; price reconciled |
| Minimum capacity + board | timeline, contracts, board, levers | minimum measured, both surfaces aligned |
| Forecast validation | ai-usage, validators, adversarial tests | scale gap proven and reported |
| Accuracy framework | evals, fixtures, report script | built, honestly gated |
| Evidence wiring + ledger | scenario, contracts, AI panel | (see §9) |

Integration checks I ran across the combined tree, beyond each agent's
own: public schema version drift, stale generated artifacts, fixture
stamps, engine-version consistency, and cross-agent spec breakage.

Two integration defects found and fixed centrally:

- **`SCHEMA_VERSION` had drifted.** It sat at 1.9.0 while this round
  added four additive public fields (`reviewCapacityToMeetDeadline`,
  `deliveredEffortShare`, `humanOwnershipReasons`, `inputsUsed`) on top
  of the earlier actuals schemas. Its own semver rule requires a minor
  bump for additive change, and 49 fixtures embed the stamp under a test
  that asserts they match. Bumped to **1.10.0**, regenerated the three
  derived fixtures through the project's own generator, and updated the
  48 hand-authored stamps.
- **A stray generated build directory**, `apps/client/.next-build-check/`,
  was left untracked with its own manifests. Removed and gitignored.

One judgment call I overrode: the capacity agent shipped
`reviewCapacityToMeetDeadline` without bumping the engine version,
reasoning that no number moved. The rule in `version.ts` is that output
changing for identical inputs bumps, and v6 and v7 both bumped for
exactly this kind of additive `capacityWait` field. Bumped to
**plan-engine-v10** for consistency; goldens do not embed the string, so
no regeneration followed.

## 2. Defects reproduced

All four were reproduced in the rendered application before any code
changed.

**P0 — enabling AI tooling reported success and did nothing.** A version
banner reading `changed in this version: AI tooling available` sat above
`RECOMMENDED PLAN — ENGINEER-LED`, `AI's role: none — implementation in
this plan is all-human`, `Total cost: $14,212 expected`, with the
compare list byte-identical to the previous version.

**P1 — Edit inputs labelled the wrong value current.** A page headed
`RECOMMENDED PLAN — REDUCED SCOPE — ENGINEER-LED — 70% SCOPE`, whose
banner said `changed in this version: Scope 70%`, showed `SCOPE TO
DELIVER / Full scope (current)`. Selecting "Full scope" produced
`Change at least one input before recomputing.`

**P1 — the review-capacity lever's residual contradicted the product.**
The hero offered `add review capacity beyond the 3.2 h/week declared`.
Recomputing at 3.3 h/week — literally "beyond the 3.2 declared" — moved
20.5 weeks to 20.0, still about 10 weeks past a 10-week deadline.

**Displayed AI cost** was reconciled rather than reproduced as a defect;
see §8 and §9.

## 3. Root causes

**AI toggle.** `applyOverrides` expressed "AI unavailable" by *deleting*
every `ai_agent` profile from the persisted inputs and nulling
`aiPricing`. Setting it back to available had **no branch at all** — a
silent no-op against data that no longer existed. Recompute seeds from
the parent row, so `poolFrom().ai` came back undefined and both
`ai_heavy` and `balanced_hybrid` returned null before ranking. The banner
printed the *requested* override, so it was true about the request and
false about the run.

**Edit-input labels.** Budget, deadline, risk and review capacity read
the value the analysis used but were *labelled* as something else; scope
and AI tooling read nothing at all, because no such field existed on the
response — so the panel labelled its own first option "(current)". The
mislabelled option being pre-selected is why choosing the correct value
registered as no change.

**Review lever.** Sufficiency and the residual were scored against the
engine's fixed 4× counterfactual while the sentence described *any*
increase. The arithmetic was right; the sentence described a different
scenario.

## 4. AI-toggle data-path fix

Availability is now a reversible `PolicyContext.aiToolingAvailable`
flag. `poolFrom(profiles, aiAvailable)` withholds the AI resource
without deleting it; the policy gate gains `AI_TOOLING_UNAVAILABLE` as a
safety net; `buildScenarioInputs` records the flag at creation; a repair
path restores AI profiles for rows written under the old destructive
override (with a warning), and throws a clear validation error when
there is genuinely nothing to restore. `pruneNoOpOverrides` drops
overrides equal to the value already in force, so a banner can no longer
claim a change the engine did not make.

Engine-produced before/after on one backlog with a $10,000 budget:
`CLOSEST PLAN — EXCEEDS A TARGET — ENGINEER-LED — 70% SCOPE, $10,617 —
$617 over budget, 2 of 7 items not delivered` becomes `RECOMMENDED PLAN
— AI-HEAVY, $5,737 expected — within the $10,000 budget ($4,263 under)`,
full scope. Not targeted — it emerged from the restored candidate pool.
Round trips verified: 6 plans → 2 → 6 with identical ids.

## 5. Edit-input source-of-truth fix

New `AnalysisResponse.inputsUsed` carries what the version actually ran
on (budget, deadline, risk, scope, AI availability, review capacity).
Every control preselects it; `"(current)"` is replaced by sourced labels
("Used by this analysis", "Workspace default", "Entered by customer");
and the banner's `What moved` diff is computed from what the two
versions ran on rather than from the stored override record.

## 6. Minimum review-capacity calculation

The engine now measures the smallest capacity that meets the deadline
rather than naming an arbitrary multiplier.
`capacityWait.reviewCapacityToMeetDeadline` bisects the scheduler on the
0.1 h/week grid the edit form accepts, using the policy gate's own
deadline test so "the engine says this meets it" and "no deadline
overage" are one fact. The floor is the declared capacity (lowering it
is not a lever this product offers); the ceiling is the contract's 1000
h/week, and beyond it the field is `null` — never extrapolated. Bounded
at 16 scheduler re-runs per plan, 7–8 typical.

On the reference plan the answer is **9.4 h/week, not the 12.8 the 4×
probe named** — the old lever asked for 3.4 review hours a week the
deadline never required. Verified in the browser: 9.4 gives `Completion:
about 10 weeks — within the 10-week deadline`; 9.3 does not.

## 7. Lever and capacity-board changes

A shared resolver drives both surfaces, so they cannot name different
capacities for the same plan. Every lever now carries six fields:
current value, proposed value, expected completion, remaining deadline
delta, cost effect, and whether every target is met — all scored against
the one named scenario. `reliefBasis()` labels which kind of figure it
is ("the least that meets the deadline" versus "four times what this
plan is scheduled at"), so a measurement cannot read as a requirement.

Two rounding defects were fixed on the way: the deadline lever named the
requirement rounded to the *nearest* working day, which can land below
it (a 6.87-week requirement printed as 6.8 weeks, so following the
instruction left the plan over and re-issued itself); and the same
hazard existed on the budget figure. Both now round away from the
requirement, into the unit the customer types.

## 8. AI-price arithmetic reconciliation (question A)

Confirmed exactly, all three bands, from the benchmarks:

```
520 eff-h x 2.0 h/eff-h = 1,040 agent-h x 8 loops/h = 8,320 loops
cachedRead  50,000 x 8,320                     = 416,000,000
cacheWrite  0.12 x cachedRead                  =  49,920,000
fresh        6,000 x 8,320 x (1.30x1.12=1.456) =  72,683,520
tool        10,000 x 8,320 x 1.456             = 121,139,200
output       2,500 x 8,320 x 1.456             =  30,284,800
                                         total = 690,027,520 -> $898.49
```

**Tool tokens are a separate, disjoint category billed at the input
rate** — they partition the provider's single `input_tokens` line rather
than stacking on it. Proven by perturbation (one benchmark knob moves
exactly one category), stated in the module header, pinned by a test
that fails on either a fold or a double-count, and surfaced in a
reconciliation ledger. Double-counting would have inflated the bill by
$242 of $898; silent folding would have erased the second-largest line.

One convention is named and deliberately **not** applied: retries scale
fresh, tool and output tokens but not cache reads. If every retry turn
is a separate request, the reference case becomes 879.7M / $936.44
(+27.5% tokens, +4.2% cost). Both readings sit inside the validated burn
band, so no available check settles it; the asymmetry is pinned by a
test rather than resolved by assertion.

## 9. AI-token forecast validation (question B)

**Verdict: the token model is internally defensible; the scale is not
validated. Reported, not corrected.**

The forecast is proportional to `agentHoursPerEffortHour = 2.0` — a
benchmark constant with no citation and no telemetry — with a gain of
exactly 1.0. A 10× error in AI effort-hours moves burn per agent-hour,
cost per agent-hour, bottom-up-versus-top-down, operating-hour
proportionality, per-request context and cache mix by **exactly zero**:
they are ratios that divide the error out.

Two independent routes are unavailable, not merely weak:

- **Repository scale cannot be checked at all.** No VCS, LOC, file-count
  or codebase-size signal exists anywhere in the system, yet
  `cachedRead` — documented as "repository context re-read per loop" —
  carries 416M of 690M tokens. A 5,000-line service and a 5-million-line
  monorepo produce identical forecasts.
- **Comparable-project telemetry does not exist.** Every actuals fixture
  is labelled synthetic; no `OutcomeRecord` carries usage.

The number was **not** changed. There is no supported basis for a
different one, and moving it because 138M tokens per item feels large
would be the fabrication the standard forbids.

What was added instead: seven validators using constants independent of
the benchmarks under test; a revision loop that repairs shape before
rescaling burn (previously a rescale could reach a plausible
tokens-per-agent-hour by inflating the prompt past any real context
window); a scale-aware loop floor; and `validation.scaleChecks` — a
13-method ledger where `unavailable` is a first-class outcome and each
method declares whether it is independent of the effort estimate, so
"validation passed" can never be read as "the scale was confirmed".

The accuracy framework makes the gap measurable rather than rhetorical:
across 10 labelled-synthetic completed-project fixtures, **3 passed every
runnable scale check while being materially mis-forecast**, one of them
by 118.6% while passing `company_history_burn` against three
same-company records. Injecting a 10× effort error leaves all four
ratio checks reporting identical pass status with zero Layer 3 failures.
Its headline metrics are gated: no accuracy claim is emitted below the
sample threshold, and none at all while every outcome in the corpus is
authored rather than recorded.

## 10. Fresh evaluator findings

Two fresh evaluators who implemented none of the changes drove the
rendered app with authority to reject. **Both returned `accept` — the
first accept verdicts of this rescue.** Both answered 13 of 13
comprehension questions, both rated the product usable without developer
help, and **both filed zero blocking defects**. All nine verification
points passed for both.

The VP ran 14 real recomputes on a 7-item, 635-hour backlog. Selected
evidence:

- **AI toggle:** 8 plans → 4 → 8, with `AI's role: none —
  implementation in this plan is all-human` and `$48,706` appearing and
  disappearing with the flag, and the reversal reproducing the
  intermediate version exactly.
- **Recalculation, not relabelling:** the re-enabled run is won by a
  newly eligible AI plan ($18,549 / 20 weeks) over the human-only
  winner ($48,706 / 21 weeks 2 days), scored on the same fields.
- **Banner honesty:** a no-op recompute is refused outright, and a
  labor-rate change verified as `(29,749 − 942) × 1.25 + 942 = 36,951`
  — AI compute correctly not inflated by labor rates.
- **Edit inputs:** all six fields preselected the version's own values,
  including a 17.8 h/week override rather than the 3.2 workspace
  default, with provenance shown separately.
- **Review lever:** hit its promised duration exactly at three
  capacities (17.8 → 8 weeks, 6.8 → 12 weeks, 430.4 → 8 weeks).
- **AI cost:** token table multiplies out to the stated compute cost,
  and tokens/cost are invariant to schedule stretch (644M / $840 at both
  a 20-week and an 8-week schedule).

Sixteen non-blocking observations were filed and are recorded in §12
rather than fixed, per the instruction to document lower-severity issues
honestly rather than expand scope. The most substantive:

| Severity | Observation |
|---|---|
| P2 | The token-type dollar column is rounded to two significant figures, so it visibly sums slightly off the total the sentence beneath says it re-adds to. |
| P2 | One lever residual was $448 conservative against its "no increase" claim. |
| P2 | Changing risk tolerance restates the basis on which security work stays human, without changing the outcome. |
| P2 | Two surfaces state review-capacity absorption differently. |
| P2 | The default result page runs 2,392–3,005 visible words against the ~2,000 target. |
| P3 | A multi-field "What moved" line under-reports one of the fields. |
| P3 | The pricing-source paragraph names the snapshot but not its date, which exists elsewhere on the page. |
| P3 | The rework bucket is the one figure an evaluator could not rebuild from the page. |

## 11. Complete test results

All green on the quiet tree:

| Suite | Result |
|---|---|
| core | 324 |
| contracts | 23 |
| api | 242 |
| evals | 239 |
| ai · db · pricing | 24 · 14 · 17 |
| client unit | 578 |
| marketing unit | 79 |
| browser (Playwright) | **52** (45 structured + 8 llm projects) |
| TypeScript | clean across all packages and both apps, except marketing's one pre-existing `env.test.ts` error |
| Production builds | client and marketing both exit 0 |

**Two environmental factors corrupted verification for much of this
work and are worth recording.** The host was paging heavily (23.6 GB
committed against 16 GB physical), which stalled dev-server compiles and
produced runs that died reporting "did not run" with no failed
assertion — including a 2.7-hour run I initially mis-diagnosed as
product flakiness. Underneath it sat a genuine harness defect: the
shared `auth.setup.ts` waited on the `load` event, which a Next dev page
never reliably fires because the HMR socket stays open and RSC payloads
stream. Under a cold compile that wait outlived the 90-second test
timeout and took whole runs down with it. Fixed to `domcontentloaded`.
With node processes cleared and routes pre-warmed, the suite ran
45/45 in 9.2 minutes and 8/8 in 3.0 with no product failure at any
point.

## 12. Remaining limitations

Honest ledger, carried forward:

1. **`agentHoursPerEffortHour` is unvalidated** and the forecast is
   directly proportional to it. Closing this needs `agentHours`,
   `aiItems` and `aiEffortHours` recorded against completed analyses —
   no product surface records them today.
2. **Repository scale is unmodelled.** The largest single term is driven
   by a constant that no project attribute varies.
3. **The cache-read-under-retry convention** (~27% of the token total)
   needs per-request usage data to settle; fixtures and the actuals
   surface both hold project totals only.
4. **Agent-hours has no prediction interval** — the estimator emits it
   as a scalar, so the quantity the forecast is proportional to cannot be
   coverage-scored.
5. **Per-model and per-provider error cannot be attributed** at the
   current fixture count; model, provider, type and company are
   confounded.
6. **Layer 1 does not yet emit per-phase driver ranges with provenance.**
   Drivers carry origins at the plan level; the standard's per-phase
   table is not implemented.
7. **The company AI environment and the three-way project AI choice**
   ("use approved company AI tools / restrict further / do not use AI")
   are specified in the standard but not implemented; today the project
   control is a two-state availability toggle.

Items 6 and 7 are scoped work, not defects, and are documented rather
than half-built.

## 13. Files changed and local commits

Seven local commits, grouped by purpose. Nothing pushed, merged, or
deployed.

| Commit | Purpose |
|---|---|
| `bd31960` | AI-cost validation: arithmetic proven, scale proven *not* proven; 7 validators, 13-method ledger, 24 adversarial tests |
| `4f8890d` | P0 — AI tooling was destructive and irreversible; reversible policy flag, repair path, actuals wired on two separate routes |
| `a0e3f5c` | Review capacity — minimum that meets the deadline, bisected; engine v10 → v11 |
| `f4773ca` | Client — `inputsUsed` source of truth, six-field levers, measured-vs-assumed disclosure, `auth.setup` wait fix |
| `cce570d` | Accuracy framework, SCHEMA_VERSION 1.10.0, honesty ledger |
| `f9fa2cf` | Tests — schedule capacity, actuals derivation, calibration loop |
| `93f0837` | Marketing — six minimal contradiction fixes, text only |

Principal files: `packages/core/src/plan/` (`ai-usage.ts`,
`ai-actuals.ts`, `timeline.ts`, `scenario.ts`, `policy.ts`, `phases.ts`,
`types.ts`, `version.ts`), `packages/api/src/` (`planning.ts`,
`planning-map.ts`, `calibration.ts`), `packages/contracts/src/`
(`plan.ts`, `version.ts`, 49 fixtures), `packages/evals/src/`
(`ai-accuracy/`, `support/checks.ts`), `apps/client/src/app/planning/`
(`analyses/[id]/*`, `capacity/*`), `apps/client/e2e/*`, and
`apps/marketing/src/` (six files, text only).

**Integration hygiene caught during diff inspection, not by a test:**

- 14 historical documentation files and media from earlier review passes
  (2026-07-29, 2026-07-30) had been deleted by an agent's cleanup. All
  restored — nothing in this round had any business touching them.
- `apps/client/tsconfig.json` had acquired a reference to
  `.next-build-check`, the stray dist directory removed earlier;
  reverted. `next-env.d.ts` generated churn reverted likewise.
