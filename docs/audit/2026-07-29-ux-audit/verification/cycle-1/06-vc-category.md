# 06 — VC / Category Reviewer — Verification Cycle 1

**Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.**

Persona: seed/Series-A investor re-running product diligence on ARCHITECT (hybrid human + AI capacity planning) after the implementation pass. Baseline: `docs/audit/2026-07-29-ux-audit/reviews/06-vc-category.md`.

---

## Method

All observations were made against the running applications via Playwright (headless Chromium, 1440x900, light mode). Evidence screenshots saved to `docs/audit/2026-07-29-ux-audit/evidence/after/` (prefix `06-vc-category--after-`). Scripts prefixed `06vc-v` in the audit scratchpad; text dumps in `06vc-vout/`. Repo source was read only to confirm what the UI showed, cited as `file:line`. I did not read implementation notes, other reviewers' reports, or synthesis files.

- **Marketing (localhost:3001):** re-captured all six routes; re-ran the interactive sample analysis to a settled final state; clicked the hero "VIEW METHODOLOGY" CTA from the homepage and verified where it lands; expanded the methodology accordion.
- **Client (localhost:3000):** manager (`manager@acme.test`) — dashboard, context, capacity, analyses list, both seeded demo analyses (`Demo: deliver the client portal program…` and the new deadline-bound `Demo: ship the client portal rebuild in 16 weeks`), a fresh what-if recompute (reviewer capacity ×0.5), export gate on the unapproved result, export on the approved deadline demo, downloaded the exported `.md` from Reports. Admin (`admin@acme.test`) — audit log (with row expansion), usage, integrations.
- **Console/network:** captured on every visit. Across all seven runs: only React DevTools info messages; **zero** page errors; **zero** failed requests.
- Both apps are dev servers; first-hit compile latency was excluded from judgment. The demo database is being mutated concurrently by other audit sessions (many identically-titled analyses from other agents); counts are as-observed at capture time.

---

## Disposition of prior findings

### 06-vc-category-01 — Signature metric had no stable unit/definition (1.4x → 57% → 77%) — **RESOLVED**
- **Fresh evidence:** The homepage now leads the "How it works" card with the exact claim **"Review capacity supports 57% of proposed AI output — 320 review h/wk sustained vs 560 needed"** followed by a one-line definition: **"The absorption ceiling is the share of proposed AI output your review capacity can sustain."** The 1.4x survives only as a labeled secondary stat: **"1.4x — VS. CURRENT MERGED OUTPUT"** (`06-vc-category--after-marketing-home.png`; `apps/marketing/src/app/page.tsx:121-122`). The sample analysis result uses the identical formulation and the identical definition sentence (`06vc-vout/sample-final.txt`; `06-vc-category--after-sample-final.png`). The client capacity board now reads **"AI absorption ceiling — Supports 77% of proposed AI output — 3.2 review h/wk sustained vs 4.15 needed"** with the *same* definition sentence (`06-vc-category--after-capacity.png`; the sentence is literally duplicated in `apps/marketing/src/lib/sample-analysis.ts:84` and `apps/client/src/app/planning/capacity/capacity-sections.tsx:282`). The dashboard and every analysis detail repeat the same "supports N% … X sustained vs Y needed" pattern. The former "+1.0 vs 0.95" rounding drift on the capacity board is gone (now "+0.95 hrs/wk", matching the prose).
- **Judgment:** One canonical expression (percent of proposed AI output, with the sustaining/needed arithmetic inline), one definition sentence reused verbatim across marketing and product, and the multiplier explicitly labeled with its different denominator. This is exactly what the finding asked for.

### 06-vc-category-02 — Intern machinery prominent in-product; promised contractor scenario absent from demo — **IMPROVED**
- **Fresh evidence (fixed):** `/product` no longer promises contractor mixes — step 03 now reads "Engineer-heavy, AI-heavy, and hybrid mixes are ranked" (`06vc-vout/mkt-product.txt`), so the marketing promise and the product demo no longer directly contradict. The demo now includes a second, deadline-bound analysis, "Demo: ship the client portal rebuild in 16 weeks" (seeded from `packages/contracts/fixtures/demo-deadline-backlog.json`; loaded last so it is what a manager lands on first — `apps/client/src/app/dashboard/demo-data.ts:45-61`). Its story is the marketed one: AI-heavy full-scope **rejected on DEADLINE_EXCEEDED** ("Expected duration 16.3 weeks exceeds the 16-week deadline") with the reviewer-bound explanation, hybrid and engineer-led mixes fitting (`06-vc-category--after-demo-deadline.png`). The base demo's recommendation is **"Balanced hybrid — 70% scope"** (`06-vc-category--after-demo-base.png`). The deadline/hybrid story now fronts the demo.
- **Fresh evidence (remaining):** Both demo analyses still auto-generate two rejected "Intern pod (2) with mentor and structured review" scenarios (`TOO_MANY_INTERNS` / `MENTOR_CAPACITY_EXCEEDED`), now relegated to the bottom "Plans needing adjustment" section. The capacity board subtitle is still "See utilization, bottlenecks, **intern support**, and reviewer load" with the full "Intern planning" panel (`apps/client/src/app/planning/capacity/page.tsx:55`); Settings still says "supported intern range" (`apps/client/src/app/settings/hub-links.ts:82`); the context still lists "Interns (planned) — 2× intern (junior)". The engine now has a real `contractor_boost` template, but it requires a contractor resource profile (`packages/core/src/plan/scenario.ts:344-348`) and the demo tenant has none — so the marketing sample's "Contractor boost" scenario (still featured, still FEASIBLE on `/sample-analysis`) remains unreproducible in the product demo.
- **Judgment:** The demo-path contradiction at the moment of buyer verification is largely fixed; what remains is vocabulary residue plus a demo seed that cannot show the one scenario type the sample showcases. Residual severity: moderate.

### 06-vc-category-03 — What-if versions did not display their overrides — **RESOLVED**
- **Fresh evidence:** I recomputed the deadline demo with reviewer capacity ×0.5. The new version (`/planning/analyses/cms5y63be003bsfuk9va36pij`, created in ~6s wall-clock on a loaded dev server) opens with a banner: **"Recomputed version — derived from \"Demo: ship the client portal rebuild in 16 weeks\" with overrides: Reviewer capacity ×0.5."** — and the parent title is a working link to the parent analysis (`06-vc-category--after-recompute-result.png`; `apps/client/src/app/planning/analyses/[id]/page.tsx:229-238`). The analyses list badges every derived version: "RECOMPUTED — Reviewer capacity ×1.5", "RECOMPUTED — No overrides" (`06-vc-category--after-analyses.png`). The exported report carries a version line: **"Version: original analysis (no recompute overrides)"** (`06vc-vout/cli-latest-report.md`). The recompute itself remained deterministic and directionally correct: halving reviewer capacity roughly doubled the reviewer-bound engineer-led duration (11.58w expected → 22.77w) and flipped the 16-week-deadline analysis to "No viable plan" — honestly labeled "Overall confidence 0.20 (Insufficient) — Fixed low value — no viable plan to take confidence from."

### 06-vc-category-04 — Audit-facing surfaces leaked raw internal IDs — **RESOLVED** (minor residue, see new finding V1)
- **Fresh evidence:** Audit log rows now read e.g. "Analysis recomputed — **Morgan Manager (manager@acme.test)** — Analysis: Demo: ship the client portal rebuild in 16 weeks — 858e94ab2b65", and review-decision rows expand to "Approved — reason code: capacity_confirmed" with rationale (`06-vc-category--after-audit-log.png`, `--after-audit-log-expanded.png`). My own recompute (6:33 AM) and export (6:34 AM) appeared in real time. The Reports page RECOMMENDATION column now shows option names ("AI-heavy", "Balanced hybrid", "Engineer-led") and EXPORTED BY shows full names (`06-vc-category--after-reports.png`). The exported report header names the recommendation ("Engineer-led — 70% scope") and confines the raw ID to a labeled provenance field ("Analysis: created Jul 29, 2026 (id `cms5tx36x…`)") (`06vc-vout/cli-latest-report.md`).
- **Residue:** the company-seed audit row still shows a raw CUID target (`company — seeded … cms5tu2ac0000sfe03a19u8ja`), and "Report exported" rows carry the generic target "Exported report" without naming the analysis. Filed as new minor finding 06-vc-verify-V1.

### 06-vc-category-05 — Conflicting confidence numbers; numeric presentation drift — **RESOLVED**
- **Fresh evidence:** Analysis detail now explains the two measures in one line: **"Overall confidence 0.77 (Moderate) — Blend: 40% × inputs completeness (1.00) + 60% × plan confidence of the recommended option (0.61)"** with the band thresholds printed beneath (`06-vc-category--after-demo-deadline.png`). The exported report uses the same labeled blend ("Overall confidence: 0.77 (Moderate) — blends inputs completeness (1.00, weighted 40%) with the recommended option's plan confidence (0.61, weighted 60%)") and each scenario carries "Plan confidence 0.61 (Low)" — the numbers no longer appear to disagree because each is named and derivable (`06vc-vout/cli-latest-report.md`). Currency is formatted everywhere I looked ($26,683; $36,215; $85,611). The capacity-board stat and prose now agree ("+0.95 hrs/wk" both places).

### 06-vc-category-06 — Ceiling buried under the Settings hub — **RESOLVED**
- **Fresh evidence:** The dashboard now has an **"ABSORPTION CEILING"** card — "Review capacity supports 77% of proposed AI output — 3.2 review h/wk sustained vs 4.15 needed — Open capacity board" (`06-vc-category--after-client-dashboard.png`). Every analysis detail carries a "PLANNING CONSTRAINTS" line using the term: "Absorption ceiling: review capacity supports 77% of proposed AI output … Open capacity board". The vocabulary bridge from the homepage CTA ("SEE YOUR ABSORPTION CEILING") to the product now exists on the first screen after login. The capacity board itself still lives under Settings, but with the dashboard card and per-analysis links the concept is no longer filed under "everything else."

### 06-vc-category-07 — "VIEW METHODOLOGY" CTA linked to the product overview — **RESOLVED**
- **Fresh evidence:** The CTA now links to `/sample-analysis#methodology` (link map: `VIEW METHODOLOGY -> /sample-analysis#methodology`). Clicking it from the homepage lands on the sample with the methodology `<details>` element **auto-opened and scrolled into view** (element top at ~96px from viewport top; full 320-vs-560 arithmetic and O–E–P scenario detail visible without further interaction) (`06-vc-category--after-methodology-anchor.png`; `06vc-vout/methodology-anchor.txt`).

### 06-vc-category-08 — Demo greeted every login with "Pricing update overdue" — **RESOLVED**
- **Fresh evidence:** Analysis pages now show "Pricing — **Pricing current** — Model pricing was updated Jul 27, 2026" (`06-vc-category--after-demo-deadline.png`), and the dashboard has no pricing warning banner (`06-vc-category--after-client-dashboard.png`). The staleness mechanism is retained (the label states the snapshot date) but the demo no longer sits permanently in a warning state.

### 06-vc-category-09 — 32-line wall of identical assumptions — **RESOLVED**
- **Fresh evidence:** The assumptions ledger now groups: **"AI cost for 32 work items: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9. (expand for per-item detail)"** — one row, expandable to the per-item list (`06vc-vout/cli-demo-base.txt` lines 53-86; my script's expansion shows the detail renders on demand). A terms glossary defines retry factor, model reliability, k, and "30k/15k". The exported report's Assumptions section is three differentiated lines, not 32 identical ones (`06vc-vout/cli-latest-report.md`).

### 06-vc-category-10 — Scale whiplash between marketed scenario and demo tenant — **UNCHANGED** (subjective)
- **Fresh evidence:** Marketing still models 120 engineers / 54 epics / 320 review h/wk / $3.4M–$5.6M plans; the demo tenant is still 6 role rows, 3.2 review h/wk, 1 AI packet/wk, plans $10k–$167k (`06-vc-category--after-capacity.png`, `--after-demo-base.png`). No larger demo seed appeared. As before, I note small verifiable numbers are arguably a trust feature; this remains subjective and low priority.

**Disposition summary: 8 resolved, 1 improved, 1 unchanged, 0 regressed.**

---

## New findings

### 06-vc-verify-V1 — Audit-log residue: seed event shows a raw CUID target; export rows don't name their analysis
- **Severity:** minor · **Confidence:** high · **App:** client
- **OBSERVED:** In the admin audit log, the bottom row reads "company — seeded — Ada Admin (admin@acme.test) — `cms5tu2ac0000sfe03a19u8ja`" (raw target, lowercase dev-style event label), and every "Report exported" row's target is the generic string "Exported report" rather than the analysis or report it belongs to (`06-vc-category--after-audit-log.png`).
- **INTERPRETATION:** Cosmetic residue of the (now fixed) identity-resolution work; an auditor tracing a specific export still has to correlate by timestamp. Two label fixes away from clean.

### 06-vc-verify-V2 — Assumptions ledger vs terms glossary mismatch on non-AI-recommended analyses
- **Severity:** minor · **Confidence:** medium · **App:** client
- **OBSERVED:** On the deadline demo (recommendation: Engineer-led — 70% scope), the Assumptions section lists only Rework probability and Coordination overhead — no AI-cost assumption row — yet the terms glossary directly beneath still explains "retry factor", "model reliability", and "30k / 15k — thousands of tokens", i.e. terms that appear nowhere above it on that page (`06vc-vout/cli-demo-deadline.txt` lines 47-55). The same analysis's ranked options include three AI-using plans whose cost assumptions are therefore not in its ledger or its exported report (`06vc-vout/cli-latest-report.md` Assumptions section).
- **INTERPRETATION:** Probably a deliberate scoping of the ledger to the recommended plan, but the glossary contradicts the visible content, and a CFO comparing the AI-heavy row in the ranked table can't find its token assumptions in the same artifact. Low stakes; worth a conditional render and a per-option assumptions note.

No prohibited content appeared anywhere: still no fake logos/testimonials/metrics, no intern-vs-AI or agency positioning, integrations still honestly scoped (Jira "Available today", GitHub/AI-tool usage "Roadmap"), illustrative data still labeled twice per page, and the exported report still carries "Decision support only. Not an automated hiring or employment decision."

---

## Facade re-test (investor's "is it real" check) — passes again, stronger

- **Recompute:** reviewer capacity ×0.5 on the deadline demo produced a new version in ~6s with reviewer-bound durations ~doubled (11.58w → 22.77w) and the 16-week plan correctly collapsing to "No viable plan" — deterministic, directionally exact, and now with visible lineage.
- **Review gate:** export on the fresh unapproved version is blocked with role-aware copy: "Export blocked pending review — A reviewer or admin must approve this analysis before the report can be exported. Your role cannot record that decision…" (`06-vc-category--after-export-gate.png` / `06vc-vout/cli-export-gate.txt`).
- **Export:** on the approved parent, export succeeds, offers the `.md` inline, files it in Reports, and logs it — my 6:33 AM recompute and 6:34 AM export both appeared in the append-only audit log with my resolved identity and payload hashes.
- **Report artifact:** named recommendation, labeled confidence blend, ranked-options table, grouped assumptions, sensitivity flip points, review decision history with reason code — this is now a brief I would actually put in front of a finance partner.

## Narrative consistency (marketing ↔ product ↔ /safety)

The funnel now tells one story: "AI ships faster than you can absorb" → 57% / 320-vs-560 with the definition sentence (homepage) → identical claim and sentence on the sample → same sentence and framing on the dashboard card, capacity board, and every analysis's constraints line. `/safety`'s claims (visible assumptions, deterministic recompute, audit logging, report traceability) each correspond to observed product behavior. The one soft spot is §02's residue: the product's supervised-capacity vocabulary (interns/mentors) is a register the marketing never introduces.

## Diligence verdict

This would now survive seed/Series-A product diligence with the story intact. In the first pass, the flagship number was the least traceable number in the funnel and the demo contradicted the wedge at the verification moment; both defects are gone, and the "real product, not facade" evidence chain is unchanged and strong. **The single weakest remaining diligence surface is the demo tenant's capacity/staffing configuration:** intern-era machinery (Intern planning panel, "intern support" copy, two intern-pod rejections in every demo analysis) still fronts supervised-capacity planning while the demo cannot produce the contractor scenario the marketing sample showcases — a diligence-minded buyer who tries to reproduce "Contractor boost" in-product still can't, and the residual intern vocabulary reads as pivot debt. Second weakest (subjective): the 100x scale gap between the marketed 120-engineer scenario and the 6-role demo tenant.

## Journeys re-tested

1. Marketing: all six routes; sample run to settled final state; homepage VIEW METHODOLOGY click-through; methodology accordion.
2. Client (manager): login → dashboard → context/capacity/analyses/reports/settings sweep.
3. Client (manager): both seeded demo analyses opened with all cards expanded; deadline-bound demo verified.
4. Client (manager): what-if recompute (reviewer ×0.5) → provenance banner + parent link verified → export blocked on unapproved version → export succeeded on approved version → `.md` downloaded from Reports and read in full.
5. Client (admin): audit log (with expansion), usage metering, integrations.

## Limitations

- Single simulated persona; all "buyer/investor would…" statements are judgment, not user data.
- Concurrent audit sessions were mutating the tenant throughout (14 pending reviews, 20+ analyses, "CFO verification" rows from another agent); counts and the dashboard hero card reflect that shared state, not a fresh demo experience.
- I could not exercise "Load demo project" from an empty state (the tenant was already seeded); the two-analysis demo seed and its ordering were confirmed from observed data plus `apps/client/src/app/dashboard/demo-data.ts`, not by clicking the button.
- I did not re-test the reviewer approval flow, request-demo submission, dark mode, or mobile viewports this cycle (covered in my first pass and by other roles); marketing sample was verified in light mode only.
- The LLM layer again ran on the mock provider (usage: $0, 0 successful / 6 failed calls); production LLM behavior remains unevaluated.
- JSON export format was not downloaded this cycle (markdown only).
