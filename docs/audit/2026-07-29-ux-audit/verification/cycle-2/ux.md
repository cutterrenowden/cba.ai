# ARCHITECT — Product UX verification (cycle 2, targeted)

**Simulated verification (cycle 2, targeted) — AI agent role-playing this persona against the running applications on 2026-07-29. Not real user research.**

Role: Product UX verifier (key `ux`). Scope: re-walk the core manager journey end-to-end and judge whether the cycle-2 changes hold up *in flow* — login → dashboard → deadline-bound demo analysis → recompute with override (twice, same override, same parent) → reviewer approve → manager export + download → reports history → audit log — plus capacity board and settings hub first-screen reads, and the marketing /methodology page.

---

## Method

- Playwright (headless Chromium, 1440×900, light mode unless stated) against the running dev servers (client :3000, marketing :3001). All routes warmed before judging. Console messages and failed requests captured on every script (`ux-*.js` in the scratchpad); everything was clean apart from dev-server noise — zero application console errors, zero failed requests across the whole journey.
- Accounts: manager@acme.test (journey), reviewer@acme.test (approve + audit log), finance@acme.test (restricted audit-log state, light + dark), admin@acme.test (usage/integrations titles).
- The deadline-bound demo analysis used as anchor: "Demo: ship the client portal rebuild in 16 weeks" (baseline `cms5tx36x0079sfqg5x1g2c8a`, seeded 4:34 AM, approved). I recomputed it three times with Reviewer capacity ×1.5 (versions `cms616q11…`, `cms616zze…`, `cms61l4o4…`), approved the last as reviewer with live-region/focus instrumentation, exported it and the baseline as manager, and re-downloaded from Reports.
- **Concurrency caveat:** at least one other cycle-2 verifier was mutating the same workspace during my session — my first two recomputed versions were approved by a concurrent agent within minutes (rationales self-labeled "a11y verification pass" / "keyboard verification pass"). I verified attribution of every unexpected object via the audit log; none of that traffic is treated as an app defect, and I re-ran the approve leg on a fresh version I created and decided myself.
- axe (`@axe-core/playwright`, wcag2a + wcag2aa + best-practice) run on the restricted /audit-log state in both themes. Source read only to confirm observations (cited as `file:line`). Evidence: `docs/audit/2026-07-29-ux-audit/evidence/after/ux-c2--*.png`; downloaded briefs kept in the scratchpad (`ux-out-06-brief.md`, `ux-out-07-baseline-brief.md`, `ux-out-07-history-download.md`).

---

## Per-item verdicts (C2-01 … C2-06)

| Item | Verdict | Evidence |
|---|---|---|
| **C2-01** — version-page ceiling reconciliation | **PASS** | The recomputed ×1.5 version's constraints panel now reads: "Absorption ceiling: review capacity supports 77% of proposed AI output — 3.2 review h/wk sustained vs 4.15 needed. **Computed from current workspace capacity — this version's overrides (Reviewer capacity ×1.5) are not applied to this figure.**" (`ux-c2--recomputed-v2-top.png`; `apps/client/src/app/planning/analyses/[id]/page.tsx:290-296`). Read together with the lineage banner one screen up ("Recomputed version — derived from … with overrides: Reviewer capacity ×1.5."), the premise and the panel no longer contradict each other — the chosen fix is the "label the figure" option from the work list. A reviewer writing "ceiling holds" against this page is now defensible. Residual: the note never states what the ceiling *would* be under the override (3.2×1.5 = 4.8 vs 4.15 clears) — the what-if question the version poses stays arithmetically unanswered (new finding 2). |
| **C2-02** — approve/export silent for AT, focus dropped | **PASS** | Measured on a pristine approve of my own version: live region announced "Recording decision — updating review status…" then "Review decision recorded — the analysis's review status has been updated."; `document.activeElement` ended on the confirmation banner div (not `<body>`); the submit button disabled during flight. Export: "Exporting — assembling the decision brief…" then "Report exported — download link available…"; focus landed on the "Download .md file" anchor. Sighted-user feedback is equally obvious: visible confirmation banners inline at the point of action (`ux-c2--review-after-approve.png`, `ux-c2--export-success.png`). Decision radios now sit in a fieldset with legend "Decision" (measured in DOM; `ReviewPanel.tsx:165-174`; announcer + focus at `ReviewPanel.tsx:96-101,140-142`, `ExportPanel.tsx:56-60,113`). |
| **C2-03** — same-override versions indistinguishable | **PASS** | Acid test run: two recomputes of the *same parent* with the *same* ×1.5 override produced rows "RECOMPUTED V4 — Reviewer capacity ×1.5" and "RECOMPUTED V5 — Reviewer capacity ×1.5" — distinct ordinals, creation-ordered within the parent's family (`ux-c2--analyses-list-after-recomputes.png`; `apps/client/src/app/planning/analyses/version-labels.ts:21-42`). The queue carries the same ordinal + override + created timestamp per row (`ux-c2--reviews-queue-manager.png`). Residuals: the ordinal is absent from the version's own detail page (new finding 1); two same-*titled* analyses from *different* parents can both legitimately read "V2" (an artifact of audit traffic duplicating baselines — real workspaces with distinct goals wouldn't hit it). |
| **C2-04 / BL-51** — deadline-risk note on card + export | **PASS** | Baseline recommended card: "Deadline risk: expected duration 11.46w meets the 16-week deadline; pessimistic duration 17.19w exceeds it by 1.19 weeks." — arithmetic checks against the displayed triplet (5.73 / 11.46 / 17.19; 17.19 − 16 = 1.19) (`ux-c2--deadline-baseline-full.png`). On the ×1.5 recompute, whose recommended pessimistic drops to 11.6w, the note correctly disappears — it is computed, not static. The baseline export carries the identical sentence in its Recommendation section (`ux-out-07-baseline-brief.md` line 17); card and export share one helper (`ScenarioCandidateCard.tsx:133`, `packages/api/src/report-brief.ts:157-160,286`), so they cannot drift. One sentence, plain words, correct numbers. |
| **C2-05** — intern-era vocabulary fronting capacity surfaces | **PASS** (copy scope) | Capacity board now opens: "How much proposed AI output your review capacity can absorb — with utilization, bottlenecks, and reviewer load by role level, plus mentor and intern headroom", followed by the AI absorption ceiling module (`ux-c2--capacity-board.png`). Settings hub Capacity entry: "How much proposed AI output review capacity can absorb — utilization, bottlenecks, and mentor and intern headroom" — "supported intern range" is gone (`ux-c2--settings-hub.png`). Hybrid human+AI vocabulary now leads; interns are demoted to a trailing "headroom" clause and a last-position panel. Mentor derivation shown ("Senior engineers: 2 × 4 mentor h/wk × 80% availability = 6.4 h/wk"). Residuals (in-scope-adjacent, engine half parked as BLR-11/12): the last panel is still titled "Intern planning", the "Interns (planned)" resource rows remain, and both demo analyses still auto-generate two rejected intern-pod scenarios. |
| **C2-06 / BL-46** — restricted /audit-log h1 | **PASS** | As finance, /audit-log renders h1 "Audit log" above the "Access restricted" card; axe (wcag2a+wcag2aa+**best-practice**, which includes `page-has-heading-one`) reports **zero violations in both themes**; the dark-mode surface behind the card is now full-height dark, no light-gray slab (`ux-c2--audit-log-restricted-light.png`, `-dark.png`). |

## Minor polish batch — spot checks in flow

| Batch item | Verdict | Evidence |
|---|---|---|
| "Awaiting review" vs "Pending review" | **PASS** | Queue text contains 18 × "Awaiting review", 0 × "Pending review"; list/detail/dashboard/review-panel chip all say "Awaiting review". |
| Queue/Reports RECOMMENDATION drops scope qualifier | **PASS** | Queue rows: "Recommended: Engineer-led — 70% scope"; Reports column: "Engineer-led — 70% scope" (`ux-c2--reports-history.png`). |
| Engineer scenario family three names; sample flip line names absent scenario | **PASS** | Home + sample result + client cards all say "Engineer-led"; no "Engineer-heavy"/"Engineer-only" anywhere I looked; both flip sentences reference scenarios visible on the sample result page (Engineer-led, Contractor boost — FEASIBLE). |
| "Bettered by" cross-scope self-reference | **PASS** | Badge now names the full scope-qualified scenario ('BETTERED BY "ENGINEER-LED — 70% SCOPE" ON COST, TIME, OR RISK') and the section intro states plainly: "a reduced-scope plan can better a full-scope one by delivering less. Each card states its scope." |
| Audit log seed CUID; "Report exported" rows unnamed | **PASS** | Seed row: "Company seeded — Ada Admin — Company: Acme Pilot Co"; export rows: "Exported report — Demo: ship the client portal rebuild in 16 weeks"; regex for bare CUIDs matches zero visible cells; review-decision rows expand to decision + reason code + rationale + decider + date (`ux-c2--audit-log-expanded.png`). |
| Spaced-hyphen " - " residues in detail prose | **PASS** | Zero mid-sentence " - " occurrences in the full detail dumps of baseline and recomputed versions. |
| Page title vs H1 drift (4 routes) | **PASS** | Reports/Reports; AI usage & limits/AI usage & limits; Jira integration/Jira integration; Settings/Settings — measured `document.title` vs h1 on all four. |
| Dashboard workflow strip workspace-lifetime | **PASS** | Strip now states "Decision and export steps track the analysis shown above" and agrees with the hero ("AWAITING REVIEWER DECISION" ↔ "Current: Reviewer decision") (`ux-c2--dashboard-manager.png`). |
| Mentor capacity 6.4 h/wk derivation | **PASS** | "Senior engineers: 2 × 4 mentor h/wk × 80% availability = 6.4 h/wk" inline on the capacity board. |
| Methodology page (BL-22 extension) | **PASS** | /methodology exists ("How every number is priced." — eight buckets, formulas, accounting principles), linked from /sample-analysis and from the footer of marketing routes (`ux-c2--marketing-methodology.png`). |
| Assumptions ledger omits AI-cost assumptions while glossary references them | **NOT FIXED** | On the demo 16-week analysis (recommended plan uses no AI), the Terms glossary still defines retry factor / model reliability / 30k-15k while the ledger shows no AI-cost row (new finding 4). |
| Capacity nav home/active state; CLS reservations; token-price drill-down | **NOT JUDGED** | Editorial decision pending (summary §4.6); performance items belong to the perf verifier; token prices outside this journey. |

## Journey coherence verdict (the in-flow judgment)

**Coherent, not patched.** The strongest evidence is that the pieces now *quote each other correctly across the whole loop*: the list badge (V5, ×1.5) → the lineage banner (parent + override) → the reconciliation note (names the same override it declines to apply) → the deadline note (computed from the same displayed triplet, disappearing when the override fixes it) → the reviewer's rationale (can now honestly say what the page says) → the export (same sentence, same helper) → Reports (same scope-qualified name) → audit log (same analysis titles). Nothing in my walk contradicted anything else — which was precisely the cycle-1 residual complaint.

On the honest noise question: cycle 2 added several notes and captions, and two surfaces are now approaching over-annotation without crossing it. (1) The scenario-routes intro is four qualifier sentences before any content, and all five viable cards repeat the identical "Some of this timeline includes capacity wait time…" line + "Open capacity board" link — nine capacity-board links on one page survives from cycle 1 with better labels but the same volume. (2) The constraints panel's ceiling paragraph is now three sentences plus a link in a sidebar-width column. Everything else that was added (reconciliation note, deadline note, derivations, empty-state sentences) earns its space — each answers a question a prior reviewer actually asked on that exact surface. I would trim by consolidating the per-card wait-time repetition into the section intro, not by removing any of the new notes.

## Regressions found

**None.** Statuses stayed consistent across header/list/queue/dashboard after my approve; export gate, recompute narration, grouped assumptions, humanized audit log, O–E–P legend, cost-breakdown disclosure all behaved as cycle 1 recorded; history re-download of my export was byte-identical to the live download; console and network were clean on every route visited in both apps.

## New findings

### ux-c2-01 — Recomputed version's own detail page never states its ordinal
- **Severity:** minor · **Confidence:** high · **App:** client
- **Task:** telling two same-override sibling versions apart after opening them (the exact C2-03 scenario, one level deeper).
- **OBSERVED:** V4 and V5 (same parent, same ×1.5 override, both created 7:58 AM) are distinguishable in the list and queue by their ordinal badges, but their detail pages are identical — header "Created Jul 29, 2026, 7:58 AM · Awaiting review", same lineage banner, same numbers; the ordinal appears nowhere on the page. A reviewer with two queue tabs open cannot tell which is which without re-reading URLs.
- **INTERPRETATION:** Carry the list's ordinal into the lineage banner ("Recomputed version (v5) — derived from …"). One token, closes the loop the ordinals opened.

### ux-c2-02 — Reconciliation note declines to answer the version's own what-if question
- **Severity:** minor · **Confidence:** medium · **App:** client
- **Task:** judging a ×1.5-reviewer-capacity version against the ceiling.
- **OBSERVED:** The note honestly says the 77% / 3.2-vs-4.15 figure ignores the version's ×1.5 override, but stops there; whether the ceiling clears under the version's premise (4.8 sustained vs 4.15 needed — it does) is left to mental arithmetic.
- **INTERPRETATION:** Acceptable under the C2-01 AC ("label the figure"), and the honest framing is right; but one appended clause ("under this version's ×1.5 override, sustained capacity would be 4.8 h/wk — above the 4.15 needed") would convert a disclaimer into the answer the reviewer came for. Wording needs care on the "no viable plan" ×0.5 case.

### ux-c2-03 — Dashboard Analysis history rows omit version badges, so a what-if's "No viable plan" reads as the flagship demo failing
- **Severity:** minor · **Confidence:** high · **App:** client
- **Task:** reading the dashboard history after what-if exploration.
- **OBSERVED:** History shows "Demo: ship the client portal rebuild in 16 weeks — No viable plan — 6:33 AM" with no RECOMPUTED/override marker. That row is actually the ×0.5-reviewer-capacity stress-test version; the baseline of the same title is Approved. The analyses list badges this row "RECOMPUTED V3 — Reviewer capacity ×0.5"; the dashboard strips the badge.
- **INTERPRETATION:** A manager glancing at the dashboard sees the flagship demo apparently unshippable. Reuse the list's ordinal/override chip in the history rows.

### ux-c2-04 — Assumptions glossary still defines AI-cost terms on analyses whose ledger lists no AI-cost assumption
- **Severity:** minor · **Confidence:** high · **App:** client
- **Task:** reading the assumptions ledger on the demo 16-week analysis.
- **OBSERVED:** The ledger shows three rows (effort defaults, rework probability, coordination); the Terms line beneath still defines "retry factor", "model reliability", and "30k / 15k — thousands of tokens" — terms none of the visible rows use. This is the one minor-batch item I checked that was not addressed (06-vc-verify-V2 residual).
- **INTERPRETATION:** Render the glossary terms conditionally on the assumptions actually shown.

### ux-c2-05 — Scenario cards repeat the identical capacity-wait sentence and link five times per page
- **Severity:** subjective · **Confidence:** medium · **App:** client
- **Task:** reading the scenario routes without fatigue (the "newly cluttered?" question in my brief).
- **OBSERVED:** All five viable cards carry the same "Some of this timeline includes capacity wait time in addition to task dependencies. Open capacity board" pair; the rejected-plan blocks add four more capacity-board links; the section intro is four qualifier sentences.
- **INTERPRETATION:** The only surface that reads over-annotated after cycle 2 — and it is repetition, not the new notes. State the wait-time caveat once in the intro (which already defines O–E–P and scope comparison) and keep at most a per-card icon.

## Limitations

- All personas simulated; no real users, no real screen reader (announcements measured via MutationObserver on live regions, not NVDA/JAWS/VoiceOver).
- The workspace was shared with concurrent cycle-2 verifiers: my first two versions were approved out from under me, and version/report counts kept moving. Every unexpected object was attributed via the audit log before judging; the approve-flow measurement was repeated on a version only I touched. "Load demo project" first-run could not be tested (workspace long since populated).
- Dev servers: absolute latencies (one 30s+ nav timeout, slow submits under concurrent load) are not representative; one approve snapshot initially caught the request mid-flight and was re-measured with a completion wait. On one of three recomputes, focus was still on `<body>` ~1s after landing because the destination page was still in its loading skeleton — the focus-to-banner move happens after content mounts; announced correctly via live region, so recorded as timing noise, not a defect.
- Marketing checks were confined to the /methodology page, its links, and scenario naming on home/sample (the marketing verifier owns that app); staged-run timing/CLS and production-build performance were out of my scope.
- The mock-LLM environment means the pasted-backlog path and pricing-refresh failure paths were not re-exercised this cycle (unchanged register items BLR-13/BL-19).

## Facts vs interpretation

Every OBSERVED statement is directly captured in the referenced screenshots, text dumps, downloaded briefs, or cited source lines from this session. INTERPRETATION paragraphs and severities are persona judgment. No quotes invented; no real users involved.
