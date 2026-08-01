# Planning-experience rescue — evaluation panels and final outcome (2026-07-31)

Companion to 01 (baseline/root causes) and 02 (fixes/verification). All
evaluation was performed by independent agents driving the RENDERED app in
a real browser (Playwright), never from source code. Fresh evaluators were
used after every fix round.

## Iterations

**Iteration 1** (8 roles: VP Eng, EM, first-time customer, senior product
designer, frontend+a11y, performance engineer, planning-engine reviewer,
adversarial skeptic; 45 scenario-evaluations incl. 12 self-invented):
0 P0 · 22 P1 reports (5 distinct clusters) · 34 P2 · 32 P3; 30/45 below
rubric; all 8 said "usable without a developer". The skeptic reproduced
every confirmed issue and REFUTED three latency claims (dev-server compile
noise) and one delete-flow claim. One "confirmed x5" P1 (manager can
delete) traced to an error in the evaluator briefing — RBAC grants
deleteAnalyses to managers by design; the panel's real point (asymmetric
disclosure) was fixed with an honest role note instead.

**Fixes after iter 1**: truthful answer-driven lineage (describeOverrides),
superseded-version pointers, item-id→title mapping everywhere + work-items
reference list, badges computed across all visible candidates (engine +
evals invariant + goldens), implementation-split copy, huge overages as
multiples, badge legend, optimistic save feedback + aria-live + headings,
progress announcements, export pre-disclosure, delete honesty + list
confirmation, back-to-backlog restores negotiated constraints, login tab
order, theme-toggle semantics, blocked-card dedupe, review-load clarifier,
structured composer Depends-on column, NUL/zero-width paste sanitization.

**Iteration 2** (4 fresh roles + fresh skeptic; 27 evaluations): every
previously-failing area passed with fresh eyes (truthful lineage, stale
pointers, negotiation round-trip, title naming, badges, save feedback,
delete/export honesty; grand avg 4.35, 0 P0, 6 P1 reports = 2 distinct).
New findings: (a) editing a saved answer then recomputing produced a
version displaying the new answer while computing from the old one; (b)
real-model ingestion dropped stated prose dependencies (jargon
clarifications, false deferral justification, degenerate 9.56w–9.56w
ranges); (c) update-while-saving race; (d) cycle-page lost input; (e)
assorted wiring P3s.

**Fixes after iter 2**: every recompute re-applies saved answers
(verified: cost scales exactly with the edited hours); normalizer prompt
v6 encodes stated dependencies and widens single-number estimates +
deterministic zero-spread guard + goal-echo and encoded-edge hint filters
+ self-dependency warnings; race guard disables Update during saves;
cycle/no-packet pages restore full input and drop irrelevant panels;
newest-descendant pointers; overage referent naming; per-item schedule
table with critical path; assumptions title mapping; restore-source
naming.

**Iteration 3** (2 fresh roles + fresh skeptic): the edited-answer chain
verified coherent TO THE DOLLAR ($6,021 × 188/164 = $6,902); real-model
run: prose dependencies encoded and honored in rendered schedules
(starts = prerequisite finishes, correct critical path), external
deliverable became a plain-English timing question, no degenerate ranges,
every hand-summed cost column exact, deadline overage volunteered
(16.61 − 12 = 4.61w); race guard held under forced clicks; cycle page
restores everything; all earlier fixes held including an adversarial
delete-the-newest-version probe (pointers re-target correctly). Remaining
P1: a free-text answer was stamped "1 saved answer applied" (and cautions
dropped) though text answers never feed the schedule.

**Fixes after iter 3 (iteration 4)**: honest answer accounting — only
computational answers (estimates, review capacity, confirmed
dependencies) count as "applied"; free-text answers are labeled "recorded
for reviewers (does not change the numbers)" in lineage AND at answer
time in the questions panel; recomputes carry forward the parent's
input-provenance warnings (external-dependency, sensitivity, conversion
notes no longer vanish from later versions); dependency-hint dedupe uses
word-stem overlap ("enriched events" vs "Event enrichment pipeline").

## Final state

- Suites: core 111 · api 216 · ai 24 · contracts 23 · pricing 17 ·
  client unit 327 · evals 205 (invariants transposed, goldens reviewed) ·
  Playwright E2E 13 — all green.
- Scenario matrix covered across baseline + panels: small/large/detailed/
  vague/incomplete/malformed/empty backlogs; paste, structured, Jira-path
  contract; hours, story points, missing estimates; budgets and deadlines
  from generous to $1/0.5w; missing rates/labor-rate what-ifs; review
  capacity declared/undeclared/edited; human-only, AI-heavy, hybrid;
  dependency chains, external references, cycles, self-references,
  case-insensitive titles; viable, near-feasible (slight + extreme),
  provisional, hard-blocked, nothing-plannable; question answer/edit/
  default/unknown flows; regeneration; scope deferral; refresh spam,
  concurrent tabs, browser back, direct URLs, duplicate submission,
  interrupted runs + retry; provider failure paths (invalid output,
  unavailability) via keyless servers; deletion incl. deleting the
  newest version of a chain.

## Known remaining issues (documented, not silently dropped)

1. Sensitivity classifier raises many ordinary items to medium security
   sensitivity, hard-blocking AI plans for common backlogs (clearly
   disclosed + remediable via company AI-usage policy; classification
   tuning is model-behavior work out of rescue scope).
2. Free-text answers are recorded, never computed: a "schema arrives
   week 6" answer now says so honestly, but turning such answers into
   schedule gates (typed start-constraints) is future work.
3. Lineage banners are parent-relative for input overrides but cumulative
   for answers; the hero always shows the in-force constraints.
4. Non-monotonic coordination cost by ±$1–2 between range columns
   (rounding-scale artifact in a formula unchanged by the rescue); totals
   always reconcile exactly.
5. Dev-server cold compiles make first hits of a route slow (10–30 s);
   warm interactions are seconds. Production-build timing not measured
   here.
6. Analyses list: no search/filter/pagination at 50+ rows; superseded
   rows are marked only via chips.
7. Answer saves are 2–7 s round-trips on the dev server; batching
   multi-question saves would reduce cumulative wait.
8. The evaluator fixture server cannot test paste-content fidelity (canned
   normalization); real-model fidelity was verified on the live-key server
   in iterations 2–3.
