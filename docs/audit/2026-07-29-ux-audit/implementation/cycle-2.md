# Cycle 2 — Implementation notes

Cycle-2 implementation agent, 2026-07-29, working alone from the authoritative work list in `../verification/cycle-1/summary.md` (C2-01 … C2-06 + the corroborated minor-polish batch). Presentation/copy/read-side surfacing only: no engine computation changed (`packages/core` touched only for one em-dash note string), no RBAC change, no seed change. Determinism preserved — the byte-identical-recompute test and every bucket-sum test still pass.

Commits (in order): `e6623d6` (C2-02 a11y), `bee369d` (C2-01 + C2-04 + bettered-by caveat), `19d7da9` (C2-03 + scope qualifier), `e71d088` (C2-05 + C2-06 + audit targets + mentor derivation + em dashes), `94ea695` (naming/titles/workflow strip/CLS), `e7f9776` (marketing), `58dec57` (audit-log full-height surface), plus this notes commit.

`tools/docs-agents/data/pricing-snapshot.json` left uncommitted (designed local-seed artifact). Evidence screenshots `impl2--*.png` left uncommitted in `../evidence/after/`.

---

## C2-01 — Version pages label the un-overridden workspace ceiling — DONE

- Chose the **label** fix (03-vp-eng-buyer's parenthetical; 02-product-ux accepts either) over recomputing the ceiling client-side: re-deriving engine quantities in the view layer risks drift, and the honest fact is precisely that the figure is the live workspace report.
- `apps/client/src/app/planning/analyses/[id]/page.tsx`: when the analysis has overrides, the Planning-constraints ceiling line appends "Computed from current workspace capacity — this version's overrides (Reviewer capacity ×1.5) are not applied to this figure." (lists every override via the shared `describeOverrides`). Blank-override replays get no note — nothing is mismatched.
- Verified live (`impl2--version-ceiling-label.png`): a fresh ×1.5 recompute of the deadline demo shows the annotated line directly under the 77%/3.2-vs-4.15 figures.

## C2-02 — Approve/export announced, focus lands on the outcome; Decision radiogroup named — DONE

- `ReviewPanel.tsx`: polite region narrates "Recording decision — updating review status…" while pending and "Review decision recorded — …" on completion (sr-only, persistent element so the mutation is observed); focus moves to the confirmation banner (`tabIndex={-1}` wrapper). `ExportPanel.tsx`: same pattern — "Exporting — assembling the decision brief…" / "Report exported — download link available…" — with focus moved to the **download link** (the actionable outcome, per 07's recommendation).
- `components/planning/ui/form.tsx`: `RadioGroup` now renders a `<fieldset>` with an optional `legend` styled like `Label`; `ReviewPanel` passes `legend="Decision"` (07-accessibility-17). Existing `RadioGroup` call sites without `legend` render exactly as before (fieldset is unstyled, border-0/p-0).
- Measured live (impl2-01 script): approve → announcements `["Recording decision — updating review status…", "Review decision recorded — the analysis's review status has been updated."]`, `document.activeElement` = the confirmation DIV; export → both announcements, activeElement = `A[download="decision-brief-2026-07-29.md"]`. Radiogroup: fieldset present, legend "Decision", 4 radios. Console clean. Screenshots: `impl2--review-approve-focus.png`, `impl2--export-focus.png`.
- Tests: ReviewPanel gains group-name and live-region tests; new `ExportPanel.test.tsx` (format options + live regions).

## C2-03 — Same-override recompute versions distinguishable — DONE

- New `apps/client/src/app/planning/analyses/version-labels.ts` (+ tests): created-at ordinals per parent family — parent implicitly v1, recomputes "v2"/"v3"/… ordered by createdAt (ties by id). Presentation only, computed from the already-fetched list; a missing map entry falls back to the plain "Recomputed" chip rather than guessing (window truncation).
- Analyses list badges read "Recomputed v2 — Reviewer capacity ×1.5"; the review queue fetches the analyses list alongside the queue (both behind `viewRecommendations`, already required) and shows the same ordinals, so the two surfaces agree.
- Verified live: list shows v2/v3/v4 across the demo families; queue rows show matching ordinals (`impl2--analyses-version-ordinals.png`, `impl2--queue-ordinals-scope.png`).
- **Decision/skip:** the recomputed detail page's lineage banner does NOT carry an ordinal — computing one there would need a sibling fetch per detail view, and the banner already names parent + overrides; the rows were the observed confusion.

## C2-04 — Deadline-risk note on the recommended card and export (BL-51) — DONE

- **Surfacing (read-side, no engine change):** `AnalysisResponse` gains optional `constraints` (schema 1.4.0 → 1.5.0, additive per the package's own semver doc; all 47 fixtures re-versioned). `rowToResponse`/`runEnginesAndPersist` populate it from the **stored** `normalizedInputsJson.policy` — the deadline/budget the engine actually enforced, override-aware on recomputes because the persisted policy is post-override. Same pattern BL-04 used ("the data already exists server-side; presentation + persistence surfacing").
- **One sentence, one source:** `deadlineRiskSentence(deadlineWeeks, durationWeeks)` in `packages/api/src/report-brief.ts` (pure, exported, unit-tested): null without a deadline or when the whole range fits; "Deadline risk: expected duration 11.46w meets the 16-week deadline; pessimistic duration 17.19w exceeds it by 1.19 weeks." when only the tail misses; an expected-exceeds variant for the edge where a decided/overridden version's expected exceeds the enforced deadline. Facts only, no speculation.
- Rendered on the **recommended** card (`ScenarioCandidateCard`, same static gold note treatment as the capacity notice — deliberately not a live region) and in the brief's Recommendation section (`renderDecisionBrief` + `reports.ts` passes the stored policy deadline).
- Verified live: seeded 16-week demo card shows the 11.46/17.19-vs-16 sentence (matches 05-cfo-08's observed numbers exactly, `impl2--deadline-note-card.png`); a recomputed version states 15.19/22.79 vs 16 (override-aware); the latest exported brief contains "Deadline risk: expected duration 11.78w meets the 12-week deadline; pessimistic duration 17.98w exceeds it by 5.98 weeks."
- Tests: 4 `deadlineRiskSentence` cases + a renderDecisionBrief flag/no-flag test (api), 2 card tests (client).

## C2-05 — Hybrid human+AI vocabulary leads capacity surfaces — DONE (copy/ordering only)

- Capacity board description now leads with "How much proposed AI output your review capacity can absorb…" (intern support demoted to "mentor and intern headroom"); the Reviewer-capacity panel now precedes Intern planning in the grid. Settings-hub Capacity card copy likewise leads with absorption.
- **Preserved:** the Intern planning panel, all intern stats, and the intern capability itself are untouched — per the preserved disagreement (10-adversarial-qa opposes removal; it is a real product capability).
- **Skips (out of copy scope):** the seeded "Interns (planned)" resource-profile label and the two auto-generated intern-pod scenarios are seed/engine matters parked under BLR-11/12; the marketing sample's "Contractor boost" scenario likewise (05-cfo-v1-03, parked).

## C2-06 — Restricted /audit-log h1 (BL-46 completion) — DONE

- Restricted state now renders `PlanningPageHeader eyebrow="Governance" title="Audit log"` (real h1) above the `PermissionDenied` card — the same idiom as every other restricted page. Targeted axe run: `page-has-heading-one` **0 violations** (was the product's last axe hit).
- Follow-through on the BL-46 surface criterion (07-accessibility-15): the page's `bg-background` wrapper only spanned its content height, so dark mode showed a light slab under the short card. Both audit-log states now wrap the shell in `min-h-screen bg-background` (dashboard precedent). Verified dark screenshot fully themed (`impl2--audit-log-restricted-dark.png`, `impl2--audit-log-restricted-h1.png`).

## Minor-polish batch — all items from the summary list

- **Awaiting/Pending review** (10-adv-v1-02, 09v-n3): `ReviewStatusChip` pending label → "Awaiting review" (matches list/detail/dashboard via analysis-lifecycle.ts); queue loading header "Pending reviews" → "Review queue". Verified: the queue's only undecided-status string is now "Awaiting review".
- **Dropped "— 70% scope" qualifier** (03-vp-V1-N3, 05-cfo-v1-02): the Recommendation row stores only the template id, which is why summary surfaces dropped the scope. New `storedRecommendedPlanId()` (`packages/api/planning-map.ts`) resolves the stored plan id ("ai_heavy@0.7") from the analysis's scenario set for queue + reports (bare template id kept as legacy fallback); both tables render `scenarioDisplayName` (full name). Verified: queue "Recommended: AI-heavy — 70% scope", reports column carries the qualifier (`impl2--reports-scope-qualifier.png`).
- **Engineer naming + sample flip line** (09v-n4): marketing aligned to the canonical `packages/contracts/src/scenario-names.ts` name "Engineer-led" — sample card label, flip line ("Engineer-led plan becomes the recommendation"), home proof card, /product workflow step. Zero "Engineer-only"/"Engineer-heavy" strings remain in rendered marketing/client UI. (The engine's `engineer_heavy` *named-tag key* is untouched — engine vocabulary, not this batch.)
- **Bettered-by cross-scope caveat** (09v-n1, 04-cto-v2-N2, 05-cfo-v1-01): badge quotes the dominator name ("Bettered by “Engineer-led — 70% scope” on cost, time, or risk" — kills the self-reference garden path), gains a title gloss, and the visible scenario-routes legend now states "comparisons cover cost, time, and risk — not delivered scope: a reduced-scope plan can better a full-scope one by delivering less." Dominance computation untouched.
- **Audit-log targets** (06-vc-verify-V1, 10-adv-v1-04): seed event labeled "Company seeded" with target "Company: Acme Pilot Co" (name, not CUID); "Report exported" rows resolve through ReportExport → recommendation → analysis to "Exported report — <goal>". Verified: 0 bare-CUID target cells (`impl2--audit-log-targets.png`).
- **Spaced hyphens** (10-adv-v1-03): em dashes in the core ceiling note ("remain schedulable — their timelines stretch … —") and the Log-actuals intro. Note text only; no computed value changed (core tests pass; stored pre-fix analyses keep their historical string — append-only data, not re-written).
- **Title/H1 drift** (09v-n5): title = H1 = nav/hub label on all four routes — Reports (H1 was "Export history"; the description now says "Export history: …"), Jira integration, AI usage & limits, Settings. Loading states aligned. Verified all four live.
- **Workflow-strip contradiction** (02-product-ux-V1-02, 09v-n6): steps 5 (reviewer decision) and 6 (export) now track the **featured** analysis the hero shows (new pure helpers `reviewStepDone`/`exportStepDone` + tests), with a clarifying line "Decision and export steps track the analysis shown above." Verified live: hero "Awaiting reviewer decision"/chip "Awaiting review" with strip "Reviewer decision: Current" — coherent; "All steps completed" no longer shows against a pending hero.
- **Mentor derivation** (04-cto-v2-N3): Intern-planning card lists "How the mentor hours are derived:" with per-profile lines from context (mentorHoursPerWeek × headcount × availability, mirroring the reviewer line). Verified live: "Senior engineers: 2 × 4 mentor h/wk × 80% availability = 6.4 h/wk" — the 6.4 now derives on-page.
- **CLS reservations** (08-perf-10/-11): analysis-detail + analyses-list loading states reserve `min-h-screen` (footer no longer pushed out when streamed content arrives); the hero motion toggle is rendered server-side and hidden via the `motion-reduce:` CSS variant instead of a post-hydration matchMedia mount. Measured after: **home CLS 0.0000** (was 0.0066), **analysis-detail warm-reload CLS 0.0000** (was 0.0544), toggle still visible normally and `display:none` under reduced motion, SSR HTML contains the button.
- **Cost-model methodology page** (BL-22 cycle-2 part): new marketing `/methodology` ("How every number is priced.") built from `docs/cost-model.md` — the six bucket formulas, four accounting principles (incl. the rework-repriced-at-human-rates rule), and the known-simplifications list, with constants verified against `@cba/core`'s `DEFAULT_PLAN_COST_CONFIG` (k=0.05, 30k/15k tokens, retry = 1 ÷ reliability, 1.5× intern ramp, 30% rework fraction, 0.15 default rework probability). **Deliberately no pasted demo totals** — the doc's audited-numbers table had already drifted from the demo (04's warning: "generate, don't paste"); worked numbers stay on /sample-analysis, which the page links. Linked from the sample-analysis methodology section and the site footer. Axe: 0 violations light+dark; no mobile overflow at 375.

## Not done / out of scope (as directed)

- Everything parked in summary.md §3 (BLR-01/-02/-14, BL-35, BLR-09/-10/-11/-12/-13, pricing seed-dating, staged-run duration, production-build verifications, real-user passes) — untouched.
- Below-threshold items not scheduled: 04-cto-skeptic-09 `workItemSource` chip, calendar-date export framing, capacity-board nav slot (09v-n2 — needs the one editorial decision flagged in summary §4.6 first), assumptions-ledger/glossary mismatch (06-vc-verify-V2), token-price table and failed-calls drill-down (05-cfo-10 residual).

## Contract/API changes (additive only)

- `packages/contracts`: `AnalysisResponse.constraints` (optional/nullable, reuses `AnalysisConstraintsSchema`); SCHEMA_VERSION 1.4.0 → 1.5.0; all fixtures re-versioned (content otherwise unchanged).
- `packages/api`: `effectiveConstraints()` (planning.ts, read-side), `deadlineRiskSentence()` (report-brief.ts, pure), `storedRecommendedPlanId()` (planning-map.ts, read-side), brief input gains optional `deadlineWeeks`. No write-path change; no engine call change.

## Test results (all green)

| Suite | Before | After |
|---|---|---|
| client | 233 | **247** (+14: ExportPanel, ReviewPanel a11y, deadline card, version labels, mentor derivation, workflow scoping) |
| api | 121 | **126** (+5: deadlineRiskSentence ×4, brief deadline flag) |
| contracts | 23 | 23 |
| db | 10 | 10 |
| core | 92 | 92 |
| marketing | 75 | 75 |

`tsc --noEmit` clean on client, api, contracts, core. Marketing carries one **pre-existing** `env.test.ts` TS2352 error (ProcessEnv/NODE_ENV, @types/node interplay) — verified present on HEAD before any cycle-2 change; not introduced or touched here.

## Self-verification (Playwright, scripts `impl2-*` in scratchpad)

Walked: fresh analysis create → reviewer approve (announcements/focus measured) → export (announcements/focus + brief content) → deadline demo card → recompute ×1.5 → version ceiling label + version deadline note → analyses list/queue ordinals + statuses → reports qualifier + brief deadline line → audit log rows (reviewer) + restricted state (manager, light+dark, axe) → four retitled routes → capacity board → dashboard coherence → marketing /methodology (light/dark/mobile/axe) → home SSR toggle + reduced motion → sample naming/flip/link → CLS re-measurement. Consoles clean on every walked surface; axe 0 violations on every scanned surface (methodology, capacity, reviews, analysis detail, restricted audit-log heading rule) in both schemes.

## Risks for targeted re-verification

1. **Schema bump ripple:** SCHEMA_VERSION 1.5.0 touched every fixture's `schemaVersion`. Contracts/client/api suites pass and the runtime envelope stamps the constant, but any external consumer pinning "1.4.0" would notice.
2. **Version ordinals are window-relative:** ordinals derive from the fetched list (50 most recent). In a workspace with >50 analyses a family's older siblings could fall outside the window and shift ordinals; the fallback is the plain "Recomputed" chip, never a wrong-looking guess between visible siblings of one render — but a verifier generating 50+ analyses could surface it.
3. **Deadline note wording** is exactly `Deadline risk: expected duration Xw meets/exceeds the Y-week deadline; …` — if product review wants BL-51's illustrative phrasing ("misses by ~6 weeks") instead, it is one string in `deadlineRiskSentence`.
4. **Queue now fetches the analyses list too** (one extra read per queue render) for the ordinals; if that read fails the queue silently falls back to unlabeled chips.
5. **Stored pre-fix data:** analyses created before this cycle keep the old " - " hyphens inside their stored warning strings (append-only data is not rewritten); only the capacity board note and newly created analyses carry the em dash.
