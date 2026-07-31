# ARCHITECT UX Audit — Verification Cycle 1: Synthesis & Before→After Comparison

Synthesis-compare agent, 2026-07-29. Inputs: all 10 re-review reports in this directory, the structured verification summaries, `../../synthesis/backlog.md` (acceptance criteria), `../../synthesis/business-logic-register.md`, `../../synthesis/first-pass-summaries.json`, and the first-pass reviews. Judged on outcomes only; implementation notes were not read.

---

## 1. Before → after comparison

### Per-reviewer disposition of prior findings

| Reviewer | Prior findings | Resolved | Improved | Unchanged | Regressed |
|---|---|---|---|---|---|
| 01-marketing-ux | 12 | 9 | 0 | 3 (06 privacy, 10 mobile hero, 12 subjective) | 0 |
| 02-product-ux | 15 | 11 | 4 (03, 04, 13, 15) | 0 | 0 |
| 03-vp-eng-buyer | 14 | 12 | 0 | 2 (11 demo scale, 14 knife-edge) | 0 |
| 04-cto-skeptic | 12 | 10 | 2 (04, 09) | 0 | 0 |
| 05-cfo-buyer | 14 | 9 | 1 (10) | 4 (03, 04, 06, 08) | 0 |
| 06-vc-category | 10 | 8 | 1 (02) | 1 (10 subjective) | 0 |
| 07-accessibility | 15 | 13 | 2 (10, 15) | 0 | 0 |
| 08-performance-motion | 9 | 5 | 0 | 4 (01, 02, 06 dev-only, 08 attributed) | 0 |
| 09-content-ia | 20 | 17 | 3 (09, 16, one partial) | 0 | 0 |
| 10-adversarial-qa | 7 | 6 | 0 | 1 (06 dev-attributed SSR error) | 0 |
| **Total** | **128** | **100 (78%)** | **13 (10%)** | **15 (12%)** | **0** |

### By first-pass severity (exact for blocker/major)

- **Blockers: 1 → 0.** 02-product-ux-01 (manager journey dead-end) RESOLVED — independently re-verified by 02, 03, 09, and 10 (BL-01 all acceptance criteria pass: no "Conflict" text, working CTA, permission-aware copy, reviewer flow intact).
- **Majors: 26 → 2 unchanged.** 21 resolved outright; 3 improved and downgraded to moderate (02-product-ux-03 version pileup, 02-product-ux-04 paste-backlog env failure, 06-vc-category-02 intern residue); 2 unchanged at major severity — **05-cfo-03** (reviewer cost scope-invariant) and **05-cfo-06** (finance blocked from Usage/audit log). Both were pre-classified as product decisions in the business-logic register (BLR-01, BLR-14) and were explicitly out of cycle-1 scope; the verifier confirmed the engine and RBAC are unchanged, as intended.
- **Moderates: ~44 → 6 unchanged.** Unchanged: 01-marketing-ux-06 (no privacy policy — BL-35, owner copy), 03-vp-eng-buyer-11 (demo scale — BLR-12), 05-cfo-04 ($111/h average — BLR-02), 05-cfo-08 (deadline tail risk — BL-51, deferred by design to cycle 2), 08-performance-motion-01 (hero fps under 4x throttle — production verification gate), 08-performance-motion-02 (8s staged run — stakeholder mandate). All others resolved or improved.
- **Regressions: 0.** No reviewer classified any prior finding as regressed. Adversarial QA verified 47 of 48 claimed-done backlog items pass every exercisable acceptance criterion (the exception: BL-46, below). Accessibility went from serious axe violations on essentially every route to zero WCAG A/AA violations across 46–54 route-scheme scans, both apps, both themes.

### New findings this cycle

22 new findings were filed: 2 moderate (both high-confidence), 16 minor, 4 subjective/low. None is a blocker or major. Several corroborate each other across reviewers (see sections 2 and 4).

---

## 2. Unresolved work list for implementation cycle 2

Selection rule: every finding still rated blocker or major (any confidence) + every high-confidence moderate, from unresolved-prior AND new findings, minus register-classified product decisions, production-build-only verifications, and real-user-required items (those are in section 3, Parked).

### Must-fix (blocker / major, high confidence)

**None implementable.** The only two findings still rated major (05-cfo-03, 05-cfo-06) are register items awaiting product-owner decisions (BLR-01, BLR-14) — parked, not omitted. There is no implementable blocker or major left.

### Should-fix (high-confidence moderates; all presentation/copy, no engine changes)

1. **C2-01 — Recomputed what-if versions display the un-overridden workspace absorption ceiling with no reconciliation note.**
   - IDs: 02-product-ux-V1-01 (moderate/high) — corroborated by 03-vp-eng-buyer-V1-N1 (minor/medium; severity disagreement preserved in section 4).
   - App: client. New finding — no prior backlog AC covers it (BL-04 and BL-26 both pass their criteria).
   - Observed: on a "Reviewer capacity x1.5" version, the Planning constraints panel states "Absorption ceiling: … supports 77% … 3.2 vs 4.15" — the live workspace figure (`apps/client/src/app/planning/analyses/[id]/page.tsx:177,52-59`), contradicting the override banner one screen up. A reviewer approved the version with rationale "ceiling holds" while the page said capacity supports only 77%. Fix: recompute the ceiling under the version overrides, or label the figure "current workspace capacity — this version assumes xN".

2. **C2-02 — Review-decision and export success are silent for assistive tech; focus drops to body.**
   - IDs: 07-accessibility-16 (moderate/high; WCAG 4.1.3, 2.4.3). Companion minor: 07-accessibility-17 (Decision radio group has no programmatic name).
   - App: client. New finding — BL-13 covered generate/recompute only; approve/export were not in its scope. Extends the (passing) BL-13 pattern.
   - Observed (measured): approve and export record zero live-region announcements; `document.activeElement` ends on BODY (pending button disables, focus dropped); confirmation renders via `role="note"` Banner (`banner.tsx:11`, `ExportPanel.tsx:97-113`). Fix: reuse the recompute announcer + move focus to the confirmation banner/download link; fieldset/legend on the decision radios.

3. **C2-03 — Same-override recomputed versions remain mutually indistinguishable.**
   - IDs: 02-product-ux-03 residual (moderate/high).
   - App: client. Partial AC failure: BL-04 AC3 ("two versions of the same goal are no longer textually identical rows") holds for baseline-vs-recompute but fails for two recomputes with the same override — e.g. two "RECOMPUTED — Reviewer capacity x1.5" demo rows distinguishable only by timestamp; no version numbers, no collapsing under a parent.
   - Fix direction: version numbers (v2, v3) and/or collapsing derived rows under the parent.

4. **C2-04 — Recommended plan pessimistic duration exceeds the stated deadline with no flag on card or export.**
   - IDs: 05-cfo-08 (moderate/high). Related: 03-vp-eng-buyer-14 (knife-edge, subjective — the rejection-policy half stays parked as BLR-09).
   - App: client. This is **BL-51**, deliberately deferred to cycle 2 by the backlog; its AC is already written ("the recommended card states the pessimistic-vs-deadline relationship in one sentence").
   - Observed (fresh analysis): recommended plan 5.89 / 11.78 / **17.98w** against the verifier-set 16-week target — no marker on card or export; the only target mentions sit on rejected cards. Presentation comparison of already-displayed numbers; extend to the export line as well.

5. **C2-05 — Intern-era vocabulary still fronts the demo capacity surfaces (copy half of 06-vc-category-02, moderate/high).**
   - App: client. Beyond BL-28 (passing) scope; the seed/engine half is parked (BLR-11/12).
   - Observed: capacity board subtitle "…intern support, and reviewer load" (`capacity/page.tsx:55`), full "Intern planning" panel, Settings "supported intern range" (`hub-links.ts:82`), context "Interns (planned)", and both demo analyses still auto-generate two rejected intern-pod scenarios. Copy/labeling and demo-emphasis work only; adding a contractor resource profile to the demo tenant is an owner decision.

6. **C2-06 — BL-46 acceptance-criterion completion: restricted /audit-log has no h1.**
   - IDs: 10-adversarial-qa-v1-01 (minor/high — the only claimed-done AC that FAILED verification) corroborating 07-accessibility-15 residual (improved, not resolved).
   - App: client. Failed AC: BL-46 "axe `page-has-heading-one` clears on /audit-log (restricted)" — confirmed axe violation, 1 node; the dark-mode surface behind the card also still renders light gray. Included despite minor severity because it is the audit single remaining axe hit and a failed acceptance criterion.

### Minor polish batch (recommended alongside, all low-risk; corroborations noted)

- "Awaiting review" (list/detail/dashboard) vs "Pending review" (queue/review panel) — 10-adversarial-qa-v1-02 + 09v-n3 (both minor/high).
- Queue and Reports RECOMMENDATION drop the "— 70% scope" qualifier — 03-vp-eng-buyer-V1-N3 + 05-cfo-v1-02 (both minor/high).
- Engineer scenario family has three names ("Engineer-only"/"Engineer-heavy"/"Engineer-led"); the sample flip line names a scenario absent from its own page — 09v-n4 (minor/high) + 09-content-ia-09 residual; BL-09 AC4 spirit.
- "Bettered by X — 70% scope" cross-scope badge: reads as self-reference on the full-scope card and never acknowledges reduced delivery — 09v-n1 (minor/high), 05-cfo-v1-01 (minor/medium), 04-cto-v2-N2 (subjective). Copy caveat only; the dominance computation itself is untouched.
- Audit log: seed event bare CUID target; "Report exported" rows do not name their analysis — 06-vc-verify-V1 (minor/high), 10-adversarial-qa-v1-04 (minor/medium), residuals in 02, 03, 05.
- Spaced-hyphen " - " residues in analysis-detail prose (ceiling paragraph, Log actuals) — 10-adversarial-qa-v1-03 + 09 residual; outside BL-43 cited scope.
- Page title vs H1 drift on four routes (Reports/Export history; Jira integration/Integrations; AI usage & limits/Usage; Settings/Settings & advanced) — 09v-n5 (minor/high).
- Dashboard workflow strip tracks workspace-lifetime progress, contradicting the latest-analysis hero — 02-product-ux-V1-02 + 09v-n6 (both minor/medium).
- Mentor capacity 6.4 h/wk lacks the inline derivation reviewer hours received — 04-cto-v2-N3 (minor/high).
- Analysis-detail footer-push CLS 0.0544 (reserve streamed-content height) and hero motion-toggle hydration pop-in (reserve its slot; home CLS 0.0005→0.0066) — 08-performance-motion-10/-11 (both minor/high).
- Capacity board nav presence/active state (11+ inbound links, no home) — 09v-n2 (minor/high); note 02-product-ux-13 accepts the documented deliberate IA — decide once, see section 4.
- Publish the methodology/cost-model formula page (generated from `docs/cost-model.md`) — 04-cto-skeptic-04 residual (minor); pre-planned as the BL-22 cycle-2 extension.
- Assumptions ledger omits AI-cost assumptions on non-AI-recommended analyses while the glossary still references them — 06-vc-verify-V2 (minor/medium).
- Token prices actually in use still not viewable; admin Usage "6 failed calls" has no drill-down — 05-cfo-10 residual (minor).

### Below threshold, tracked but not scheduled

- 04-cto-skeptic-09 (moderate/**medium**): work-item source (structured vs LLM-normalized) not shown on analysis/export — the optional `llmMeta.workItemSource` chip from BL-12 was not implemented. Cheap; fold into cycle 2 if capacity allows.
- 01-marketing-ux-10 (minor): mobile hero omits the concept visualization — softened by the on-page definition; explicitly deferred by backlog.
- 03-vp-eng-buyer-V1-N4 (minor/low): export gives weeks only, no calendar date.
- 09-content-ia-16 residual: "SEE YOUR ABSORPTION CEILING" personalized verb on fixed sample data.

---

## 3. Parked (not cycle-2 implementation work)

**Product decisions (business-logic register — owner sign-off required):**
- **BLR-01** — Reviewer cost scope-invariance (05-cfo-03, **major/high**, unchanged). Owner decides: scale with scope vs fixed rotation. Either way, the verifier notes a one-line UI explanation would close the visible-invariance confusion once decided.
- **BLR-14** — Finance role blocked from Usage/audit log while able to import context (05-cfo-06, **major/high**, unchanged). RBAC change.
- **BLR-02** — Coordination "$111/h" profile average vs $96.50 head-weighted (05-cfo-04, moderate/high, unchanged). Weighting choice; now easier to falsify against the visible rate card.
- **BL-35** — Privacy notice for the demo-request form (01-marketing-ux-06, moderate/high, unchanged). Page+links are trivial but copy must come from owner/legal; the only marketing item of consequence left.
- **BLR-11/12** — Contractor resource profile in the demo tenant, demo scale (~6-person vs 120-engineer story), demo emphasis/optics including the flagship demo recommending the zero-AI plan at 70% scope (06-vc-category-02 seed half; 03-vp-eng-buyer-11 moderate/medium; 06-vc-category-10, 03-vp-eng-buyer-V1-N2 subjective).
- **BLR-09** — Knife-edge deterministic rejections / near-miss band (03-vp-eng-buyer-14).
- **BLR-10 / DEF-13** — In-app request-review/notify workflow; naming reviewers (02-product-ux-V1-03, minor/high).
- **BL-19 seed-dating tension** — "Pricing current — updated Jul 27" is a seed-re-dated snapshot, not a real pricing run (04-cto-v2-N1, minor/high). Direct consequence of BL-19 AC4; owner should choose between demo freshness and literal factual honesty (e.g. label "demo snapshot").
- **Staged-run duration** — ~8s simulated computation on fixed data (08-performance-motion-02, moderate/high). Conflicts with the BL-03 stakeholder mandate; only the stakeholder can reopen it.
- **BLR-13** — Pasted-backlog path fails on the mock-LLM demo environment (02-product-ux-04, moderate/medium). Recovery copy is now honest and actionable; making the demo path compute is an environment/tooling decision, and production behavior is unverified here.

**Production-build-only verifications (run once a production build exists):**
- Hero canvas fps under 4x CPU throttle + the static-layer-caching decision (08-performance-motion-01, moderate/high).
- The dev-mode `__webpack_modules__` SSR pageerror (10-adversarial-qa-06; seen once in two clean recomputes; dev-attributed by 3 reviewers).
- Recompute/generate absolute latencies; BL-19.3 check-for-updates outcome message (state unreachable while pricing is fresh — verified in source/tests only); reCAPTCHA live path and email delivery; SEO/meta/analytics.

**Requires real users:** buyer/investor reaction judgments (all persona reviewers are simulated); real screen-reader (NVDA/JAWS/VoiceOver) and Safari/Firefox passes; real touch hardware.

---

## 4. Disagreements between verifiers (preserved, not averaged)

1. **Version-page ceiling annotation (C2-01):** 02-product-ux rates it moderate/high — "the version premise and its constraints panel contradict each other; a reviewer approved 'ceiling holds' against the page." 03-vp-eng-buyer rates the same observation minor/medium — "displaying actual org capacity is defensible; a parenthetical would close it." Both agree on the fix; they disagree on how badly it burns.
2. **Staged sample run:** 08-performance-motion holds the ~8s wobble-on-fixed-data as an unchanged moderate defect; 01-marketing-ux calls the reworked run "genuinely good" with clean overlap and theming; the stakeholder mandate (BL-03) protects the timing. Not resolvable by implementers.
3. **Pricing seed re-dating:** 10-adversarial-qa passes BL-19 AC4 (fresh seed date, no false alarm); 04-cto-skeptic flags the same behavior as a factual-honesty dent (the date implies a pricing run that never happened). One reviewer fix is another reviewer leak — owner call.
4. **Flagship demo optics:** 03-vp-eng-buyer notes the demo recommending zero-AI at 70% scope "undercuts the hybrid story" (subjective, and self-flags that honesty-over-optics is defensible); 06-vc-category, on the same seeded data, judges the deadline demo now "fronts the marketed story" and passes diligence.
5. **Pasted-backlog failure:** 02-product-ux carries it as an unresolved moderate on the shipped demo experience; 04-cto-skeptic and 05-cfo-buyer treat it as an honest environment failure (mock LLM), not a product defect. Register BLR-13 sides with the latter; the 02 point that the *demo* ships in this state stands.
6. **Capacity-board IA:** 09-content-ia wants a nav home and active state (new minor); 02-product-ux explicitly accepts the documented deliberate choice (no active item beats a wrong one) and no longer contests. One editorial decision needed before anyone codes.
7. **Demo scale:** 03-vp-eng-buyer calls it "the largest remaining gap in the buying evaluation"; 06-vc-category argues small verifiable numbers are "arguably a trust feature." Register BLR-12 either way.

---

## 5. Stop-criteria assessment

- **Blockers remaining: none.** The single first-pass blocker is resolved and independently re-verified by four reviewers end-to-end (manager → reviewer → export → re-download, byte-identical).
- **High-confidence majors remaining: two, both non-implementable without owner decisions** (BLR-01 reviewer-cost scope invariance; BLR-14 finance RBAC). Zero implementable majors remain. These should go to the product owner as a decision packet, not to an implementation agent.
- **Accessibility regressions: none.** Zero axe WCAG A/AA violations on all scanned routes/themes of both apps (was: violations on essentially every route). The one remaining axe hit is a best-practice heading rule on the restricted audit-log state (pre-existing, improved-not-resolved; C2-06). The one new moderate a11y finding (07-16) is a newly exercised flow, not a regression of anything previously working.
- **Performance regressions >10%: none.** The 08-performance-motion verdict is explicit: "nothing measurably regressed." Headline improvements: staged-run CLS 0.0345→0.0001; dashboard nav median 932→420ms. Two new minor CLS findings exist — the analysis-detail footer push (0.0544) and the motion-toggle pop-in (home 0.0005→0.0066, a side-effect of the BL-34 fix; large relatively, trivial absolutely, both far under the 0.1 CWV budget). Apparent fps collapses under 4x throttle were disproved as machine-state noise by control experiments.
- **Claim verification:** 47/48 claimed-done backlog items passed hostile acceptance-criteria verification; the one failure (BL-46 h1) is scheduled as C2-06.

**Verdict: a cycle-2 implementation pass IS warranted, but it is a small, sharply bounded one — there is no crisis left.** Recommended scope:

1. **Implementation (presentation/copy only, no engine, no RBAC):** C2-01 … C2-06 plus the minor polish batch. Highest priority: C2-01 (a governance-surface contradiction a reviewer already acted on) and C2-02 (the core journey last silent step for AT users).
2. **Owner-decision packet (parallel, not code):** BLR-01, BLR-02, BLR-14, BL-35 copy, BLR-11/12 demo seed questions, BLR-09, staged-run duration, pricing seed-dating.
3. **Production-build verification pass (before any perf work):** hero fps/static-layer caching, SSR pageerror, latencies, BL-19.3 outcome message, reCAPTCHA/email.

After cycle 2, a targeted re-verification of the six C2 items and the polish batch suffices; a full 10-reviewer matrix re-run is not justified by the residual risk.