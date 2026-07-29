# ARCHITECT UX/UI Audit — Business-Logic / Product-Decision Register

Synthesis agent output, 2026-07-29. Companion to `backlog.md` and `rejected-and-disagreements.md`.

Purpose: every audit finding that touches (or appears to touch) the planning engine, the permission matrix, or a product policy is registered here for **product-owner decision**. Per the audit constraints, core product calculations are NOT changed by the implementation backlog; where a presentation-layer remedy exists it is cross-referenced. Each item carries a classification:

- **(a)** display/labeling bug — fixable in the presentation layer without touching calculations;
- **(b)** genuine engine defect — computation is internally inconsistent; requires product-owner sign-off to change;
- **(c)** working as designed but poorly explained — behavior is correct/intentional; the fix (if any) is explanation.

All classifications below were verified against source by the synthesis agent (file:line cited), not taken on reviewer authority alone.

---

## BLR-01 — Reviewer cost does not scale with scope (identical to the cent at 100% and 70% scope)
- **Sources:** 05-cfo-03 (major, high on mechanism).
- **Evidence (verified):** `packages/core/src/plan/cost.ts:94` scales execution hours by `assignment.share * plan.scopePct`; the review chain at `cost.ts:132-151` prices `step.hours` from `plan.reviewChains` with **no scopePct factor** (`const cost = T.mul(step.hours, rate)` at line 144). Observed effect: reviewer bucket $14,380.80 expected in all six demo scenarios including scope-0.7 plans; for ai_heavy@0.7 the unscaled reviewer bucket is ~70% of the plan total, and review cost per delivered unit rises ~43% at 70% scope with no explanation. This reshapes which plan reads "CHEAPEST".
- **Classification:** **(b) or (c) — ambiguous by design intent; product-owner decision required.** If review is meant to be a fixed weekly rotation independent of shipped scope, the model is (c) but the UI must say so; if deferred work's review should defer with it, this is (b) — a genuine modeling inconsistency between the labor and review buckets.
- **Options for the owner:** (1) scale review-chain hours by scopePct (engine change; re-baseline demo figures and tests); (2) keep the fixed-rotation model and add an explicit assumption line + scenario-card note on scope-reduced plans ("review rotation is a fixed weekly allocation independent of scope") — a presentation fix implementable in a later cycle once ruled.
- **Backlog status:** NOT in cycle-1 backlog (core calculation). Interim labeling remedy available on decision.

## BLR-02 — Coordination overhead uses a profile-average rate, not a head-weighted average ("across 4 people at avg $111/h" where the head-weighted average is $96.50)
- **Sources:** 05-cfo-04 (moderate, high).
- **Evidence (verified):** `packages/core/src/plan/cost.ts:202-215` — `humanHeads` sums `r.quantity` (4), but `avgRate` averages `hourlyCostUsd.expected` over rated **profile entries** (2 entries: (82+140)/2 = 111), then `coordination = k × pairs(heads) × avgRate × weeks`. The displayed assumption string faithfully prints the numbers actually used (so it is NOT a display bug); the computation itself mixes a per-head pair count with a per-profile average, overstating coordination ~15% (≈$142 on the demo analysis).
- **Classification:** **(b) genuine engine inconsistency, small magnitude.** The one arithmetic a user can check from the UI fails a 30-second spot check — credibility damage exceeds the dollar impact.
- **Options for the owner:** weight the average by headcount (`sum(rate×qty)/sum(qty)`), or deliberately keep the profile average and print both basis and headcount ("k=0.05 across 4 people (2 rate bands, profile-avg $111/h)"). Either way the assumption string should state its basis.
- **Backlog status:** NOT in cycle-1 backlog (core calculation). Flag for a fast product-owner ruling — the fix is one line either direction.

## BLR-03 — Analysis confidence vs scenario confidence (0.75 "Moderate" list vs 0.58 "Low" cards; 0.727 vs 0.545 in one export)
- **Sources:** 04-cto-skeptic-02 (major), 05-cfo-07, 06-vc-category-05, 09-content-ia-14, 10-adversarial-qa-03, 02-product-ux-15e, 03-vp-eng-buyer-05 (partial) — 7 reviewers.
- **Evidence (verified):** `packages/api/src/planning.ts:584-588` — analysis confidence = `0.4 × context.completenessScore + 0.6 × recommended.confidence`, deterministic; with demo completeness 1.0 and scenario 0.58 → 0.75. Scenario confidence is spread-based (`packages/core/src/plan/scenario.ts` per 04). 10 independently re-derived the observed values from the formula and declared "by design".
- **Classification:** **(c) working as designed, poorly explained.** Not a computational defect; the presentation shows two different measures under one word with the completeness-flattered number at every summary surface.
- **Remedy:** presentation labeling only — **BL-11** (cycle 1). Any change to the blend itself (weights, or replacing with categorical bands per PAIR research) is a product decision (see DEF-12).

## BLR-04 — "Required 0.0 h/wk" beside "demanded 4.2 h/wk" on the capacity board
- **Sources:** 02-product-ux-07, 03-vp-eng-buyer-07, 05-cfo-09, 10-adversarial-qa-01.
- **Evidence (verified):** two different, individually correct metrics: `reviewer.requiredHoursPerWeek` = review hours demanded by AI packets **in committed plans** (`packages/core/src/plan/capacity.ts:269-274` — 0 when no plan committed), vs `absorptionCeiling.reviewHoursPerWeekRequiredAtFullAi` = hypothetical full-AI execution of the backlog (`capacity.ts:75-92`). The all-0% utilization table is the same story (`capacity.ts:169-197`: assignment-based).
- **Classification:** **(a)/(c) — correct values, unlabeled scopes.** Display fix.
- **Remedy:** **BL-17** (cycle 1): label the reviewer-capacity card's basis and add the utilization empty-state note. No engine change.

## BLR-05 — "3.2 review h/wk" vs "32.0 available hrs/wk" for the same reviewer; no visible derivation
- **Sources:** 04-cto-skeptic-03 (moderate, high).
- **Evidence (verified):** both correct: review hours = `reviewHoursPerWeek (4) × headcount (1) × availabilityPct (0.8) = 3.2` (`capacity.ts:244-247`; fixture `packages/contracts/fixtures/context-complete.json`), vs total available hours = `headcount × baseWeekHours × availability × (1−allocation)` (`capacity.ts:109-114`). The inputs are visible only in source.
- **Classification:** **(c) working as designed, underdocumented in the UI.**
- **Remedy:** **BL-17** (cycle 1): inline derivation + column labels ("Total available hrs/wk" vs review hours). The *seed value itself* (3.2 h/wk org-wide review capacity — implausibly small per 03) is a demo-content question folded into BLR-12.

## BLR-06 — "Intern-suitable work available: 704.0 hrs/wk" — unit label is wrong
- **Sources:** 05-cfo-09d (unit suspicion), 03-vp-eng-buyer-07 (partial).
- **Evidence (verified):** the engine value is **total** effort hours across the backlog — `internSuitableHours` sums `packet.effortHours.expected` with no per-week division (`capacity.ts:211-213`); the UI appends "hrs/wk" (`apps/client/src/app/planning/capacity/capacity-sections.tsx:135`).
- **Classification:** **(a) display/labeling bug — confirmed.** The computation is fine; the unit label is false.
- **Remedy:** **BL-17** (cycle 1): label as total hours.

## BLR-07 — Tile rounding vs prose precision (4.2/+1.0 vs 4.15/0.95) on one card
- **Sources:** 10-adversarial-qa-01 (moderate), 05-cfo-09a, 06-vc-category-05 (partial).
- **Evidence (verified):** `capacity-sections.tsx` stat tiles use `.toFixed(1)` (lines ~209-218) while the note prints raw values; 0.95 → "+1.0" visually inflates the gap.
- **Classification:** **(a) display precision inconsistency.**
- **Remedy:** **BL-17** (cycle 1): one precision per card.

## BLR-08 — Every engine cost assumption is blanket-tagged "CALCULATED", including configured constants
- **Sources:** 04-cto-skeptic-05 (moderate, high).
- **Evidence (verified):** `packages/api/src/planning.ts:590-592` maps all `recommended.cost.assumptions` to `provenance: "calculated"`; the engine's assumption strings include configured heuristics (30k in/15k out tokens per effort hour — `cost.ts:103-108`, a `config` constant). The honest tag (`configured_assumption`) exists and is used elsewhere (line 595).
- **Classification:** **(a) labeling defect in the API mapping layer.** Metadata only; no computed value involved.
- **Remedy:** **BL-18** (cycle 1) — differentiate the tag by assumption origin. Numeric outputs must be identical before/after (acceptance criterion in BL-18).

## BLR-09 — Knife-edge deterministic rejections (rejected at 12.55w vs a 12w target while displaying a 5.95–18.16w range)
- **Sources:** 03-vp-eng-buyer-14 (subjective, self-flagged).
- **Evidence:** deterministic policy on the expected value; consistent with the engine's determinism guarantees (verified byte-identical recomputes, 04).
- **Classification:** **(c) working as designed — policy question.** Whether to add a near-miss band ("misses target by <1w — inside estimate noise") changes decision semantics and is the owner's call (see DIS-05).
- **Backlog status:** none in cycle 1.

## BLR-10 — Separation of duties: manager cannot review/approve; no in-product path to request review
- **Sources:** 02-product-ux-01, 03-vp-eng-buyer-04, 10-adversarial-qa-05.
- **Evidence (verified):** `reviewRecommendations` granted to reviewer/admin only (`packages/api/src/rbac.ts:23`); ReviewPanel renders only with the permission (`ReviewPanel.tsx:41`).
- **Classification:** **(c) intentional governance design** — preserved. The presentation defects around it (dead anchor, "Conflict" copy, permission-blind dashboard labels) are (a) and fixed in **BL-01**. Two product decisions remain: (1) whether managers get a "request review" action/notification workflow (DEF-13); (2) whether any role matrix change is wanted at all (none recommended by this synthesis).

## BLR-11 — Marketing promises "contractor mixes"; the engine has no contractor scenario template
- **Sources:** 05-cfo-14, 06-vc-category-02.
- **Evidence:** all observed analyses generate engineer_only / ai_heavy / balanced_hybrid / intern_friendly templates only; contractors appear solely in rejected-plan remediation prose and in the fixed marketing sample.
- **Classification:** product capability decision. The *claim* is removed in cycle 1 (**BL-28** — honesty constraint); building the template is engine work for the owner to schedule.

## BLR-12 — Demo seed content: emphasis, scale, and derived values
- **Sources:** 03-vp-eng-buyer-05/11, 06-vc-category-02/10, 05-cfo-09 (3.2 h/wk plausibility).
- **Evidence:** the seeded demo differentiates on cost only (32.5–34.0w across all mixes), leads its rejection story with intern pods, runs at ~1/20 the marketing story's scale, and ships a 19-day-stale pricing snapshot.
- **Classification:** product/content decisions layered on a correct engine. Cycle 1 takes the two safe, narrowly-scoped pieces: fresh pricing seed date (**BL-19**) and one deadline-bound demo analysis where the constraint bites (**BL-37**, owner sign-off on narrative). Scale-up, second dataset, and intern-vs-contractor emphasis are DEF-02/DIS-02.

## BLR-13 — Dev-environment register (not product defects; documented so they are not re-litigated)
- **Mock LLM path:** pasted-backlog analyses fail with a validation error because the local deployment has no API key and uses the mock provider (`packages/ai/src/llm/deployment.ts:75`). Product behavior on failure — refuse, never fabricate — is correct and must be preserved (04's scorecard #9). The *copy and validation* defects are real and fixed in **BL-12**. Optionally, dev tooling could give the mock a valid canned interpretation for demo environments — an engineering-environment decision, out of UX scope (REJ-06).
- **Pricing refresh failure:** likely offline artifact (no upstream pricing source locally); the honest-outcome messaging and snapshot visibility are product fixes (**BL-19**); making refresh succeed in dev is environment work.
- **Dev-only errors:** `__webpack_modules__` hydration/SSR errors (10-06, 02, 04), `nextjs-portal` tab stop (07), cold-compile latency (all) — dev-server artifacts per the observing reviewers; production verification pass tracked as DEF-08.
- **"Failed calls 2" on admin usage:** real metering of the audit's own mock-LLM failures — correct behavior, no action.

## BLR-14 — Finance Analyst role: cannot view Usage or the audit log, yet can import/replace company context
- **Sources:** 05-cfo-06 (major).
- **Evidence (verified by reviewer):** `/planning/usage` and `/audit-log` deny the finance role; context import allows finance or admin. Marketing sells the CFO persona on "auditable assumptions… in one brief".
- **Classification:** **product decision (RBAC)** — per the audit constraints, permission-matrix changes are not implementation-backlog items. A security-minded owner may defend admin-only Usage as least-privilege (05 concedes this is defensible). Note: the existing restricted-state copy already names who has access (praised by 09); no additional informational-copy item is required.
- **Decision needed:** grant finance read-only Usage + audit-log access? Reconsider finance-only context import? Owner + security review.

## BLR-15 — Marketing sample internal consistency (1.4x / 57% / −$412k) — no engine involvement, no computational defect
- **Sources:** 04-cto-skeptic (scorecard #2 verified 320/560 = 57% and 1.4x/57% mutual consistency), 05-cfo-11, 06-vc-category-01, 10-adversarial-qa (verified hero figures match the sample detail).
- **Classification:** **(c)/no defect in the data** — fixed illustrative constants (`apps/marketing/src/lib/sample-analysis.ts`) that are mutually consistent; the failures are presentational (undefined baseline for 1.4x, underivable −$412k basis on the homepage) and are covered by **BL-08** and **BL-27**. Recorded here so no one "fixes" the values themselves: forcing 1.4x, 57%, and 77% to a single number would be fabricating consistency across different denominators and datasets.

---

## Summary table

| ID | Item | Class | Cycle-1 remedy | Owner decision needed |
|---|---|---|---|---|
| BLR-01 | Reviewer cost scope-invariant | (b)/(c) ambiguous | none (register) | YES — scale vs fixed-rotation + label |
| BLR-02 | Coordination profile-avg rate | (b) minor | none (register) | YES — weighting choice |
| BLR-03 | Dual confidence numbers | (c) | BL-11 labeling | optional (formula/bands = DEF-12) |
| BLR-04 | required 0.0 vs demanded 4.2 | (a)/(c) | BL-17 labels | no |
| BLR-05 | 3.2 vs 32.0 derivation | (c) | BL-17 derivation line | no |
| BLR-06 | 704.0 "hrs/wk" unit label | (a) confirmed | BL-17 unit fix | no |
| BLR-07 | Tile vs prose rounding | (a) | BL-17 precision | no |
| BLR-08 | Blanket CALCULATED tag | (a) | BL-18 tag fix | no |
| BLR-09 | Knife-edge rejection policy | (c) | none | YES — near-miss band? |
| BLR-10 | Manager cannot review (RBAC) | (c) intentional | BL-01 copy/affordance | YES — request-review workflow (DEF-13) |
| BLR-11 | Contractor template absent | product capability | BL-28 removes claim | YES — build template? |
| BLR-12 | Demo seed emphasis/scale/values | product content | BL-19, BL-37 (scoped) | YES — scale/emphasis (DEF-02, DIS-02) |
| BLR-13 | Dev-environment artifacts | env | BL-12, BL-19 (copy only) | no (eng tooling optional) |
| BLR-14 | Finance role Usage/audit access | product (RBAC) | none | YES |
| BLR-15 | Marketing sample constants | (c)/no defect | BL-08, BL-27 presentation | no |
