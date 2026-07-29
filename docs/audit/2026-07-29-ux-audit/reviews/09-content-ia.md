# Content & Information-Architecture Review — ARCHITECT

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Reviewer role: Content and information-architecture reviewer (key: `09-content-ia`).
Apps: marketing site (http://localhost:3001) as an anonymous visitor; client app (http://localhost:3000) primarily as `manager@acme.test` (demo data already loaded), plus one short pass as `reviewer@acme.test` solely to transcribe review-decision wording.

---

## Method

- Playwright (headless Chromium, 1440×900, light mode) via the shared `audit-helper`. Every route was visited twice (warm-up + judged visit) to avoid attributing dev-compile latency.
- **Marketing:** dumped full body text, heading ladders (h1–h4), nav/footer labels, and every CTA with its target for `/`, `/product`, `/sample-analysis`, `/request-demo`, `/safety`, `/legal`; ran the sample analysis end-to-end and transcribed each staged message (t=2s → final); expanded the collapsed methodology `<details>`; triggered demo-form validation (empty submit, invalid email); visited a 404.
- **Client:** logged in, swept all 15 routes dumping titles/headings/nav/CTAs/body text; deep-dove the analysis detail page including all `Technical details` expanders; triggered real errors: bad login, unknown user, forgot-password submit, logged-out deep link, empty new-analysis submit, goal-only submit, negative recompute multiplier, export on a pending-review analysis, "Check for updates", invalid analysis URL.
- Console messages and failed requests captured on every run: clean everywhere except the intentional 404 probe.
- Source consulted only to cite exact string locations (file:line) for things already observed in the running UI.
- Screenshots: `docs/audit/2026-07-29-ux-audit/evidence/before/09-content-ia--*.png` (45 files).

---

## Terminology inventory

| Term | First use visible to a user | Defined at/before first use? | Consistency |
|---|---|---|---|
| **Absorption ceiling** | Home hero CTA "SEE YOUR ABSORPTION CEILING"; stat "1.4x ABSORPTION CEILING" | Partially — glossed by "Review capacity caps agent output at 1.4x", but "1.4x *of what*" is never stated | **Inconsistent units:** home = multiplier (1.4x); sample = hours ("320 h/wk sustained vs 560 needed", "57%"); capacity board = "Supports 77% of proposed AI output" + hrs/wk. No surface bridges the framings. |
| **O/E/P (optimistic/expected/pessimistic)** | `/product` spells it out ("optimistic / expected / pessimistic cost and duration") | Yes on /product; **no** on sample page, where "Cost (O–E–P)" appears unexpanded | Client scenario cards show three bare numbers with no O/E/P labels at all (see finding 06). |
| **Calibration** | Client only: warning "Effort estimates are uncalibrated defaults (1 of 3 required logged outcomes)" | Yes — the "Log actuals (calibration)" section defines it well in place | Consistent. A content strength. |
| **Reviewer-bound** | Home scenario row: "Rejected: misses deadline, **review-bound**" | No definition on home | **Inconsistent:** home says "review-bound" (`apps/marketing/src/app/page.tsx:17`); every other surface says "reviewer-bound" (`apps/marketing/src/lib/sample-analysis.ts:129,140`; capacity board `capacity-sections.tsx:229`). |
| **Stretched** | Home: "Feb (stretched)" | No — defined only inside the sample page's *collapsed* methodology ("Stretched to fit review capacity…") and on the client capacity board | Same concept, definition arrives after first use and behind a disclosure. |
| **Scenario names** | Marketing: "AI-heavy", "Balanced hybrid", "Engineer-only", (methodology only) "Contractor boost" | n/a | Client uses different display names ("AI implementation with human review", "Split execution: AI-suitable share to agents…", "Engineer-led delivery", "Intern pod (2) with mentor and structured review") plus raw ids (`ai_heavy@1`, `balanced_hybrid@0.7`); Decision queue shows only the raw id ("Recommended: ai_heavy"). |
| **Scenario / plan / route / analysis** | — | — | Overlapping: "Scenario routes" (H2), "Plans needing adjustment" (H2, same objects), workflow step "Choose a route", dashboard "start a new planning scenario" (means an analysis), client legal "ARCHITECT compares routes". |
| **The review/decision surface** | — | — | Six names for one place/concept: nav "Reviews" (reviewer role), H1 "Decision queue", Settings label "Review queue", dashboard stat "PENDING REVIEWS", workflow step "Choose a route", link label "Review in Scenario Simulator" (a name no destination page ever displays). |
| **Confidence** | Analyses list: "Confidence 0.76 (Moderate)" | Scale (0–1, thresholds) never explained | Analysis-level 0.76 (Moderate) coexists with recommended-scenario 0.60 (Low) with no stated relationship (finding 14). |
| **Flip point / flip multiplier** | Marketing: "every assumption and its flip point"; sample: "WHEN DOES THE RECOMMENDATION FLIP?" | Reasonably self-explanatory in the sample | Client column header is "FLIP MULTIPLIER" with unexplained "N/A" cells. Near-consistent. |
| **Naive plan** | Home stat "-$412k VS. NAIVE PLAN" (`page.tsx:110`) | Never defined anywhere | Appears only on home + a source comment. |
| **AI packets** | Capacity board stat "MAX AI PACKETS/WK 1" (`capacity-sections.tsx:164`) | Never defined | Also appears in rejection text ("review capacity delays packets"). |
| **Dominated / Pareto** | Sample run stage: "Cost, delivery, and risk on the Pareto front" | Not defined | Client badges "DOMINATED BY 1", "PARETO OPTIMAL" undefined at point of use. |
| **Review capacity (noun)** | Home hero gloss "see what your review capacity can merge" | Yes (well-glossed) | But also used verbatim as a bare link label ("Review capacity") after warnings, where it reads as an imperative (finding 13). |

**Not observed (checked deliberately):** intern-vs-AI positioning, agency-first positioning, mocked Slack claims, unsupported integrations presented as live (GitHub/AI-tool usage is explicitly labeled "Roadmap"), fake customers/logos/testimonials, invented usage metrics, unverified accuracy claims. Illustrative data is labeled "ILLUSTRATIVE SAMPLE — FIXED DATA" twice on the sample page and "Illustrative figures…" on home. This discipline is a preserve-worthy strength.

---

## Findings

### 09-content-ia-01 — Export-block banner mis-frames the cause and its CTA targets an anchor that doesn't exist for managers
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected task:** Exporting a decision report (core "defend the plan" moment).
- **OBSERVED:** As manager, clicking EXPORT REPORT on a pending-review analysis rendered: "**Conflict** / This change conflicts with the current state of the data. / Human review is required and unresolved. Final report export is blocked. / GO TO REVIEW" (`09-content-ia--client-export-result.png`). "GO TO REVIEW" has `href="#review-panel"` (`apps/client/src/app/planning/analyses/[id]/ExportPanel.tsx:45`), but on the manager's page `document.getElementById('review-panel')` is null — the panel renders only for review-permitted roles (`ReviewPanel.tsx:41`); clicking scrolls nowhere. The generic banner heading/description come from `apps/client/src/components/planning/ui/banner.tsx:67`; the accurate sentence from `packages/core/src/safety.ts:184`.
- **INTERPRETATION:** The gate itself is honest and matches marketing's "review-gated" promise — good. But the first two lines ("Conflict", "conflicts with the current state of the data") are HTTP-409 boilerplate that misdescribes a policy gate as a data race, and the only offered action is a dead anchor for exactly the role most likely to hit it. The message never says *who* can review (a reviewer/admin) or where the queue lives.
- **Recommendation:** Replace the banner headline/description for this case ("Export blocked pending review — a reviewer must approve this analysis first"); point the CTA at `/planning/reviews` or name the required role when the panel is absent.

### 09-content-ia-02 — Submitting a goal with no work items fails with "Unexpected AI response" instead of a validation message
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected task:** Creating a new analysis (core flow).
- **OBSERVED:** On `/planning/analyses/new`, filling only GOAL ("Ship the test project in 8 weeks") and clicking GENERATE SCENARIOS produced: "**Unexpected AI response** / The AI service returned an output that could not be used. / The AI model returned output that failed validation." (`09-content-ia--client-newanalysis-goal-only.png`; banner strings at `banner.tsx:102`). Empty-goal submit correctly returns "Goal is required." (`payload.ts:139`; `09-content-ia--client-newanalysis-empty.png`). No message states that work items are needed.
- **INTERPRETATION:** A missing-input condition is reported as an AI malfunction. It says what happened in system terms, not why in user terms, and offers no next step. It also undermines the brand's "deterministic services calculate the answer" story by blaming "the AI model" for a form-state problem.
- **Recommendation:** Pre-validate: "Add at least one work item — paste a backlog, enter items, or pull from Jira." Reserve the AI-failure banner for genuine model failures, and give it a retry suggestion.

### 09-content-ia-03 — One decision surface has six names
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected task:** Finding where decisions happen; predicting a page from its label.
- **OBSERVED:** The same queue/concept is labeled: "Reviews" (reviewer nav, `09-content-ia--client-reviewer-queue.png`), H1 "Decision queue" (`09-content-ia--client-planning-reviews.png`), "Review queue — Staffing-affecting plans awaiting human sign-off" (Settings > Governance, `09-content-ia--client-settings.png`), "PENDING REVIEWS 9" (dashboard stat), workflow step "Choose a route" (dashboard, links to `/planning/reviews`), and row CTA "Review in Scenario Simulator" — a name that appears on no destination page (the detail page's H1 is the analysis goal; "Scenario Simulator" exists only in `review-queue-table.tsx:40` and READMEs). The queue's subtitle reads: "Planning analyses open in the scenario simulator; classic task recommendations open in the original review flow." (`reviews/page.tsx:34`).
- **INTERPRETATION:** No label predicts any other label. "Classic task recommendations" and "the original review flow" are internal/legacy vocabulary with no referent anywhere a user can see — a new user cannot know what "classic" contrasts with. "Choose a route" describes an action the queue page itself never names ("route" appears there zero times).
- **Recommendation:** Pick one name (e.g., "Reviews" for nav + "Review queue" as H1, or "Decisions" throughout); make the row CTA "Review analysis"; delete or rewrite the classic/original sentence in end-user terms.

### 09-content-ia-04 — Raw machine identifiers appear at decision moments; Reports' RECOMMENDATION column shows database IDs
- **Severity:** major · **Confidence:** high · **App:** client
- **Affected task:** Choosing between scenarios; auditing past exports.
- **OBSERVED:** Decision queue rows: "Recommended: **ai_heavy**", "Recommended: **balanced_hybrid**" (`09-content-ia--client-planning-reviews.png`). Scenario cards show `ai_heavy@1`, `balanced_hybrid@0.7` directly under their titles by default (`09-content-ia--client-scenario-cards.png`). Sensitivity table lists `ai_suitability`, `effort_estimates`, … (with a good DESCRIPTION column beside them). Worst: `/planning/reports` has a column headed RECOMMENDATION whose every cell is a cuid like "cms5lp9ym0003sfeo2bdlqs56" (`09-content-ia--client-planning-reports.png`). The reviewer's REASON CODE field asks for freeform machine codes: "Machine-readable category, e.g. 'capacity_confirmed', 'costs_outdated'" with no vocabulary (`09-content-ia--client-reviewer-detail.png`).
- **INTERPRETATION:** `ai_heavy@1` in a `Technical details` disclosure would be fine auditability; in the queue it is the *only* identity of the recommendation, so the decision surface speaks enum. The Reports column is broken as content: the header promises a recommendation and delivers an opaque ID — actively erodes the "audit-ready reporting" claim. The REASON CODE prompt invites inconsistent free-typing of a supposedly machine-readable field.
- **Recommendation:** Map ids to display names everywhere users decide or read history; keep raw ids inside Technical details/exports. Make REASON CODE a select with defined codes.

### 09-content-ia-05 — The absorption ceiling — the flagship concept — changes units on every surface, and "1.4x" has no stated referent
- **Severity:** moderate · **Confidence:** high · **App:** both
- **Affected task:** Understanding the product's central number.
- **OBSERVED:** Home: "Review capacity caps agent output at 1.4x — plan for the ceiling" and stat "1.4x ABSORPTION CEILING" (`page.tsx:103,108`; `09-content-ia--mkt-home.png`). Sample methodology: "The org sustains 320 senior review hours/week; the AI-heavy plan needs 560… supports 57%" (`09-content-ia--sample-methodology.png`). Client capacity board: "AI absorption ceiling — Supports 77% of proposed AI output… 3.2 available vs 4.2 demanded" (`09-content-ia--client-planning-capacity.png`). Nothing states what "1.4x" multiplies (1.4x of current human output? of review capacity?).
- **INTERPRETATION:** A multiplier, a percentage, and an hours ledger are all defensible framings, but a buyer moving hero → sample → product meets three unreconciled representations of the concept the brand is named for. The "%-of-proposed-AI-output + hours" framing (sample/product) is self-explanatory; "1.4x" is not.
- **Recommendation:** Standardize on the %-plus-hours framing (or define 1.4x inline: "1.4x current merge throughput"); use identical phrasing for the definition sentence on home, sample, and capacity board.

### 09-content-ia-06 — Cost/duration triplets on scenario cards are three unlabeled numbers
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Reading scenario ranges before committing a plan.
- **OBSERVED:** Every scenario card renders COST as "$3,079 $7,159 $12,781" and DURATION as "5.95w 11.9w 18.16w" on a slider — no "optimistic/expected/pessimistic" labels, tooltips, or aria-labels in the markup (verified in card HTML; `09-content-ia--client-scenario-cards.png`). Marketing's sample writes "Cost (O–E–P): $3M – $3.4M – $4.3M" but never expands O–E–P on that page; only `/product` spells it out. The structured-items tab does say "a wider optimistic/pessimistic range is derived automatically."
- **INTERPRETATION:** The three-point range is the product's honesty mechanism; unlabeled, a first-time reader must guess whether the outer values are best/worst case or confidence bounds. The convention is learnable but never taught in the app itself.
- **Recommendation:** Label the endpoints (small caps "OPT / EXPECTED / PESS" or a one-time legend above the first card); expand "O–E–P" at first use on the sample page.

### 09-content-ia-07 — Marketing's collapsed methodology hides load-bearing content: the only feasible alternative and the flip points
- **Severity:** moderate · **Confidence:** high · **App:** marketing
- **Affected task:** Evaluating the sample analysis; understanding what the product returns.
- **OBSERVED:** The sample's final view shows three scenario cards (AI-heavy REJECTED, Engineer-only REJECTED, Balanced hybrid RECOMMENDED) (`09-content-ia--sample-final.png`). Only inside the collapsed `<details>` "Methodology, assumptions, and full scenario detail" do you find: a fourth scenario "Contractor boost — FEASIBLE" ("Buys back the scope cut for ~$610k"), and "WHEN DOES THE RECOMMENDATION FLIP?" — whose second flip ("losing 1 reviewer: **Contractor boost becomes the recommendation**") references a scenario invisible until expanded (`09-content-ia--sample-methodology.png`).
- **INTERPRETATION:** Progressive disclosure is right for token math and O–E–P tables; it is wrong for a feasible alternative plan and for flip points — which marketing elsewhere sells as a headline capability ("every assumption and its flip point", /product). A skimmer concludes there were only three options.
- **Recommendation:** Surface Contractor boost as a fourth (collapsed-body but visible-title) card and pull the two flip points out of the details block; keep the deep math where it is.

### 09-content-ia-08 — Analyses list says "Review required" on rows whose review is already "Approved"
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Scanning analysis status; trusting status language.
- **OBSERVED:** `/planning/analyses` table: STATUS column reads "Review required" on all 12 rows, including rows whose adjacent REVIEW column reads "Approved" (`09-content-ia--client-planning-analyses.png`). The detail header likewise shows "Created … · Review required" regardless of state. Dashboard shows both "NEEDS YOUR REVIEW / Pending review" (1 card) and "PENDING REVIEWS 9".
- **INTERPRETATION:** "Review required" is evidently a workflow *class* ("this analysis type requires review"), but placed under STATUS beside an "Approved" value it reads as a contradiction — the two columns answer different questions with overlapping vocabulary. The manager's dashboard "9" vs the single "needs your review" card compounds the ambiguity of what needs whom.
- **Recommendation:** Rename STATUS values to lifecycle states (Draft / Awaiting review / Approved / Overridden), or merge the two columns; reserve "required" for the gate description.

### 09-content-ia-09 — "review-bound" vs "reviewer-bound", and marketing scenario names don't match the product's
- **Severity:** moderate · **Confidence:** high · **App:** both
- **Affected task:** Carrying vocabulary from marketing into the product (buyer → user continuity).
- **OBSERVED:** Home: "Rejected: misses deadline, review-bound" (`apps/marketing/src/app/page.tsx:17`) — the only "review-bound" in either app; sample page and client consistently say "Reviewer-bound / reviewer-bound" (`sample-analysis.ts:129,140`, `capacity-sections.tsx:229`). Marketing scenarios: "AI-heavy / Balanced hybrid / Engineer-only"; client demo scenarios: "AI implementation with human review / Split execution: AI-suitable share to agents, rest to engineers / Engineer-led delivery / Intern pod (2) with mentor and structured review". The marketing trio appears in the client only as raw ids (`ai_heavy@1`).
- **INTERPRETATION:** One-letter drift ("review-bound") is a trivial fix but sits in the highest-traffic sentence on the site. The scenario-name gap is larger: a buyer sold on "Balanced hybrid" opens the product and must infer that "Split execution: AI-suitable share to agents, rest to engineers" is the same family — the mapping exists only via snake_case.
- **Recommendation:** Fix `page.tsx:17` to "reviewer-bound". Give scenario families stable display names shared by marketing and product (long descriptors can be subtitles).

### 09-content-ia-10 — Assumptions section is a wall of eight identical rows with undefined micro-jargon
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Auditing the assumptions behind a plan (the product's core trust promise).
- **OBSERVED:** The Assumptions card lists, verbatim eight times: "AI cost for ITEM-N: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9." for ITEM-1…ITEM-8, then "Coordination overhead: k=0.05 across 2 people at avg $111/h." (`09-content-ia--client-scenario-cards.png`, top). Provenance chips (ASSUMPTION / HISTORICAL / CALCULATED) are attached — good. "retry factor", "model reliability", and "k" are not explained anywhere on the page.
- **INTERPRETATION:** Surfacing assumptions where numbers are shown is exactly right (preserve it). But eight identical lines bury the two assumptions that differ, and the phrasing assumes the reader knows the cost model. This is the sole section where the product's transparency value turns into noise.
- **Recommendation:** Group identical rows ("AI cost for 8 items: 30k in / 15k out tokens per effort hour…") with an expandable per-item list; add one-line glosses or info-tips for retry factor and k.

### 09-content-ia-11 — Pricing staleness is stated twice in different words, with a raw ISO timestamp, and "Check for updates" dead-ends
- **Severity:** moderate · **Confidence:** high · **App:** client
- **Affected task:** Trusting cost estimates; resolving warnings.
- **OBSERVED:** The analysis detail stacks: "DATA FRESHNESS — Pricing update overdue / Cost estimates may not reflect the latest model pricing.", then "Needs attention — Pricing update overdue / The scheduled pricing update has not completed. Refresh before relying on final cost estimates." with a "Check for updates" button, then a third red banner: "Model pricing snapshot is stale (fetched 2026-07-10T04:05:00.557Z); review AI cost assumptions." (`09-content-ia--client-analysis-detail-top.png`). Clicking "Check for updates" (dashboard) yielded: "Pricing could not be refreshed. Try again." (`09-content-ia--client-check-updates.png`) — retrying repeats the failure.
- **INTERPRETATION:** Three renderings of one fact, one of them machine-formatted to the millisecond, and the only remedy loops "Try again" without a cause ("the pricing service is unreachable in this environment") or an alternative. In a demo workspace the warning is permanent, training users to ignore warnings — costly for a product whose pitch is that warnings stay visible.
- **Recommendation:** Consolidate to one freshness banner with a humanized date ("fetched Jul 10, 2026 — 19 days ago"); make the failure message name a cause and a fallback ("estimates continue to use the Jul 10 snapshot").

### 09-content-ia-12 — Undefined jargon at point of use: "VS. NAIVE PLAN", "DOMINATED BY 1", "MAX AI PACKETS/WK"
- **Severity:** moderate · **Confidence:** high · **App:** both
- **Affected task:** Reading headline numbers and badges without an operations-research background.
- **OBSERVED:** Home's third stat: "-$412k VS. NAIVE PLAN" (`page.tsx:110`) — "naive plan" never defined on any page. Scenario badges "DOMINATED BY 1" and "PARETO OPTIMAL" (`09-content-ia--client-scenario-cards.png`) — undefined; nearest cousin is the sample-run line "Cost, delivery, and risk on the Pareto front." Capacity board: "MAX AI PACKETS/WK 1" (`capacity-sections.tsx:164`) — "AI packets" never defined; also surfaces in rejection prose ("review capacity delays packets"). Sensitivity's "FLIP MULTIPLIER" column shows unexplained "N/A" for three rows.
- **INTERPRETATION:** Each term is precise to its authors and opaque to a VP/CFO reading at the moment the number matters. "Dominated by 1" is particularly risky: it *sounds* pejorative and is attached to otherwise viable scenarios.
- **Recommendation:** Add a one-line gloss where each first appears ("vs. the plan that ignores review capacity"; "another scenario is better on every axis"; "reviewable units of agent work per week"); explain N/A ("no flip within tested range").

### 09-content-ia-13 — "Review capacity" doubles as the core noun and as a bare link label, reading as an imperative
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected task:** Following remediation guidance from warnings.
- **OBSERVED:** After warnings such as "Some of this timeline includes capacity wait time in addition to task dependencies." and after remediation bullets, a bare gold link "Review capacity" appears (nine instances on the detail page; `09-content-ia--client-scenario-cards.png`). It navigates to `/planning/capacity`.
- **INTERPRETATION:** In a product whose central concept is *review capacity* (noun), a link that can be parsed either as "go review the capacity" (verb) or "the review-capacity page" (noun) forces a double-take every time. The destination page is actually titled "Capacity board".
- **Recommendation:** Match the link to the destination title: "Open capacity board" or "See capacity board →".

### 09-content-ia-14 — Confidence appears at two levels with conflicting values and no explanation
- **Severity:** moderate · **Confidence:** medium · **App:** client
- **Affected task:** Judging how much to trust the recommendation at the decision moment.
- **OBSERVED:** Decision queue and analyses list show "Confidence 0.76 (Moderate)" for the analysis (`09-content-ia--client-planning-reviews.png`); the detail page's recommended scenario card shows "Confidence 0.60 (Low)" and "Risk: 0.38 (Moderate)" (`09-content-ia--client-scenario-cards.png`). No copy anywhere explains the 0–1 scale, the (Low/Moderate) thresholds, or why the analysis is more confident than its own recommended scenario.
- **INTERPRETATION:** These are presumably different measures (analysis-input completeness vs scenario estimate confidence), but they share one word and one scale, and the queue — where the decision is made — shows the higher number. Medium confidence because the semantics may be documented somewhere I did not find in-product; the *absence in the UI* is what I observed.
- **Recommendation:** Qualify the labels ("Input confidence" vs "Estimate confidence") and add an info-tip defining the bands.

### 09-content-ia-15 — Recompute validation error doesn't name the offending field
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected task:** Running what-ifs with overrides.
- **OBSERVED:** Entering −5 in LABOR RATE MULTIPLIER and clicking RECOMPUTE produced: "Some fields need attention / One or more values did not pass validation. / Number must be greater than 0" (`09-content-ia--client-recompute-neg.png`). The banner sits at panel level; with 10 numeric fields, the message does not say which one failed. The multiplier fields themselves carry no explanation that 1.0 = unchanged beyond the placeholder "Unchanged".
- **INTERPRETATION:** Three stacked restatements ("need attention" / "did not pass validation" / "must be greater than 0") and zero field identification. Recoverable but needless friction in the feature marketing calls "recompute what-ifs instantly".
- **Recommendation:** Inline the error at the field; one sentence: "Labor rate multiplier must be greater than 0."

### 09-content-ia-16 — Home CTA "SEE YOUR ABSORPTION CEILING" leads to fixed sample data; "VIEW METHODOLOGY" leads to a page that never says "methodology"
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected task:** First-click trust; CTA verb/outcome match.
- **OBSERVED:** Hero primary CTA "SEE YOUR ABSORPTION CEILING" → `/sample-analysis`, which is banner-labeled "ILLUSTRATIVE SAMPLE — FIXED DATA" (`09-content-ia--mkt-home.png`, `09-content-ia--mkt-sample-analysis.png`). Hero secondary "VIEW METHODOLOGY" → `/product`; the word "methodology" appears nowhere on /product (nearest section: "Deterministic math. Clear recommendations."). The genuinely methodological content lives in the sample page's collapsed "Methodology, assumptions, and full scenario detail". Sample CTA "PLAN THE QUARTER" plays a scripted animation.
- **INTERPRETATION:** The sample page's honest labeling largely repairs the "YOUR" over-promise, but the first click still delivers less than the verb promised — a small trust tax at the top of the funnel. "VIEW METHODOLOGY" pointing at a page that never uses the term is a label/content mismatch; the better target (or an anchor) exists on the sample page.
- **Recommendation:** "SEE THE ABSORPTION CEILING IN ACTION" (or similar de-personalized verb); point "VIEW METHODOLOGY" at the sample's methodology section or add a "Methodology" heading on /product.

### 09-content-ia-17 — Browser tab titles are "ARCHITECT" on nearly every client page
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected task:** Multi-tab work, history, bookmarks.
- **OBSERVED:** `document.title` is exactly "ARCHITECT" on /dashboard, /planning/*, /account, /audit-log, /legal, and the analysis detail (`apps/client/src/app/layout.tsx:8`); only auth/team pages set titles ("Team | ARCHITECT", `settings/team/page.tsx:22`).
- **INTERPRETATION:** A planner comparing two analyses in two tabs sees two identical tabs. Low-cost, systematic fix.
- **Recommendation:** Per-route `metadata.title` ("Capacity board | ARCHITECT", goal-name for analysis details).

### 09-content-ia-18 — Decision queue rows are indistinguishable: identical goals, no dates, no version labels
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected task:** Picking the right item to review.
- **OBSERVED:** The reviewer's Decision queue shows 15 rows, including five identical "Deliver the client portal rebuild in 12 weeks / Recommended: ai_heavy / Confidence 0.76 (Moderate) / Pending review" rows; columns are GOAL / CONFIDENCE / STATUS / ACTION — no created date or version (`09-content-ia--client-reviewer-queue.png`). The analyses list *does* show CREATED.
- **INTERPRETATION:** Demo seeding inflates duplicates, but the structural gap is real: recompute-with-overrides "creates a new analysis version" (detail page copy), so near-identical titles are an expected steady state, and the queue gives no way to tell versions apart.
- **Recommendation:** Add created timestamp and/or a version chip to queue rows.

### 09-content-ia-19 — Copy mechanics: hyphens standing in for em dashes, "+/-", "under utilized", duplicated capacity paragraph
- **Severity:** minor · **Confidence:** high · **App:** both
- **Affected task:** Perceived editorial quality on trust-sensitive surfaces.
- **OBSERVED:** "Every plan is kept - infeasible ones carry their exact reason." (sample run, t=6s); "expected delivery lands in February - past the Dec 19 deadline - so the plan is rejected" (sample methodology); "calibrates future effort and rework estimates - each analysis labels…" (client, Log actuals); "The plan stays feasible - the schedule stretches…" (Technical details); "Dec 12 (+/- 9 days)" vs proper em dashes used correctly elsewhere on the same surfaces. Capacity board prints the ceiling explanation twice in near-identical wording ("Reviewer-bound plans stay schedulable — their timelines stretch…" callout, then the same sentence again inside the paragraph; `09-content-ia--client-planning-capacity.png`), and flags read "under utilized" (one word standard).
- **INTERPRETATION:** Individually trivial; collectively noticeable on pages whose entire argument is precision. The duplicated ceiling paragraph also adds real reading cost.
- **Recommendation:** Copy pass: em dashes, "±", "underutilized"; keep one canonical ceiling explanation.

### 09-content-ia-20 — Small label/content mismatches: "FROM JIRA (OPTIONAL)" tab, "finance analyst" role name, duplicated not-found heading
- **Severity:** minor · **Confidence:** medium · **App:** client
- **Affected task:** Form scanning; role comprehension; error page polish.
- **OBSERVED:** The three equal add-work tabs are "PASTE BACKLOG / STRUCTURED ITEMS / FROM JIRA (OPTIONAL)" — only one carries "(OPTIONAL)" though all are alternatives (`09-content-ia--client-newanalysis-goal-only.png`). Context hub: "Importing context requires the finance analyst or admin role" while the login page's seeded roles read "finance@acme.test" and marketing says "CFO / finance partner" — three names for the finance role. The invalid-analysis page renders "Analysis not found" twice (breadcrumb-ish heading + card heading; `09-content-ia--client-analysis-bad-id.png`) — otherwise an exemplary error ("This analysis doesn't exist or was removed." + BACK TO ANALYSES).
- **INTERPRETATION:** Each is small; the tab qualifier actively misleads (it implies the *other* tabs are mandatory).
- **Recommendation:** Drop "(OPTIONAL)"; standardize the finance role's display name; de-duplicate the not-found heading.

### Strengths worth preserving (not findings)
- **Error pages and auth flows are content-competent:** bad login → "Invalid email or password." (correctly non-disclosing); forgot-password → "If that address has an ARCHITECT account, a reset link is on its way. The link is valid for one hour."; invalid analysis id → says what happened + way back. (`09-content-ia--client-bad-login.png`, `--client-forgot-after.png`, `--client-analysis-bad-id.png`)
- **Access-restricted states name the audience and the remedy** ("Only administrators can manage integrations. Contact an administrator if you need Jira connected.") — consistent pattern across integrations/usage/team/audit-log.
- **Illustrative-data labeling is disciplined** ("ILLUSTRATIVE SAMPLE — FIXED DATA" twice per view; "Fixed illustrative numbers, shaped like the product's real output").
- **Rejections carry reasons everywhere** — "Every plan is kept - infeasible ones carry their exact reason" is honored in the UI (WHAT PREVENTS / WHAT COULD MAKE THIS PLAN WORK pairs are genuinely good decision content).
- **The review gate is real** and matches the marketing claim; the calibration loop ("Log actuals") defines its own terminology in place.
- **Headline ladders on marketing are clean:** every page has exactly one H1; eyebrow → H1 → subhead is consistent; `/request-demo`'s "WHAT HAPPENS NEXT 1-2-3" sets expectations well.

---

## Journeys tested

1. Marketing cold read: home → product → sample-analysis (full staged run + methodology expand) → request-demo (empty/invalid/valid-shaped submits) → safety → legal → 404.
2. Client auth: bad password, unknown user, logged-out deep-link redirect, forgot-password submit, login as manager.
3. Manager sweep: all 15 client routes, content dumps + screenshots.
4. Analysis detail deep dive: default view, all Technical details expanded, sensitivity, recompute (blank + negative multiplier), export on pending-review analysis (blocked path + GO TO REVIEW target), log-actuals copy.
5. New analysis: empty submit, goal-only submit, three add-work tabs including Jira demo items.
6. Dashboard: "Check for updates" failure path; workflow step links.
7. Reviewer (short pass): decision panel wording (Approve / Reject / Override with a different option / Request more information, REASON CODE / REASON), Decision queue as reviewer.

## Limitations / uncertainty

- Dev servers: first-visit latency and Fast Refresh artifacts were excluded from judgment; I did not audit performance or visual design (other roles).
- The demo workspace was already seeded (and mutated) by earlier audit sessions; I never saw the pristine "Load demo project" empty state — dashboard demo-CTA copy is cited from source only (`dashboard/page.tsx:345`), not observed.
- I did not complete an approval → successful export → exported-file content pass, so I cannot judge the exported report's prose (the export gate blocked the pending analysis I focused on, which was itself the observation).
- One ripgrep over the repo unintentionally returned matching snippet-lines from other reviewers' report files (the search string existed in their text). I had already observed and transcribed the same export-gate message independently before that grep; no severity, framing, or finding was adopted from those fragments, and I scoped subsequent greps to exclude `docs/audit`.
- Confidence-semantics finding (14) is medium: the two "confidence" measures may be defined in docs I deliberately did not consult; the in-UI absence is what I can attest.
- I checked light mode desktop only for content; wording findings should be theme/viewport-independent.

## Disagreement-risk notes

- **Machine ids as auditability (04):** A technical reviewer may argue `ai_heavy@1` and REVIEWER_CAPACITY_EXCEEDED codes *build* trust with engineers and belong in view. I agree for Technical details and exports; my finding is about the queue and the Reports column, where ids are the only content. The Reports RECOMMENDATION column may also be seen as a plain data bug rather than a content finding — either framing, it ships words to users.
- **"Conflict" banner (01):** Someone may classify this as backend error-mapping, not content. The user-visible artifact is copy, so I kept it; severity could be argued down to moderate since the accurate sentence *is* present.
- **Marketing SCREAMING_SNAKE codes:** I chose *not* to flag REVIEWER_CAPACITY_EXCEEDED / DEADLINE_EXCEEDED inside the sample methodology as a defect — they read as deliberate "shaped like real output" transparency. Others may call them leakage; defensible either way.
- **"Intern pod" scenarios:** The client's intern-planning content is staffing math (mentor-capacity constraints), not intern-vs-AI *positioning*; I judged it compliant with the product constraints. A stricter reading might want the marketing-banned framing checked here too — I found no comparative intern-vs-AI copy anywhere.
- **Severity of 02:** If empty-backlog analyses are considered a supported input (AI is expected to cope), then the defect is an AI-robustness bug, not missing validation; the misleading banner stands either way.
- **Six names for the decision surface (03):** Some role-based nav differences (reviewers see "Reviews", managers don't) are intentional permission design; my objection is to the *vocabulary* spread, not the role gating.
