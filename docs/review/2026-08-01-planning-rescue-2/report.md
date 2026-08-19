# Planning rescue — pass 2 report (2026-08-01)

Scope: continuation of the 2026-07-31 rescue on branch
`rescue/planning-experience`. Every reported behavior was reproduced in
the RENDERED app before any code change. Local commits only.

## 1. Defects reproduced (page · source · classification)

1. Numeric confidence "0.78 (Moderate)" per row — review queue
   (`review-queue-table.tsx`, from Recommendation.confidence). UX issue
   over an uncalibrated heuristic.
2. "Blocked by company constraints" wall — result page; repeated
   near-identical intern/mentor cards; UX hierarchy issue.
3. Balanced hybrid fully hard-blocked by one AI-ineligible item
   (AI_ON_SECURITY_SENSITIVE per packet) — planning-logic issue in the
   scenario templates (they proposed violating plans; the gate then
   killed them).
4. Capacity contradictions — data-labeling issues, not math bugs:
   "32 h/wk" = profile working hours available for planned work
   (headcount × 40 × availability × (1 − allocation)); "3.2 review h/wk"
   = declared review budget × availability. "At most 1 intern" =
   mentor-bound (6.4 mentor h/wk ÷ 4); "at most 0" = work-volume-bound
   for a small backlog — the rejection message wrongly blamed team
   capacity in both cases.
5. Capacity board: AI 160 h/wk rendered as labor, all rows 0% ("No plan
   committed"), decision buried — UX issue.
6. Edit inputs: blank-means-keep + "Unchanged" placeholders — UX issue.
   Budget/deadline persistence itself was VERIFIED INTACT end-to-end
   (submission → progress → result → refresh → recompute lineage), so
   the "values were lost" hypothesis is REJECTED; "No budget target"
   renders only for analyses genuinely submitted without one.
7. Sensitivity table: snake_case + "No flip within tested range" rows —
   UX issue over real data.
8. "Rework probability 12% taken from company history" — data-provenance
   issue: the value is the workspace-profile field `history.reworkRate`
   (seeded 0.12), not measured history (0 logged outcomes).
9. Outcome form led with expert fields — UX issue.
10. (Added mid-pass) Overage wording "14.34w past the 10-week deadline"
    misread as total-vs-deadline — wording issue; arithmetic itself
    verified correct (overBy = actual − limit, invariant-checked).

## 2–4. Root causes and exact planning-logic changes

- Templates now consult policy during drafting (`scenario.ts`):
  AI-ineligible packets (sensitivity ≥ policy threshold without
  allowAiOnSecuritySensitive) route to the human executor in `ai_heavy`
  and `balanced_hybrid`, recorded as `policyReroutedPacketIds` (public
  schema, goldens, and a new `policy_routing` evals invariant that
  re-derives eligibility independently). The AI_ON_SECURITY_SENSITIVE
  gate remains as a safety net (now silent across the whole eval corpus).
  Engine version → plan-engine-v3; goldens regenerated: only
  security_heavy changed substantively (rejected 4→0; hybrids legal with
  human-priced sensitive work; recommendation moved to balanced_hybrid
  on equal standards).
- `TOO_MANY_INTERNS` names its true binder (mentor capacity vs
  intern-suitable work volume) via `PolicyContext.internLimitReason`.
- Rework label rewritten at the source (`calibration.ts`): names the
  workspace-profile field, states it is unvalidated by outcomes, and
  explains the 30% fix-effort fraction; UI quantifies the effect from
  the recommended plan's rework bucket.
- `capacityContext` (reviewer/mentor/intern facts the engines enforced)
  exposed on every analysis for consistent UI numbers and edit prefill.
- Every recompute still re-applies saved answers; answersApplied counts
  only computational answers, answersRecorded the rest (pass 1 fix,
  retained).

## 5–6. UX changes and hybrid before/after

Before: one sensitive item ⇒ hybrid rejected wholesale with N identical
policy cards. After (live-verified on :3007): RBAC + raised items are
human-owned inside candidate hybrid/AI plans ("Kept human-owned per
company policy: …"), eligible work still AI-assigned, zero rejections;
all-sensitive backlogs simply produce no AI plan (nothing eligible) and
clean restricted backlogs stay human-only without any hard failure.
Result-page hierarchy: hero → What remains uncertain → questions →
What could change this recommendation → Compare plans → collapsed
"Other options considered (N)" (one-line reason + minimum change per
shape, merged scope variants, full detail nested) → Edit inputs →
Details and evidence (incl. sensitivity-classification evidence chain
and the full sensitivity table behind "advanced").

## 7. Capacity reconciliation

Formulas traced (`capacity.ts`); no calculation bug — three distinct
quantities now labeled everywhere: total working capacity for planned
work, declared formal-review budget (× availability), mentor budget with
BOTH intern bounds shown ("mentor supports at most N; this backlog's
intern-suitable work supports at most M; the effective limit is the
smaller"). Capacity board redesigned: `?analysis=<id>` projects the
recommendation (labeled "Projected… not yet adopted"), people sections
separate assigned/available, AI work is its own panel ("Not employee
hours — agents parallelize, but their output creates the review demand
shown next"), and the ceiling is a plain decision statement ("Full AI
execution would need R review h/wk; the team sustains S…").

## 8–9. Confidence score

Implementation: `confidence = 0.4 × contextCompleteness + 0.6 ×
planEstimateTightness`, where tightness = 1 − clamped cost/duration
spreads (0.2–0.95). A heuristic — not calibrated (0 logged outcomes),
not a probability; near-constant per workspace (0.748–0.782 across
unrelated analyses because completeness is workspace-wide and spreads
are similar). Removed from all customer surfaces (review queue was the
last); replaced by Evidence standing ("Grounded inputs"/"Provisional" +
confirm-before-approval actions) and the "What remains uncertain"
section (what is unknown → current assumption → quantified effect → how
to resolve). Raw value remains in stored payloads/exports as provenance.

## 10–11. Input persistence and current-value editing

Persistence verified through all eight steps (values intact; hypothesis
rejected). Edit inputs now prefills actual current values (budget,
deadline, review capacity, risk, scope, rates source, AI availability)
each with a source line; submission diffs against current values so
untouched fields never enter the lineage. "Unchanged" placeholders
survive only inside the collapsed Advanced what-ifs multiplier form.

## 12. Sensitivity redesign

Primary: "What could change this recommendation?" — ≤3 material rows in
plain language with quantified impact; flips lead; honest empty state
("Within everything we tested (half to double …), this recommendation
does not change."); hidden without a recommendation. Raw table with
snake_case + flip definitions lives in "Full sensitivity analysis
(advanced)".

## 13. Rework assumption

12% = `history.reworkRate` workspace-profile setting (seeded); formula:
rework cost = (packet labor + AI share × human fix rate) × probability ×
0.3 fix-fraction, performed by humans on AI work too (symmetric). Label
now: source, unvalidated status, formula factor, and per-plan dollar
effect. No "company history" claim without outcomes.

## 14–15. Outcome redesign and tracking MVP

Form leads with five confirmable facts (scope delivered, plan followed,
total cost, total effort, completion vs deadline); expert fields behind
"Detailed breakdown (optional)" with plain definitions verified against
the calibration engine's actual field usage; Notes → "Scope changes or
exceptional events". Automated-tracking MVP architecture in
`outcome-tracking-mvp.md`: Jira/GitHub/AI-provider sources, role-level
aggregation (no individual salaries or surveillance), recorded/
calculated/inferred/confirmed tiers, confirmation flow, failure cases,
three phases; phase 1 deliberately deferred to the trust workstream
(new Jira scopes).

## Mid-pass verification additions (timing, questions, wording, classifier, answers)

- Timing (rendered, dev servers): 0.19s submit→progress page; first
  useful result = total completion (single terminal render): cold 180.1s
  with normalizer ≈144s (80%) and parallel profiling ≈35s; warm-cache
  identical resubmit 3.4s; deterministic recompute 2.4s. All "takes
  seconds" copy replaced; structuring step labeled "usually the longest
  step". No production claims anywhere. Safe improvement deferred note:
  the normalizer call is the dominant stage; a per-agent model override
  or streaming are candidate optimizations left documented, not gambled.
- Question audit (fresh CAD run): 50 generated (audit trail 87), 5 shown
  initially, kinds 32 gap / 10 dependency / 7 normalizer / 1 estimates.
  Top questions material; defects found and fixed: one hint duplicating
  the external churn-API question (stem-overlap dedupe added), one WCAG
  gap duplicating a normalizer question (cross-source dedupe added), and
  a 29-entry execution-level tail (filters + planning-v7 materiality bar:
  gaps must move the estimate ~20%, the schedule/staffing, or
  feasibility). Materially-plan-changing subset: the estimates question
  + dependency confirmations + review capacity (the answerable "number"
  group, now visually separated from context questions).
- Overage wording: "$X over budget — total $Y vs the $Z target (N%
  beyond)" / "Xw late — total Yw vs the Zw deadline (N% beyond)";
  arithmetic re-verified (invariants + hand checks).
- Classifier symmetry (live, real model): ordinary marketing backlog →
  zero medium raises, AI plans free; restricted PAN/credential/PII →
  all items human-owned, no AI plan proposed, still feasible; mixed →
  reroutes with per-item verbatim evidence + rationale now persisted
  (`sensitivityFindings`) and rendered as an audit chain.
- Answers: per-answer chips (Applied to this analysis / Not yet applied —
  use Update analysis / Recorded for context only / Using the stated
  assumption) + one-time edit-path guidance for free-text answers;
  panel splits number questions from context questions.

## 16–17. Browser scenarios and suites (final)

Playwright 26/26: prior 13 (progress, success, failure, retry, questions,
edits, restore, duplicates) + pass-2 additions — hybrid routing with the
RBAC fixture item, compact Other-options hierarchy with DOM-order check,
overage wording with arithmetic re-derived from rendered strings, edit
prefill + diff-based lineage, answer chips across Update, confidence-free
review queue, uncertainty section, sensitivity replacement, capacity
projection + bare views, outcome hierarchy, structured security-label
routing, delete-cascade disclosure. Unit/eval suites: core 111 · api 216
(21 files) · ai 24 · contracts 23 · pricing 17 · client 43 files ·
evals 205 (policy_routing invariant + regenerated goldens) — all green.

## Evaluation panel (7 fresh roles + adversarial reviewer)

36 scenario-evaluations, grand average 4.04; all 7 evaluators completed
every flow without developer assistance. Verdicts: arithmetic "airtight"
(buckets sum to the dollar, cross-version numbers match exactly),
hierarchy and tradeoff framing decision-ready, edit→recompute→restore
"best flow in the product". Defects they found — all reproduced, root-
caused, fixed, and E2E-covered in the same pass: mid-chain delete
cascade undisclosed (P0 → confirm now names descendant versions),
structured security LABEL not raising sensitivity (P1 → label-derived
sensitivity with evidence; the false "No items required policy
rerouting" is structurally impossible now), capacity board scope mixing
(P1 → every figure marked This plan / Workspace-wide), 57s ready-stall
(P1 → guarded self-heal reload), "lowest-priority" claim without
priorities (P1 → honest basis wording + closest full-scope near-miss
named on reduced-scope recommendations), stale hero question count,
capacity links without context, legacy history label, stranded-refresh
recovery, grammar/pluralization (P2/P3 batch). One panel P1 was refuted
by the adversarial reviewer as an intermittent race (silent Update).

## 18. Remaining limitations

- Normalizer latency (~2.5 min cold on real model) is inherent to the
  single non-streaming extraction call; optimizations documented, not
  applied.
- Free-text answers remain recorded-only (now labeled); typed
  schedule-gating answers are future work.
- Production latency unmeasured; no production claims made.
- low-sensitivity nudges (none→low) carry weak evidence quotes but have
  zero gating effect.
- Outcome tracking phases 1–2 are designs, not implementations.
- Analyses list caps at 50 rows and the review queue at 100, both
  without search/filter/pagination (DB now holds 350+ eval-generated
  analyses); duplicate version rows in the queue invite approving a
  superseded analysis.
- Company-context page lacks visible policy/history sections, so two
  advertised correction paths end at a page without the control.
- Confirmed-dependency answers add DAG edges on recompute but the
  schedule delta is not called out per answer.
- Dev-server cold compiles (10-25s first hits) recorded; warm behavior
  is seconds. No production measurements exist.
