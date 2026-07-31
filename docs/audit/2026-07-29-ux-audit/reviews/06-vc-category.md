# 06 — VC / Category Reviewer

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Persona: seed/Series-A investor doing product diligence on ARCHITECT (hybrid human + AI capacity planning). Focus: category clarity, differentiation, venture-scale potential, product credibility (real vs facade), and narrative consistency between marketing promise and in-product reality.

---

## Method

All observations were made against the running applications via Playwright (headless Chromium, 1440x900, light mode), grounded in screenshots saved to `docs/audit/2026-07-29-ux-audit/evidence/before/` (prefix `06-vc-category--`). Repo source was read only as supporting evidence and is cited as `file:line`.

- **Marketing site (localhost:3001):** warmed and captured all six routes (`/`, `/product`, `/sample-analysis`, `/request-demo`, `/safety`, `/legal`); ran the interactive sample analysis to completion, expanded the "Methodology, assumptions, and full scenario detail" accordion; filled and submitted the request-demo form with clearly-marked test data and watched the network exchange.
- **Client app (localhost:3000):** logged in as `manager@acme.test` (demo data already seeded by prior sessions, so the dashboard "Load demo project" action was not shown); swept `/dashboard`, `/planning/*` (context, capacity, analyses, integrations, reviews, reports, usage), `/audit-log`, `/settings`, `/settings/team`, `/account`, `/legal`; opened an analysis detail; ran a what-if recompute (reviewer capacity multiplier 0.5); attempted export on a pending-review analysis (blocked) and on an approved analysis (succeeded); created a brand-new analysis from the intake's sample fill; logged in as `admin@acme.test` to view the audit log, integrations, and usage metering.
- **Console/network:** captured for every route. Only React DevTools info messages appeared; zero page errors; the only failed requests were an intentionally-aborted POST from the review-gated export and one canceled RSC prefetch (`ERR_ABORTED`), neither a real failure.
- Both apps are Next.js dev servers under heavy concurrent load from parallel audit agents; first-visit compile latency and mid-audit slowness (one 65s `/login` response) were treated as environmental, not product findings.

---

## Investor summary (verdict rationale)

**Category clarity: strong.** After the homepage alone I can state the category in one sentence — the site does it for me: "Capacity planning for hybrid human + AI engineering teams" (`06-vc-category--marketing-home.png`). The wedge is sharper than the category: the *absorption ceiling* — how much AI-agent output your senior review capacity can actually merge — is a specific, computable, falsifiable claim no spreadsheet, BI dashboard, engineering-intelligence tool (measurement, not decisions), or code copilot (which generates the very output that needs review) currently makes. "AI ships faster than you can absorb" is a genuinely good category-defining line. The site never explicitly names the alternatives it displaces, so the differentiation is implicit ("math a CFO can sign" gestures at spreadsheets), but the concept itself does the work.

**Venture-scale potential: credible, with honest scaffolding.** The expansion story is visible and real in the product: measured review capacity from PR data and real agent spend (explicitly labeled "Roadmap" on the homepage — not faked), a calibration flywheel (log actuals → engine labels which assumptions are calibrated), review gates and an append-only audit trail that point toward a system-of-record for hybrid-workforce staffing decisions. The engine already generalizes across labor types with supervision constraints (engineers, contractors, agents, interns, mentors) — mechanically good for expansion, though it currently leaks pre-pivot vocabulary (finding 02).

**Credibility: this is a real product, not a facade — the single strongest diligence result.** Evidence chain: a deterministic planning engine with tests (`packages/core/src/plan/`, ~3,650 lines; `capacity.ts:70-77` defines the absorption ceiling with no LLM in the path); a what-if recompute that produced a new analysis version in ~2s on a loaded dev server and doubled every scenario duration when I halved reviewer capacity (32.7w → 64.8w expected — directionally exactly right for a reviewer-bound plan); export **blocked** with "Human review is required and unresolved" on a pending-review analysis and succeeding on an approved one; an append-only audit log with payload hashes where my own `plan.recomputed` action appeared (`06-vc-category--admin-audit-log.png`); real RBAC (manager denied audit log/usage/integrations; admin sees them); real usage metering with allowance/hard-cap/rate-limit; a Jira integration that exists in code (`packages/integrations/src/jira/`) and matches the marketing claim exactly. The request-demo form is production-grade (honeypot, rate limits, fail-closed reCAPTCHA — `apps/marketing/src/app/api/demo-request/route.ts:158-201`).

**Honesty without social proof: it works.** No fake logos, testimonials, customer counts, or invented metrics anywhere. "ILLUSTRATIVE SAMPLE — FIXED DATA" is labeled at top *and* bottom of the sample; the product surfaces stale pricing and uncalibrated defaults instead of hiding them. Trust is earned through the interactive sample + methodology drilldown (320 vs 560 review h/wk arithmetic that actually reconciles to the shown 57%) rather than borrowed. This is the rare site where the absence of social proof reads as discipline, not absence of customers.

**The gaps are narrative, not structural.** The flagship metric changes units three times across the funnel (1.4x → 57% → 77%) and "1.4x" is never defined; the product demo pushes intern scenarios the marketing never mentions while omitting the contractor scenarios marketing promises; and the audit-facing surfaces (report, audit log) leak raw internal IDs. All fixable; none suggest fakery.

---

## Findings

### 06-vc-category-01 — The signature metric has no stable unit or definition across the funnel ("1.4x" → "57%" → "77%")
- **Severity:** major · **Confidence:** high · **App:** both
- **Affected user task:** buyer evaluating the core claim ("see your absorption ceiling") from homepage → sample → product.
- **OBSERVED:** Homepage hero stat block: "1.4x ABSORPTION CEILING" and headline "Review capacity caps agent output at 1.4x — plan for the ceiling" (`06-vc-category--marketing-home.png`). Nothing on the homepage defines what 1.4x is a multiple *of*. The sample analysis result states the same concept as a percentage: "Review capacity supports 57% of the proposed AI-heavy plan" (`06-vc-category--sample-run-final.png`); its methodology accordion explains 320 vs 560 review h/wk (= 57%) but never mentions 1.4x (`06-vc-category--sample-methodology-open.png`). The client app's capacity board uses a third framing: "AI absorption ceiling — Supports 77% of proposed AI output" (`06-vc-category--planning-capacity.png`). Source shows 1.4x is defined against a *different* denominator: `apps/marketing/src/lib/sample-analysis.ts:71` names the field `ceilingVsCurrentOutput`.
- **INTERPRETATION:** The values are not contradictory (57% is vs the AI-heavy plan's demand; 77% is a different, smaller demo dataset; 1.4x is vs current merged output), but the buyer is never told the denominators, and the one number the homepage leads with is the only one that appears nowhere else and is never derivable from anything shown. For a product whose whole pitch is "every number traces back to its assumptions," the flagship number is the least traceable number in the funnel. A diligence-minded buyer (or investor) who tries to reconcile 1.4x with 320/560 gets 1.75x and concludes the marketing number is loose.
- **Recommendation:** Pick one canonical expression of the ceiling (the multiplier or the percentage), define it in one clause at first use on the homepage ("1.4x current merged output, set by 320 senior review h/wk"), and use the identical formulation on the sample result and the in-product capacity board.

### 06-vc-category-02 — Pre-pivot "intern" machinery is prominent in-product while marketing promises contractors; the flagship demo generates no contractor scenario
- **Severity:** major · **Confidence:** high · **App:** both
- **Affected user task:** buyer verifying that the product delivers the marketed hybrid-planning story; investor assessing pivot completeness.
- **OBSERVED:** `/product` promises "Engineer-heavy, AI-heavy, hybrid, and contractor mixes are ranked" (`06-vc-category--marketing-product.png`); the marketing sample includes a "Contractor boost" scenario. Interns are never mentioned anywhere on the marketing site. In the client app, however: the capacity board's subtitle is "See utilization, bottlenecks, intern support, and reviewer load" with a full "Intern planning" panel (recommended intern range, mentor hours, "Intern-suitable work available: 704.0 hrs/wk") (`06-vc-category--planning-capacity.png`); the seeded context contains "Interns (planned) - 2x intern (junior)" (`06-vc-category--planning-context.png`); the flagship demo analysis auto-generates two "Intern pod (2) with mentor and structured review" scenarios rejected with `TOO_MANY_INTERNS` / `MENTOR_CAPACITY_EXCEEDED` (`06-vc-category--analysis-detail-expanded.png`), and generates **no contractor scenario at all**. Settings copy also says "supported intern range" (`06-vc-category--settings.png`). Engine internals carry the same vocabulary (`packages/core/src/plan/capacity.ts:2-3` "intern suitability, and the supported-intern range").
- **INTERPRETATION:** This is residue of the abandoned intern-vs-AI positioning living on in the product's most visible surfaces. It is not the banned *positioning* (no intern-vs-AI comparison is made), but it blurs the category the marketing sharply defines: a buyer arriving from "humans + AI agents + contractors" finds a product whose demo's most elaborate rejection story is about intern pods and mentor hours, and cannot produce the contractor comparison the site promised. For an investor this reads as an incomplete pivot — the demo path contradicts the wedge at the exact moment the buyer checks it.
- **Recommendation:** In the demo tenant and scenario generator, replace or de-emphasize intern scenarios in favor of a contractor scenario (matching the marketing sample's "Contractor boost"); demote the "Intern planning" panel to a generic "supervised-capacity planning" section or behind configuration; align capacity-board copy with the marketed labor mix.

### 06-vc-category-03 — What-if versions do not display the overrides that created them
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected user task:** "Defend the plan" — the marketed core loop ("recompute what-ifs instantly… every assumption and its flip point").
- **OBSERVED:** From analysis `cms5nx7ih…` I set "REVIEWER CAPACITY MULTIPLIER" to 0.5 and clicked RECOMPUTE (`06-vc-category--recompute-filled.png`). A new version was created at a new URL in ~2.1s with all durations correctly ~doubled (expected 32.73w → 64.83w) (`06-vc-category--recompute-result.png`). But the new analysis page contains no mention of the 0.5 override anywhere — its assumptions list is textually identical to the parent's, the title is identical ("Demo: deliver the client portal program…"), and there is no visible link to the parent version. The audit log records the event only as `plan.recomputed` + payload hash (`06-vc-category--admin-audit-log.png`). The analyses list now shows multiple identically-titled rows distinguishable only by timestamp (`06-vc-category--planning-analyses.png`).
- **INTERPRETATION:** The computation honors the override; the provenance story does not. A CFO looking at two identical-titled analyses with different answers cannot tell which assumptions differ — precisely the failure mode this product exists to prevent. This undercuts the strongest differentiator at its proof moment.
- **Recommendation:** Stamp each recomputed version with its override set ("Derived from [parent] with reviewer capacity x0.5") in the header and in the assumptions block, and carry it into the exported report.

### 06-vc-category-04 — Audit-facing surfaces leak raw internal IDs instead of human-readable identity
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected user task:** auditing decisions; presenting a brief a CFO can sign.
- **OBSERVED:** Audit log rows show `Actor: cms5ilib`, `Target: cms5o4ef` (`06-vc-category--admin-audit-log.png`). The Reports page's "RECOMMENDATION" column shows `cms5lp9ym0003sfeo2bdlqs56` for every row (`06-vc-category--planning-reports.png`). The exported report opens with "Recommendation ID: cms5lp9ym0003sfeo2bdlqs56" (`06-vc-category--export-report-inline.png`).
- **INTERPRETATION:** The audit substrate is real (append-only, hashed), but audit *value* requires answering "who did what": an auditor cannot map `cms5ilib` to Morgan the manager without database access. The Reports column is worse — a CUID where the recommendation name ("balanced_hybrid") should be. These are exactly the surfaces the marketing calls "audit-ready," so raw IDs here cost disproportionate credibility.
- **Recommendation:** Resolve actor IDs to name/email in the audit log UI, show the recommended-option name in the Reports column, and keep the raw IDs as secondary detail.

### 06-vc-category-05 — Conflicting confidence numbers within the same artifact; small numeric presentation drift
- **Severity:** moderate · **Confidence:** medium · **App:** client
- **Affected user task:** trusting the numbers in the decision brief.
- **OBSERVED:** The exported report states "Confidence: 0.727" in its header and "confidence 0.545" in its Explanation paragraph, with no explanation of the difference (`06-vc-category--export-report-inline.png`). The analyses list shows "Confidence 0.75 (Moderate)" for an analysis whose every scenario card shows 0.58–0.59 (Low) (`06-vc-category--planning-analyses.png`, `06-vc-category--analysis-detail-expanded.png`). On the capacity board, the stat card says "DEMAND OVER CAPACITY +1.0 hrs/wk" while the prose one line below says "demand exceeds capacity by 0.95 h/wk" (`06-vc-category--planning-capacity.png`). The exported report prints "$36215.14" unformatted.
- **INTERPRETATION:** Analysis-level vs scenario-level confidence are presumably different measures, but nothing labels them, so within one signed artifact the product appears to disagree with itself — a small thing that lands hard in a CFO review. The +1.0/0.95 rounding drift on adjacent lines is the same genus.
- **Recommendation:** Label the two confidence measures distinctly (e.g., "analysis confidence" vs "scenario confidence") or show only one in the report; render identical precision for the same quantity on the same surface; format currency.

### 06-vc-category-06 — The marketed hero promise ("see your absorption ceiling") is buried in-product under the Settings hub
- **Severity:** moderate · **Confidence:** medium · **App:** client
- **Affected user task:** buyer/pilot user looking for the wedge concept after logging in.
- **OBSERVED:** The phrase "absorption ceiling" appears in-product only on `/planning/capacity` ("AI absorption ceiling"), a page reached via the Settings hub — the top nav highlights "Settings" while viewing it (`06-vc-category--planning-capacity.png`). The dashboard shows workflow progress, pending reviews, and export counts but no ceiling number (`06-vc-category--client-dashboard.png`). Analysis detail pages name the binding constraint ("Review capacity at 96%… reviewer capacity") but never use the term "absorption ceiling" (`06-vc-category--analysis-detail-expanded.png`). Settings copy explains the IA intent: "The main navigation stays focused on the planning workflow; everything else lives here" (`06-vc-category--settings.png`).
- **INTERPRETATION:** The homepage CTA is literally "SEE YOUR ABSORPTION CEILING," and in-product the concept is filed under "everything else." The vocabulary bridge (marketing term ↔ product term) exists on exactly one secondary page. A pilot user who signed up because of the ceiling has to hunt for it; the dashboard sells workflow, not the wedge.
- **Recommendation:** Surface the current ceiling (77%, binding constraint, one-line explanation) as a dashboard card linking to the capacity board, and use the term "absorption ceiling" in the analysis-detail constraint callouts.

### 06-vc-category-07 — "VIEW METHODOLOGY" CTA links to the product overview, not a methodology
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** skeptical buyer clicking through to verify the math.
- **OBSERVED:** The homepage hero's secondary CTA "VIEW METHODOLOGY" links to `/product` (captured link map: `VIEW METHODOLOGY -> /product`), which is a four-step how-it-works page with no formulas or assumptions (`06-vc-category--marketing-product.png`). The actual methodology (review-hours arithmetic, O–E–P ranges, flip points) lives inside the sample-analysis accordion (`06-vc-category--sample-methodology-open.png`), reachable only after running the sample.
- **INTERPRETATION:** On a site whose brand is methodology transparency, the CTA labeled "methodology" under-delivers, and the best transparency asset the site owns is hidden behind an interaction. Mislabeling a trust CTA is a small but self-inflicted credibility leak.
- **Recommendation:** Point the CTA at the sample's methodology section (deep link/anchor with the accordion open), or rename the CTA "How it works."

### 06-vc-category-08 — Demo tenant greets every login with "Pricing update overdue" and a 19-day-old pricing snapshot
- **Severity:** minor · **Confidence:** medium · **App:** client
- **Affected user task:** first impression of product health during a trial/demo.
- **OBSERVED:** The dashboard "Needs attention" banner reads "Pricing update overdue — The scheduled pricing update has not completed. Refresh before relying on final cost estimates" (`06-vc-category--client-dashboard.png`). Every analysis detail repeats it, and the exported report warns "Model pricing snapshot is stale (fetched 2026-07-10…)" (`06-vc-category--export-report-inline.png`). I did not verify whether "Check for updates" clears it.
- **INTERPRETATION:** Surfacing staleness instead of hiding it is exactly the right instinct and consistent with the brand. But a demo environment permanently stuck in a warning state reads as neglect to a buyer seeing the product for the first time — the honest signal becomes noise when it is always on.
- **Recommendation:** Keep the mechanism; make the demo seed ship with a fresh pricing snapshot (or make the demo's "Check for updates" resolve it), so the warning appears only when genuinely actionable.

### 06-vc-category-09 — The assumptions ledger is a wall of 32 near-identical lines; report/UI information design lags the audit ambition
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected user task:** reviewing assumptions before signing off on a plan.
- **OBSERVED:** Analysis detail and the exported report list "AI cost for DEMO-2 … DEMO-33: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9." as 32 separate identical entries (`06-vc-category--analysis-detail-expanded.png`, `06-vc-category--export-report-inline.png`). The genuinely differentiated assumptions (rework probability from history, human-rate rework pricing, coordination overhead) are buried beneath them.
- **INTERPRETATION:** Honest, complete, and unreadable. A reviewer skimming 32 identical lines learns nothing and may miss the three assumptions that matter; the "brief a CFO can sign" needs grouping ("AI cost assumptions (32 items, identical): …"), not enumeration.
- **Recommendation:** Collapse identical per-item assumptions into one grouped entry with a count and an expandable detail list, in both UI and export.

### 06-vc-category-10 — Scale whiplash between the marketed scenario and the demo tenant
- **Severity:** subjective · **Confidence:** medium · **App:** both
- **Affected user task:** buyer trying to "feel" the marketed enterprise scenario in the product.
- **OBSERVED:** Marketing's sample org: 120 engineers, 54 epics, 320 senior review h/wk, $3.4M–$5.6M plans (`06-vc-category--sample-run-final.png`). Demo tenant: 6 role rows, 3.2 review h/wk, max 1 AI packet/wk, plans of $20k–$200k (`06-vc-category--planning-capacity.png`, `06-vc-category--analysis-detail-expanded.png`).
- **INTERPRETATION:** A small seeded org is legitimate and honestly labeled, and small numbers are easier to verify by hand (arguably a trust feature). But the 100x gap means the demo never demonstrates the marketed buyer's problem shape (portfolio of epics, review rotation of six seniors), and a VP Eng evaluating for a 120-person org sees a toy. Defensible either way — hence subjective.
- **Recommendation:** Offer a second, larger demo seed approximating the marketing sample's shape, so the sample analysis and the product demo tell the same story at the same scale.

---

## Positive observations (evidence the product is real — no action needed)

- Deterministic engine with real tests computes what marketing claims; halving reviewer capacity doubled reviewer-bound timelines in ~2s (`packages/core/src/plan/capacity.ts:70-77`; `06-vc-category--recompute-result.png`).
- Review gate enforced at export: "Human review is required and unresolved. Final report export is blocked." (`06-vc-category--export-after.png`); export succeeds on the approved analysis and is logged (`06-vc-category--export-report-inline.png`).
- Append-only audit log with payload hashes captured my own actions in real time (`06-vc-category--admin-audit-log.png`).
- Real RBAC: manager denied `/audit-log`, `/planning/usage`, `/planning/integrations` with polite explanations (`06-vc-category--planning-usage.png`); admin sees all three.
- Usage metering with allowance, hard cap, rate limit, overages disabled (`06-vc-category--admin-usage.png`).
- Integration claims match code: Jira only, "Not connected", credential hygiene guidance (`06-vc-category--admin-integrations.png`; `packages/integrations/src/jira/`); GitHub/AI-tool usage explicitly labeled "Roadmap" on the homepage.
- No fake logos, testimonials, customer claims, or invented usage metrics anywhere on either app; illustrative data is labeled twice per page; exported report carries "Decision support only. Not an automated hiring or employment decision."
- End-to-end new analysis from sample backlog: structured items → 6+ ranked scenarios with O–E–P triplets, Pareto/dominated flags, rejection reason codes, sensitivity flip multipliers — in under a second of server time (`06-vc-category--new-analysis-result.png`).
- LLM layer is architecturally fenced to structuring only, with provenance envelopes (`packages/ai/README.md`), matching the marketing line "Language models structure the work; deterministic services calculate the answer."

## Journeys tested

1. Marketing: all six routes; interactive sample run to completion + replay state; methodology accordion expansion.
2. Marketing: request-demo form fill and submit (test data) — observed `POST /api/demo-request` → 200 `{"ok":true}`, success state rendered (`06-vc-category--demo-form-final.png`).
3. Client (manager): login → dashboard → all planning routes → settings/team/account/legal; RBAC denials captured.
4. Client (manager): analysis detail deep-dive → what-if recompute (reviewer capacity x0.5) → new version verified → export blocked (pending review) → export succeeded (approved analysis) → exported report content read.
5. Client (manager): new analysis from intake sample fill → generated ranked scenarios; timed.
6. Client (admin): audit log, integrations, usage metering.

## Limitations / uncertainty

- Single simulated persona; no real buyers or users observed; all "buyer would…" statements are judgment, not data.
- Both apps ran as dev servers under heavy concurrent load from parallel audit agents; load times and two navigation timeouts were treated as environmental and excluded from findings.
- The demo database was being mutated concurrently by other audit sessions (analysis rows and calibration counts changed between my visits); my own recompute/exports added audit entries. Counts cited are as-observed at capture time.
- The local LLM layer almost certainly ran on the mock provider (usage shows $0 spend, 0 successful / 2 failed calls); production LLM behavior, backlog-normalization quality on messy real input, and the real Jira sync were not evaluated.
- I did not exercise the reviewer approval flow, forgot-password, dark mode, mobile viewports, or the "Check for updates" pricing refresh outcome (other roles cover several of these).
- Process disclosure: one early repo-wide grep for "1.4x" inadvertently returned two snippet lines from other reviewers' report files before I narrowed the search scope to `apps`/`packages`. I had already independently formed the 1.4x/57%/77% observation from the running UI before that grep (it is why I ran the grep); no reviewer files were opened, and all subsequent searches excluded `docs/audit`.

## Disagreement-risk notes

- **57% vs 77%:** another reviewer may report these as a factual contradiction. I judge they are different datasets (marketing's fixed 120-engineer sample vs the small demo tenant), each labeled; the defect I claim is the *undefined units and shifting framing* (finding 01), not the values.
- **Intern machinery (finding 02):** could be defended as deliberate engine generality (any supervised labor type) rather than pivot debt. I weight the demo-path prominence (intern scenarios generated, contractor scenarios absent despite being promised) as the decisive evidence, but a product-strategy reviewer may reasonably rate this lower.
- **Capacity board under Settings (finding 06):** the settings page states this IA is intentional ("main navigation stays focused on the planning workflow"). A UX reviewer may defend it; my objection is specifically that the marketed hero concept lives there.
- **Scale whiplash (finding 10):** explicitly subjective; small verifiable numbers are arguably a trust feature.
- **"Pricing update overdue" (finding 08):** another reviewer may classify the always-on warning as an honesty feature rather than a defect; my claim is only about the demo seed's permanent state.
