# ARCHITECT UX/UI Audit — Rejected Recommendations, Preserved Disagreements, Deferred Items

Synthesis agent output, 2026-07-29. Companion to `backlog.md` and `business-logic-register.md`.

Reviewer keys: 01 marketing-ux · 02 product-ux · 03 vp-eng-buyer · 04 cto-skeptic · 05 cfo-buyer · 06 vc-category · 07 accessibility · 08 performance-motion · 09 content-ia · 10 adversarial-qa · R research pack.

---

## 1. Rejected recommendations (with reasons)

### REJ-01 — Restyle/remove the bordered eyebrow chips ("GET STARTED", "PILOT", "NEXT STEP")
- **Source:** 01-marketing-ux-12 (severity: subjective, self-declared).
- **Reason:** single reviewer, explicitly flagged as taste; the reviewer themselves noted designers would defend the chip as a section-label device. One reviewer's subjective preference does not drive a restyle.

### REJ-02 — Shorten the sample-analysis staged run to ~3.5–4.5s and remove the progress wobble
- **Source:** 08-performance-motion-02 (moderate, medium).
- **Reason (cycle 1):** conflicts directly with the stakeholder mandate in BL-03, which requires preserving the overlapping asynchronous activity and strictly ordered completion and forbids touching the timing logic. Also contested on the merits: 01 and 07 independently praise the staged run as the site's best asset (07: "the model to copy" — aria-live announcements, reduced-motion bypass, Skip in 58ms). The honesty concern is mitigated: fixed data is labeled twice per view, Skip is instant, reduced-motion bypasses entirely. Preserved as disagreement DIS-01 with an evidence plan; may be revisited in a later cycle with data.

### REJ-03 — Replace the abstract 2.5D hero with a real product-UI screenshot
- **Source:** R-A2 (recurring-pattern: Linear/Snowflake/Datadog/Vercel).
- **Reason:** fashion-pattern evidence only (the research pack itself warns "visual popularity does not prove conversion performance"), directly contradicted by in-audit evidence: the hero measurably communicates the core concept (labeled three-lane absorption diagram with descriptive aria-label — 01), holds 60fps with exemplary pause/reduced-motion discipline (08: "a model of motion hygiene"), and no reviewer of ten filed the hero's concept-communication as a defect. Replacing it would be a broad redesign driven by pattern-following, which this synthesis is instructed to reject. The legitimate kernel (buyers want to verify the product exists) is served by the sample analysis and could later be served by adding a product screenshot *below* the hero — a product-owner call, not a defect fix.

### REJ-04 — Add customer-logo band / testimonials / third-party trust band
- **Source:** R-A7 (recurring-pattern).
- **Reason:** constraint-violating in the product's current state — the constraints forbid fake customers, logos, and testimonials, and no real ones exist to show. The audit found the honesty-without-social-proof posture is working (06: "the rare site where the absence of social proof reads as discipline"). Revisit only when real, consented customer evidence exists.

### REJ-05 — Remove intern capacity-planning features as "pre-pivot residue"
- **Source:** strongest reading of 06-vc-category-02.
- **Reason:** contested by more reviewers than support it. 10 explicitly: "I would push back on any recommendation to remove interns as a resource — interns appear only as a staffing resource, never as an anti-AI comparison." 05, 07, 09, and 04 each independently examined the intern content against the banned-positioning constraint and cleared it as legitimate supervised-capacity math. The defensible kernel of 06's finding — demo *emphasis* (intern rejections front-and-center while promised contractor scenarios are absent) — is handled by BL-28 (remove the unsupported "contractor mixes" claim) and register items BLR-11/12 (contractor template, demo emphasis: product decisions). No capacity-planning capability is removed.

### REJ-06 — "Make the mock LLM return a valid canned interpretation" as a product fix
- **Source:** part of 02-product-ux-04's recommendation.
- **Reason:** per the audit brief's dev-environment rule, "make the LLM work" is not a product defect — the mock provider (`packages/ai/src/llm/deployment.ts:75`, no API key) is environment tooling. The *real* defects extracted from this finding are in scope: BL-12 (pre-validation of empty work items; honest failure copy naming working alternatives). Improving the dev/demo mock is recorded as a dev-tooling suggestion in the register (BLR-13), not a UX backlog item.

### REJ-07 — Treat dev-server latency, hydration pageerrors, and the SSR export error as product defects
- **Sources:** 10-adversarial-qa-06, 08-performance-motion-06, various limitations sections.
- **Reason:** all reporting reviewers themselves attributed these to dev-mode/concurrent-mutation conditions and could not reproduce them in clean runs (10 ran Export ×3 cleanly; 08's outlier vanished across five controlled repeats). Logged as verification tasks (DEF-08), not fixes.

### REJ-08 — Flag "measured on recent work" wording in the sample methodology as dishonest
- **Source:** 01's disagreement-risk note (not filed as a finding by any reviewer).
- **Reason:** zero reviewers filed it; the surrounding frame states "fixed illustrative numbers" twice per view, and 04's hostile inspection cleared the sample's labeling. No change.

### REJ-09 — De-personalize the hero CTA "SEE YOUR ABSORPTION CEILING"
- **Source:** 09-content-ia-16 (partial), contested by 01's note that the double "illustrative" labeling adequately repairs the pronoun.
- **Reason:** two reviewers reach opposite conclusions on a minor copy nuance; the destination is labeled "ILLUSTRATIVE SAMPLE — FIXED DATA" twice. Rejected for cycle 1 as churn without clear benefit; the definitional fixes in BL-08 address the substantive comprehension gap.

### REJ-10 — Marketing SCREAMING_SNAKE rejection codes in the sample methodology
- **Source:** raised and self-dismissed by 09 ("read as deliberate 'shaped like real output' transparency").
- **Reason:** intentional transparency artifact, consistent with brand; in the client app the same codes stay inside Technical details per BL-09. No change on the marketing sample.

### REJ-11 — File the 57%-vs-77% value difference as a factual contradiction
- **Sources considered:** raised as a risk by 05-cfo-11's framing; explicitly disproved by 06 and 10.
- **Reason:** verified different datasets (marketing's fixed 120-engineer sample vs the small demo tenant), each labeled. The genuine defect is the *unit/definition* instability, which is BL-08. No "reconciliation" of the values themselves is wanted — forcing them to match would fabricate consistency.

---

## 2. Preserved disagreements (who disagrees about what, and what would settle it)

### DIS-01 — Sample-analysis staged run: storytelling asset vs 8-second theater  ⭐ load-bearing
- **Positions:** 08 rates the ~8s simulated computation over fixed data a moderate defect (duration + wobble "sits close to the line the product otherwise draws sharply") and wants ~4s with steady fills. 01 and 07 rate the same sequence the site's best proof asset and a model of accessible async UX. The stakeholder mandate (BL-03) invests in the sequence and freezes its timing.
- **Cycle-1 resolution:** restyle per mandate (BL-03), fix the layout bounce (BL-48), keep timing.
- **Evidence that would settle it:** field analytics on the Skip rate and drop-off during the run (if >40–50% of visitors skip or abandon, 08 is right about duration); moderated first-visit tests measuring comprehension of the six stage labels with a shortened vs current run.

### DIS-02 — Intern machinery: incomplete pivot vs legitimate capacity math  ⭐ load-bearing
- **Positions:** 06 (major): intern panels/scenarios in the demo are pre-pivot residue that blurs the marketed category and should be demoted/replaced with contractor content. 10 (explicit pushback): interns are a legitimate staffing resource; removal would be wrong. 05/07/09/04 cleared the content against the banned-positioning constraint but did not endorse its demo prominence. 03 splits the difference ("legitimate staffing options… but they dilute the demo's focus").
- **Cycle-1 resolution:** no removal (REJ-05); unsupported "contractor mixes" copy removed (BL-28); demo emphasis + contractor template escalated to product owner (BLR-11/12).
- **Evidence that would settle it:** product-owner strategy ruling on the wedge; buyer interviews — does intern-heavy demo content confuse buyers arriving from the hybrid human+AI pitch?

### DIS-03 — Manager review-gate: blocker vs working-as-designed with bad copy  ⭐ load-bearing
- **Positions:** 02 rates the manager dead-end a **blocker** (primary persona cannot complete the core journey without out-of-band knowledge). 03 rates it major but praises the hard gate as "the product's spine"; 10 rates the mixed signals minor/low. Sub-question: is copy + naming reviewers enough (cycle-1 BL-01), or does the manager need an in-product "request review" action (a workflow/notification feature — register BLR-10)?
- **Cycle-1 resolution:** BL-01 ships the copy/affordance fixes all sides agree on; the request-review feature and any RBAC change stay product decisions.
- **Evidence that would settle it:** first-session usability test of the manager persona post-BL-01: if managers still stall at step 5 despite honest copy, the workflow feature is needed, not just words.

### DIS-04 — Capacity board under the Settings hub
- **Positions:** 02-13 and 06-06 want Capacity promoted (the marketed hero concept lives under "everything else"); the Settings page documents the consolidation as deliberate IA ("the main navigation stays focused on the planning workflow"), and 02 concedes it is a documented design position.
- **Cycle-1 resolution:** minimal, uncontested fixes only — dashboard ceiling card, analysis-detail ceiling line, active-nav mapping (BL-26). Nav restructure deferred (DEF-01).
- **Evidence that would settle it:** navigation analytics/user tests: how often do pilot users seek the capacity board, and do they find it?

### DIS-05 — Knife-edge deterministic rejections (12.55w vs 12w target with ±6w range)
- **Positions:** 03-14 (subjective, self-flagged): near-threshold rejections invite the "sure to the half-week but not the quarter?" challenge; wants a near-miss band. Deterministic policy on the expected value is defensible and consistent (03 concedes; 04 verified determinism as a core strength).
- **Resolution:** engine policy — register BLR-09, product-owner decision. Any near-miss *labeling* would be presentation, but even that changes decision semantics, so it waits for the owner.
- **Evidence that would settle it:** product-owner ruling; CFO/VP user feedback on whether binary rejection at the expected value matches how they commit.

### DIS-06 — Pricing staleness warning: honesty feature vs trained-to-ignore noise
- **Positions:** 06 leans "honest signal, keep" (flags only the demo seed's permanence); 02/03/05/09 flag triplication, the raw ISO timestamp, and the dead-end retry as trust-eroding.
- **Cycle-1 resolution:** both positions are honored — the mechanism is preserved, the presentation is consolidated and made honest about outcomes, and the demo seed starts fresh (BL-19).
- **Evidence that would settle it:** none needed post-fix; re-audit the warning's presence/utility in the next cycle.

### DIS-07 — "Recomputes instantly" copy vs 3.5s observed recompute
- **Positions:** 08 flags the claim/behavior gap but holds at moderate because dev-mode inflates latency; a content-honesty reviewer would rate it major.
- **Cycle-1 resolution:** soften the copy now (BL-47 — safe under the honesty constraint either way); measure on a production build (DEF-08). If production is genuinely sub-second, the stronger word may return.

### DIS-08 — Mobile nav severity (major vs moderate)
- **Positions:** 01 rates the missing mobile nav major (inner pages become dead-ends); 07 rates it moderate (footer path exists — not a strict WCAG failure).
- **Resolution:** same fix regardless (BL-14, P1). Severity dispute noted, not blocking.

### DIS-09 — Are raw IDs/codes auditability or noise?
- **Positions:** 09's own disagreement note: a technical reviewer may argue `ai_heavy@1` and rejection codes build trust with engineers. All six reviewers who touched it agree on the compromise actually adopted: human names on decision surfaces, raw IDs preserved inside Technical details, exports' machine-readable section, and audit payloads (BL-09/BL-10 implement exactly this split). Recorded because the *boundary* (which surfaces count as "decision surfaces") may need adjustment with user feedback.

### DIS-10 — Export inline-markdown severity
- **Positions:** 02 concedes some may consider inline markdown acceptable for an MVP; 03/05 judge it against the product's own "brief a CFO can sign" framing and rate it major.
- **Resolution:** the marketing promise sets the bar the product chose for itself — BL-05/06 proceed. Noted so a future scope cut doesn't silently accept the MVP reading.

---

## 3. Deferred — needs real users, production verification, or product-owner decision

| # | Item | Source | Why deferred | What unblocks it |
|---|---|---|---|---|
| DEF-01 | Promote Capacity/absorption ceiling into primary nav (or a "Planning" nav group) | 02-13, 06-06 | Documented deliberate IA; disputed (DIS-04) | Nav analytics / user tests after BL-26 |
| DEF-02 | Reseed demo at marketing-story scale (120 engineers) or ship a second org-scale dataset | 03-11, 06-10 | Subjective-rated; real cost; small-verifiable-numbers argued as a trust feature | Product-owner call + buyer feedback (also BLR-12) |
| DEF-03 | Contractor scenario template in the engine | 05-14, 06-02 | Engine/product capability, not UX | Product decision (BLR-11); BL-28 removes the claim meanwhile |
| DEF-04 | PDF export | 03-01 rec | 03's own guidance: "Add PDF only when the brief itself is right" | Ship BL-05 first |
| DEF-05 | Static mobile hero diagram (three-lane SVG) | 01-10 | Minor, single reviewer, new design work | Design capacity; mobile-comprehension evidence |
| DEF-06 | Hero canvas offscreen-layer caching / perf work | 08-01 | 39fps only under 4x throttle on a dev build | Production-build measurement <50fps at 4x |
| DEF-07 | Dashboard data-fetch optimization (932ms median) | 08-05 | Dev-mode inflation; relative signal only | Production profiling |
| DEF-08 | Production verification pass: recompute latency, SSR export error, blank post-generate page, warm-load outliers, hero fps | 08-04/06, 10-06, 04-06 | Dev/concurrency confounds documented by the reviewers themselves | One clean production build + single-session re-test |
| DEF-09 | Publish a standalone public methodology page generated from `docs/cost-model.md` | 04-04, R-A8 | Right direction, but the static doc's numbers already drifted from the demo — needs a generated, versioned artifact | Eng work to generate from the engine; BL-22 covers the CTA meanwhile |
| DEF-10 | Published pricing / pricing indicators on marketing | R-A5 (NN/g S12: pricing rated 29% more important than availability) | Business/pricing decision, not a defect fix | Product-owner/GTM decision |
| DEF-11 | Self-serve trial or sandbox CTA alongside the demo form | R-A6 | No trial product exists; claiming one would violate the no-unsupported-claims constraint | Product capability first |
| DEF-12 | Confidence displayed as defined categorical bands with recommended actions (beyond BL-11 labeling) | R-D3 (PAIR S26), 05-07 | Changes decision semantics of an engine output's presentation; needs owner + user validation | Product decision after BL-11 |
| DEF-13 | "Request review" action / reviewer notification workflow for managers | 02-01, 03-04 recs | New workflow feature touching roles/notifications (DIS-03) | Product decision (BLR-10); usability evidence post-BL-01 |
| DEF-14 | Undo/history, side-by-side scenario comparison, plan annotations | R-D2 (NN/g S14) | Real feature work; no reviewer filed absence as a defect this cycle | Product roadmap |
| DEF-15 | Budget-headroom markers on scenario range bars | 05-02/05-08 (partial) | Depends on BL-21 shipping budget visibility first; range-bar design work | Cycle 2, after BL-21 |

---

## 4. Constraint-compliance note

All ten reviewers independently checked for and found **none** of the prohibited content (intern-vs-AI positioning, agency-first positioning, mocked Slack claims, unsupported integrations, fake customers/logos/testimonials, invented usage metrics, unverified accuracy claims). The one borderline instance — "/product promises contractor mixes the product does not generate" (05-14, 06-02) — is resolved by BL-28 in the direction of removing the claim, never of faking the capability. Nothing in the backlog adds prohibited content; no backlog item alters the deterministic planning logic, the absorption-ceiling concept, the honest labeling of illustrative data, or the review-gate/auditability design — several items exist specifically to make those strengths more visible (BL-04, BL-08, BL-10, BL-16).
