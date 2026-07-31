# Cycle 3 — Implementation notes (final cycle)

Single agent, 2026-07-29, working from the cycle-2 verification residuals
(`../verification/cycle-2/*.md`) plus an independent marketing pass and the
planning-system evaluation mandate. No further verification cycle follows;
final verification is consolidated in `../FINAL-REPORT.md`.

## Evidence curation (first act)

`evidence/` reduced from ~850 files / ~150 MB to a 28-file curated set
(22 after-state screenshots, 4 before-state marquee shots, 2 short videos)
plus `FINAL-MEDIA.md`. Everything removed remains in git history; reports
reference originals by filename. Cycle-2 verification reports committed.

## Client punch list (commit `2d7f492`, engine copy in `2acf8c7`)

All from cycle-2 verification residuals, each verified live after the fix:

- **qa-c2-N1 / ux-c2-01** — version ordinals now number within the ROOT
  lineage (recompute-of-a-recompute gets v3, not a second v2); the detail
  page's lineage banner carries its own ordinal ("Recomputed version (v9)
  — derived from …") derived from the same fetched-list labels the list
  and queue use. Unresolvable chains (window truncation) still fall back
  to the unnumbered chip — never a guessed ordinal.
- **ux-c2-03** — dashboard Analysis-history rows show the version chip +
  override summary, so a what-if's "No viable plan" no longer reads as
  the baseline failing.
- **ux-c2-02** — when reviewer capacity is the version's SOLE override,
  the ceiling reconciliation note appends the what-if answer ("…would
  sustain 4.8 review h/wk — clearing the 4.15 h/wk needed"). Display
  arithmetic only, valid because the engine applies this override
  linearly to sustained review hours (verified in `@cba/evals`
  absorption-ceiling linearity test); silent for any override mix that
  could move the demand side.
- **ux-c2-04 / MB-13** — per-term assumptions glossary: only terms the
  visible rows use are defined; no AI-cost definitions on analyses with
  no AI-cost assumption.
- **ux-c2-05** — capacity-wait caveat stated once in the Scenario-routes
  intro; cards carry a compact marker (9 capacity-board links on the page
  → 5; the remaining 4 are contextual guidance on rejected plans).
- **qa-c2-N3** — named-pick badges render human labels (Cheapest /
  Fastest / Lowest risk). Family-echo tags (`engineer_heavy` etc.) and
  `balanced` are deliberately NOT rendered: the card title already names
  the family and Recommended IS the balanced pick.
- **qa-c2-N2 / qa-c2-N4** — engine copy: em dash in the reviewer-bound
  warning; real pluralization for intern counts (stored pre-fix analyses
  keep their historical strings — append-only data).
- **Title=H1** — /planning/context "Company context", /account "Account
  settings".

Deliberately NOT done: MB-14 (token-price table + failed-calls drill-down
on /planning/usage) — an ops diagnostic, not a customer decision input;
belongs in internal tooling if anywhere. Documented as the standing
decision rather than deferred.

## Marketing pass (commit `e4bbb69`)

One strong pass + one focused revision (the reduced-motion honesty line).
Judgment call up front: after two audit cycles the site needed surgical
polish, not a re-skin. Changes: labeled scenario mini-table on home
(replacing "·"-separated data soup), THE ANSWER eyebrow (the section shows
output; /product owns How-it-works), a slim WHO IT'S FOR strip (canonical
persona copy, distinct heading), /methodology linked from the
illustrative-figures note, CTA eyebrow un-boxed (false button affordance),
sample idle state states what the run does, running state gains an
"N of 6 complete" counter + overall progress bar + per-row percent
numerals (aria-hidden — the card is a polite live region) with a
theme-consistent track. Overlapping stagger, timings, Skip, and
reduced-motion bypass unchanged.

## Planning-system evaluation + three improvement cycles

See `packages/evals/README.md` for design and `../FINAL-REPORT.md` for
baseline vs final numbers. Cycles (each: hypothesis → smallest change →
eval + core suites → keep):

1. `contractor_boost` order-dependence → identity-based split (`4706af2`).
2. Zero-review-budget 1e11-week durations → execution-capacity fallback
   (`ef21136`; the correct post-fix no_reviewer_org duration is 10.21
   weeks — the commit message's "154.4" is a typo).
3. Mean→median calibration estimator for outlier robustness (`6d2b794`).

Stopped at three by design; remaining eval-visible behaviors (greedy
scheduling optimality, cost-model constants vs reality) need real outcome
data, not more synthetic cycles.
