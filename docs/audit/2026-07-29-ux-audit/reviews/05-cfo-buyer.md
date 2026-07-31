# ARCHITECT UX/UI Audit — CFO / Financial Buyer review (05-cfo-buyer)

**Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.**

Persona: a CFO / finance partner evaluating whether to trust ARCHITECT's numbers enough to sign a plan and a purchase. Focus: cost credibility and reconciliation, finance terminology, assumptions visibility, scenario comparison, decision usefulness, auditability, and formatting consistency — in both the client app and the marketing site.

---

## Method

- Playwright (Chromium, headless), 1440x900, light mode, against the running dev servers at http://localhost:3000 (client) and http://localhost:3001 (marketing). All routes warmed once before judging.
- Logged in as **manager@acme.test** and **finance@acme.test** (task requirement), plus **admin@acme.test** and **reviewer@acme.test** specifically to inspect the role-gated Usage and Audit-log pages and the review sign-off panel (both are central to a financial buyer's auditability assessment).
- Demo data was already seeded (multiple "Demo: deliver the client portal program..." analyses existed). I inspected the newest demo analysis (`cms5mi89l0027sfeoksbtxc94`), the approved one (`cms5lpa0c0005sfeouxtw4vj0`), and the 12-week-deadline analysis (`cms5m7rrm0013sfeoz2wo8pqx`).
- **Recomputation:** I pulled the analysis API JSON with the logged-in session and recomputed every scenario's total from its buckets (labor, AI, mentor, reviewer, QA, security review, coordination, rework) across optimistic/expected/pessimistic. I cross-checked UI figures against the API, the export payloads, the capacity board, the context API (rate card), and the engine source in `packages/core/src/plan/cost.ts` and `packages/api/src/planning.ts`.
- Exports tested via UI button and via POST to `/api/v1/analyses/[id]/export` on both a pending and an approved analysis; markdown and JSON contents read in full.
- Marketing: /, /product, /sample-analysis (ran the full staged sample to completion), /safety; checked every dollar figure for internal reconciliation.
- Evidence: PNGs named `05-cfo-buyer--*.png` in `docs/audit/2026-07-29-ux-audit/evidence/before/`. Console errors and failed requests were captured on every run.

**What reconciled (important positives before the findings):**
- Every scenario total equals the sum of its buckets to the cent, at all three points of the range (e.g. engineer_only@1 expected: 84,230.40 + 3,032.29 + 14,380.80 + 1,089.91 = **$102,733.40**, exactly the UI's $102,733). The arithmetic backbone is sound and deterministic.
- Export is genuinely gated on human review sign-off; the audit log is append-only with payload hashes; assumptions carry provenance labels (ASSUMPTION / HISTORICAL / CALCULATED); uncalibrated defaults are disclosed ("0 of 3 required logged outcomes"); stale pricing is disclosed both in-app and inside the export.
- Rework of AI output is priced at human fix rates, not token rates, and the UI says so — a conservative, credible choice.
- Marketing labels its numbers "Illustrative figures" / "ILLUSTRATIVE SAMPLE — FIXED DATA"; Jira is labeled "Available today" and GitHub "Roadmap"; I found no fake customers, logos, testimonials, or invented usage metrics on the pages I visited.

---

## Findings

### 05-cfo-01 — Cost composition is never shown: no per-bucket breakdown anywhere in the UI or the export
- **Severity:** major | **Confidence:** high | **App:** client
- **Affected task:** Understanding *why* one plan is cheaper; defending a number in a budget meeting.
- **OBSERVED:** Scenario cards show only a three-number total range and a resource list (`05-cfo-buyer--scenario-card-closeup.png`). The API response for the same analysis contains full per-bucket costs — labor, ai, mentor, reviewer, qa, securityReview, coordination, rework, each as O/E/P (verified in `/api/v1/analyses/cms5mi89l0027sfeoksbtxc94`). The "Technical details" expander exists only on rejected plans and shows constraint codes, not costs. The exported markdown report (approved analysis) contains only `expectedCost` per option — no buckets. Example of what stays hidden: ai_heavy@0.7's $20,500 expected total is $14,381 reviewer + $3,568 rework + $2,204 labor + $185 coordination + $162 AI tokens — i.e. 70% of the "AI plan's" cost is human review, and AI tokens are under 1%.
- **INTERPRETATION:** This hidden composition is the product's best financial story (honest accounting showing review dominates AI cost) and its most decision-relevant data. A CFO asked to pick between $76,548 and $20,500 will ask "what's in the number?" — and the UI cannot answer. The data already exists; it is purely a presentation gap.
- **Recommendation:** Add a per-bucket breakdown (table or stacked bar) to each scenario card or a compare view, and include the bucket table in exports.

### 05-cfo-02 — Labor rates, the budget, and deadlines are invisible in the UI, while the product's own sensitivity table says labor rates drive up to 100% of cost
- **Severity:** major | **Confidence:** high | **App:** client
- **Affected task:** Verifying the rate card and budget before signing a plan.
- **OBSERVED:** The Context hub (`05-cfo-buyer--planning-context.png`) lists resource profiles as "Mid-level engineers - 3× engineer (mid)" etc., with no rates. `/api/v1/context` for the same tenant returns full O/E/P rate bands per role (mid $70/82/95, senior $95/110/130, staff reviewer $120/140/165), a budget (`Portal v2 initiative, $250,000`), and a deadline (Fall conference GA, 2026-10-01) — none rendered anywhere I could find (context, capacity, analysis detail, settings). The Sensitivity table on every analysis states `labor_rates ... MAX COST IMPACT 100%`. The only rate visible in the entire app is the aside "avg $111/h" in one coordination assumption line.
- **INTERPRETATION:** The single largest cost driver is not inspectable by the person who must sign the number. "Every fact is versioned with provenance" (marketing /product) is true of the data model but not of what a buyer can see. The budget being invisible also means no plan card can show headroom vs. budget.
- **Recommendation:** Render the rate card (with provenance) in the Context hub Team section, show org budgets/deadlines in Organization, and reference budget headroom on scenario cards.

### 05-cfo-03 — Reviewer cost does not scale with scope: identical to the cent at 100% and 70% scope, materially distorting the "CHEAPEST" comparison
- **Severity:** major | **Confidence:** high (observation and mechanism); medium (whether intended) | **App:** client
- **Affected task:** Comparing full-scope vs reduced-scope plans; per-unit economics.
- **OBSERVED:** In the demo analysis, the reviewer bucket is **$14,380.80 expected in all six scenarios**, including at scope 70% ("lowest-priority work deferred"), while labor drops ~30% (engineer_only: $84,230 → $58,961). Source: `packages/core/src/plan/cost.ts:94` scales execution hours by `plan.scopePct`, but review-chain hours at `cost.ts:144` are priced unscaled. For ai_heavy@0.7, the unscaled reviewer bucket is ~70% of the plan's $20,500 total.
- **INTERPRETATION:** If work is deferred, its review should largely be deferred too. As modeled, scope-reduced plans carry full-scope review cost, overstating them (ai_heavy@0.7 by roughly a quarter) and silently reshaping which plan is "cheapest." Even if a fixed review rotation is the intended model, nothing in the UI says so, and a CFO who recomputes per-delivered-unit cost will find review cost per unit rising 43% at 70% scope with no explanation. This is the kind of quiet inconsistency that ends a finance evaluation.
- **Recommendation:** Either scale review hours with scope, or state explicitly on scope-reduced cards that the review rotation is a fixed weekly allocation independent of scope.

### 05-cfo-04 — The one arithmetic a CFO can check from the UI text is wrong: "across 4 people at avg $111/h" is not the average of the 4 people's rates
- **Severity:** moderate | **Confidence:** high | **App:** client
- **Affected task:** Spot-checking assumptions; trusting displayed derivations.
- **OBSERVED:** Assumption line on the analysis detail: "Coordination overhead: k=0.05 across 4 people at avg $111/h." The staffing is 3 mid-level ($82 expected) + 1 staff reviewer ($140 expected); the head-weighted average is **$96.50**, not $111. Source: `cost.ts:206-209` averages over resource *profiles* (2 entries: (82+140)/2 = 111) while `humanHeads` counts quantities (4). The computation itself uses the $111: 0.05 × 6 pairs × 111 × 32.73 weeks = $1,089.91, matching the API exactly — so coordination is overstated ~15% (≈$142 here) versus a per-head average.
- **INTERPRETATION:** Dollar impact is small; credibility impact is not. This is the only visible place the app shows its own arithmetic inputs, and the number fails a 30-second check. Also, the analysis-level Assumptions panel shows only the "4 people" variant even though ai_heavy scenarios internally carry "across 2 people" — the panel doesn't say which scenario an assumption belongs to.
- **Recommendation:** Weight the average by headcount (or print both count and basis), and scope scenario-specific assumptions to their scenario in the UI.

### 05-cfo-05 — The three-point cost/duration ranges are unlabeled, and the range semantics are never defined
- **Severity:** moderate | **Confidence:** high | **App:** client (marketing names what the product doesn't)
- **Affected task:** Quoting a number in a budget document.
- **OBSERVED:** Cards render "$54,224  **$102,733**  $200,135" on a slider with no "optimistic / expected / pessimistic" labels, tooltips, or aria text (verified in DOM: `05-cfo-buyer--scenario-card-closeup.png` and the extracted cost-block HTML). Marketing /product says scenarios come "with optimistic / expected / pessimistic cost and duration" — the product itself never says which number is which, nor what the bounds mean (percentiles? bounds of what distribution?). Durations show as "20.19w"; nothing states whether ranges are e.g. P10/P90.
- **INTERPRETATION:** A finance reader can guess the middle bold figure is expected, but a signed plan cannot rest on a guess, and an unlabeled ~4x cost spread ($54k–$200k) invites the worst reading. Sensitivity jargon has the same problem: "FLIP MULTIPLIER 0.50" and "MAX COST IMPACT 100%" are never defined in-app.
- **Recommendation:** Label the three points on the cards, add a one-line range definition (and what "flip" means) near the Sensitivity table or in a methodology popover.

### 05-cfo-06 — The Finance Analyst role cannot see AI spend (Usage) or the audit trail, yet can rewrite company context
- **Severity:** major | **Confidence:** high | **App:** client
- **Affected task:** Financial oversight: tracking AI spend vs policy limits; auditing decisions.
- **OBSERVED:** As finance@acme.test: /planning/usage → "Access restricted. Only administrators can view usage and policy limits." (`05-cfo-buyer--fin-usage.png`); /audit-log → "Only reviewers and administrators can read the audit trail." (`05-cfo-buyer--fin-audit-log.png`). Meanwhile the same role *is* allowed to import/replace company context ("Importing context requires the finance analyst or admin role" — shown to the blocked manager). As admin, Usage shows month-to-date spend $0.00, $50 allowance, $100 hard cap, 2 failed calls (`05-cfo-buyer--admin-usage.png`).
- **INTERPRETATION:** The permission design inverts a financial buyer's expectations: the finance persona can change rate inputs but cannot monitor actual spend or read the trail of who approved what. Marketing /product explicitly sells the "CFO / FINANCE PARTNER" on "auditable assumptions… in one brief." Failed pricing calls are also visible only to admins, with no explanation anywhere.
- **Recommendation:** Grant the finance role read access to Usage and the audit log (read-only), and reconsider whether context import belongs to finance alone.

### 05-cfo-07 — Two confidence numbers disagree everywhere: headline "0.75 (Moderate)" vs every scenario "0.58–0.59 (Low)", with the formula explained nowhere
- **Severity:** moderate | **Confidence:** high | **App:** client
- **Affected task:** Deciding how much to trust the recommendation; quoting a confidence level upward.
- **OBSERVED:** Analyses list, dashboard, and Decision queue show "Confidence 0.75 (Moderate)"; every scenario card in the same analysis shows 0.58–0.59 "(Low)" (`05-cfo-buyer--analyses-list.png`, `05-cfo-buyer--analysis-detail-full.png`). Source: analysis confidence = 0.4 × context completeness (1.0 here) + 0.6 × recommended-plan confidence (`packages/api/src/planning.ts:584-588`) → 0.752. No page explains the relationship. The same analysis simultaneously discloses "Effort estimates are uncalibrated defaults."
- **INTERPRETATION:** The blend is defensible, but presenting the blended, completeness-flattered number at every summary surface while the underlying estimate confidence is Low reads — to a skeptical buyer — like grade inflation. Which number goes in the board deck?
- **Recommendation:** Show one confidence with an on-hover decomposition (inputs completeness x estimate confidence), or label the headline "inputs 100% · estimate confidence low."

### 05-cfo-08 — Deadline risk is invisible on the recommended plan: pessimistic duration blows the stated 12-week deadline by 50% with no flag
- **Severity:** moderate | **Confidence:** high | **App:** client
- **Affected task:** Committing a deadline-bound plan.
- **OBSERVED:** Analysis "Deliver the client portal rebuild in 12 weeks": recommended ai_heavy@0.7 shows duration 5.89 / 11.78 / 17.98 weeks (`05-cfo-buyer--12wk-analysis-detail.png`). Engineer-only plans are honestly rejected "DEADLINE_EXCEEDED", but no candidate card marks the 12-week target on the duration range or notes that the upper part of the recommended range misses it. The card stack also reads "RECOMMENDED FASTEST BALANCED CHEAPEST" (four tags), with "BALANCED" here attached to a 4-agent AI-heavy plan.
- **INTERPRETATION:** Rejecting infeasible plans while staying silent about the recommended plan's own tail risk is selective honesty. A CFO reads $ ranges and week ranges the same way: what happens at the bad end, and did we promise a date we only hit in expectation? The "BALANCED" tag as a template-derived label, not a description, further muddies the comparison.
- **Recommendation:** Draw the deadline (and budget, once visible) as a marker on the range bars and state "expected meets target; pessimistic misses by ~6 weeks."

### 05-cfo-09 — The capacity board contradicts itself and the analyses: rounded tiles vs precise prose, "0% utilization" everywhere while plans warn of capacity wait, and an implausible "704.0 hrs/wk"
- **Severity:** moderate | **Confidence:** high (observed); medium (root causes) | **App:** client
- **Affected task:** Validating the absorption-ceiling story — the product's core number.
- **OBSERVED (`05-cfo-buyer--planning-capacity.png`):** (a) Tiles: demanded 4.2, over-capacity +1.0; prose in the same card: 4.15 and 0.95. (b) Utilization table: every role 0.0 assigned hrs/wk, "0%", "under utilized" — while every scenario card in the analyses warns "Some of this timeline includes capacity wait time... competing resource demand," and links here. (c) "Reviewer capacity: AVAILABLE 3.2 / REQUIRED HRS/WK 0.0" sits below a headline saying demand is 4.15. (d) "Intern-suitable work available: 704.0 hrs/wk" — for a backlog whose entire intern-suitable share is more plausibly 704 total hours; two interns supply 80 hrs/wk.
- **INTERPRETATION:** The absorption ceiling (77%, binding constraint named) is the product's signature and its explanation text is genuinely good. But a buyer sent here by a "capacity wait" warning finds a board showing nobody assigned to anything and "required 0.0" — the numbers on one screen don't agree with each other or with the warnings that link to it. The "hrs/wk" label on 704 looks like a unit error.
- **Recommendation:** Reconcile the rounding within a card, populate assigned hours from active plans (or label the table "no committed plan yet"), and audit the 704 figure's units.

### 05-cfo-10 — The pricing-freshness warning is permanent and dead-ended: refresh always fails, and the token prices in use are not viewable
- **Severity:** moderate | **Confidence:** high (behavior in this environment) | **App:** client
- **Affected task:** Relying on AI cost figures; clearing a data-quality warning before sign-off.
- **OBSERVED:** Every dashboard and analysis shows "Pricing update overdue... Refresh before relying on final cost estimates." Clicking "Check for updates" yields "Pricing could not be refreshed. Try again." with no reason (`05-cfo-buyer--pricing-check-updates.png`). `pricingFetchedAt` is 2026-07-10 — 19 days stale. Admin Usage shows "FAILED CALLS 2" with no detail. There is a `/api/v1/pricing/models` endpoint but no UI page showing the token prices actually used in the math.
- **INTERPRETATION:** Disclosing staleness is exactly right (and it carries into the export warnings — good). But a warning that can neither be resolved nor investigated in-product trains users to ignore it, which is worse than no warning. That said, the *materiality* is tiny (sensitivity: ai_model_price max cost impact 0–0.2%) — and the UI never says that either, which would be the honest reassurance.
- **Recommendation:** Show the pricing snapshot (models, $/1M in/out, fetched-at) and the failure reason; add "estimated impact of stale pricing: <1% of totals" next to the warning.

### 05-cfo-11 — Marketing homepage: "-$412k VS. NAIVE PLAN" cannot be reconciled with any figures shown, and the absorption ceiling changes units between pages (1.4x vs 57%)
- **Severity:** moderate | **Confidence:** medium (I may be missing an off-screen definition, but none is on the page) | **App:** marketing
- **Affected task:** First-touch credibility check by a finance reader.
- **OBSERVED (`05-cfo-buyer--mkt-home.png`, `05-cfo-buyer--mkt-sample-stage10.png`):** Homepage tiles: "1.4x ABSORPTION CEILING", "Dec 12 EXPECTED DELIVERY", "-$412k VS. NAIVE PLAN", with options AI-heavy $3.4M (rejected), Balanced hybrid $3.9M (recommended), Engineer-only $5.6M (rejected). No pair of displayed totals differs by $412k, and "naive plan" is undefined. The /sample-analysis walkthrough of the same story says "Review capacity supports **57%** of the proposed AI-heavy plan"; the homepage says review capacity "caps agent output at **1.4x**"; the in-product demo uses "supports 77%". 1/1.4 ≈ 71%, matching neither.
- **INTERPRETATION:** Everything is labeled illustrative — good — but illustrative numbers must still reconcile internally; a CFO's first instinct is to check the delta, and it fails. Two different unit framings of the flagship concept (a multiplier on the homepage, a percentage in the sample and product) make the ceiling feel unstable rather than computed. Recommended plan being $500k *more* than the cheapest displayed option while a green "-$412k" sits above it compounds the confusion.
- **Recommendation:** Define "naive plan" on the tile (e.g. "vs. uncapped AI-heavy plan after schedule slip") and make the delta derivable from shown figures; standardize ceiling framing on the percentage the product uses.

### 05-cfo-12 — The exported "Markdown" brief is not the boardroom document the product promises: raw JSON blocks, unformatted dollars, and a "Ranked options" list that isn't ranked
- **Severity:** moderate | **Confidence:** high | **App:** client
- **Affected task:** Taking the plan to a budget meeting; export history/audit review.
- **OBSERVED:** The markdown export (approved analysis) renders assumptions, sensitivity, and options as fenced raw-JSON blocks; dollars appear as "$36215.14 (range $19195.13-$73280.26)" (vs the UI's "$36,215"); "## Ranked options" lists options in template/generation order (engineer_only first, the recommended plan last) with no rank criterion; no per-bucket costs (see 05-cfo-01). The Reports page (`05-cfo-buyer--planning-reports.png`) lists each export as FORMAT + timestamp + a raw CUID ("cms5lp9ym0003sfeo2bdlqs56") in the "RECOMMENDATION" column — no goal name, no amount, no exporter identity. The audit log similarly shows truncated opaque actor/target IDs ("cms5ilib") with no name resolution (`05-cfo-buyer--reviewer-audit-log.png`).
- **INTERPRETATION:** The gating, the disclaimer ("Decision support only..."), and the embedded warnings are genuinely strong. But the artifact a CFO would actually staple to a budget request is half machine-payload, and the export/audit trails are keyed on identifiers no human can review without database access. Auditability in substance, not yet in presentation.
- **Recommendation:** Render human tables (with formatted currency and the bucket breakdown) in markdown exports; show goal, recommended option, expected cost, and exporter in Reports; resolve actor names in the audit log.

### 05-cfo-13 — Small trust abrasions: 32 duplicate assumption lines, HTTP-409 language shown to users, "DOMINATED BY 1", internal IDs in the decision queue
- **Severity:** minor | **Confidence:** high | **App:** client
- **Affected task:** Reading an analysis without friction.
- **OBSERVED:** (a) The Assumptions panel lists the identical AI-cost line 32 times (DEMO-2 … DEMO-33) (`05-cfo-buyer--analysis-detail-full.png`). (b) Attempting export on an unapproved analysis shows "Conflict — This change conflicts with the current state of the data." above the real message "Human review is required and unresolved. Final report export is blocked." (`05-cfo-buyer--export-pending-attempt.png`). (c) Badge "DOMINATED BY 1" (the dominating scenario's name is in the data but not shown). (d) Decision queue shows "Recommended: balanced_hybrid" — internal template ID instead of the human label. (e) Reviewer's "REASON CODE" field asks the user to hand-type "a machine-readable category."
- **INTERPRETATION:** None of these blocks a task; together they make the instrument feel engineering-grade rather than finance-grade. The 409 leak is the only one that actively misleads ("conflicts with the current state of the data" suggests a data race, not a review gate).
- **Recommendation:** Deduplicate assumption lines ("AI cost for 32 packets: ..."), suppress the generic conflict copy when a specific reason exists, name the dominating scenario, use human plan labels in the queue, make reason codes a select.

### 05-cfo-14 — Marketing promises "contractor mixes"; the product's scenario set contains none
- **Severity:** minor | **Confidence:** medium (may exist for other backlog shapes; not present in any analysis I could generate or view) | **App:** both
- **OBSERVED:** /product: "Engineer-heavy, AI-heavy, hybrid, and contractor mixes are ranked..." All analyses observed contain engineer_only, ai_heavy, balanced_hybrid, and intern_friendly templates only; the recompute form offers no contractor option; contractors appear only inside remediation prose for rejected intern plans.
- **INTERPRETATION:** Given this product's (correct) insistence on not claiming unsupported capabilities, a scenario family named on the product page should be observable in the product, or the copy should drop it.
- **Recommendation:** Remove "contractor mixes" from /product until a contractor template ships, or ship it.

---

## Journeys tested

1. Manager login → dashboard → analyses list → demo analysis detail (assumptions, scenario cards, rejected plans, sensitivity, recompute form, export panel, log-actuals panel).
2. Full recomputation of all 6 scenarios x 3 range points from bucket-level API data; cross-check vs UI totals (all reconciled) and vs engine source.
3. Export flow: blocked on pending analysis (gating verified) → successful markdown + JSON export of approved analysis → Reports history.
4. Pricing freshness: "Check for updates" on dashboard (fails), staleness propagation into analysis + export warnings.
5. Capacity board: absorption ceiling, utilization table, intern planning, reviewer capacity; cross-check vs analysis warnings.
6. Context hub as manager (read-only, no rates) and finance (import enabled); context API rate card/budget comparison.
7. Finance analyst login → usage (blocked), audit log (blocked), reviews queue, reports, team settings (blocked), analysis detail.
8. Admin login → usage page (spend vs caps). Reviewer login → audit log (hash-chained trail), analysis detail review panel (approve/reject/override/request-info with reason codes).
9. 12-week deadline analysis: deadline rejections vs recommended plan's pessimistic overshoot.
10. Marketing: home, /product, /safety, /sample-analysis with the full staged sample run to its final recommendation; reconciliation of all displayed dollar figures.

## Limitations / uncertainty

- Shared, heavily loaded dev environment: other audit sessions were mutating the same tenant while I worked (review decisions, exports, and recomputes appeared in the audit log mid-session; pending-review counts changed under me). Page-load failures (ERR_CONNECTION_RESET, a 180s timeout on /planning/capacity, 51s /api/health) and one webpack/hydration pageerror are attributed to the dev servers under concurrent load, not to the product, and are not findings.
- I did not run a recompute-with-overrides or submit a review decision myself, to avoid polluting a shared tenant more than my exports already did (my 3 export records appear in Reports/audit log).
- The "Load demo project" action was not re-triggered (demo data already existed); I did not test Jira sync (no Jira instance) or the accept-invitation flow.
- Finding 05-cfo-03 (reviewer cost scope-invariance): the mechanism is certain (source + to-the-cent evidence); whether it is an intended fixed-rotation model or a bug is a product-owner question — either way the UI explains nothing.
- Marketing figures are explicitly illustrative; my findings there concern internal reconciliation, not accuracy claims.

## Disagreement-risk notes (where other reviewers may reasonably differ)

- **Severity of 05-cfo-03 and 05-cfo-04:** others may rate these lower because dollar impacts are small and the demo data is illustrative. My persona weighs "a checkable number that fails the check" heavily, because that is precisely the test a finance buyer runs.
- **05-cfo-06 (role gating):** a security-minded reviewer may defend admin-only Usage as least-privilege. I judge it against the marketed CFO persona; both positions are defensible.
- **Intern-pod scenarios:** I do **not** flag "Intern pod (2) with mentor and structured review" as banned intern-vs-AI positioning — it is a capacity-planning staffing route with honest mentor-capacity constraints, not a comparative pitch. Another reviewer might read it as a remnant of the old positioning; the marketing site contains no intern-vs-AI comparison, which supports my reading.
- **Confidence blending (05-cfo-07):** some will see 0.4/0.6 completeness blending as reasonable and the finding as pedantic; my concern is the *unexplained* coexistence of "Moderate" and "Low" on the same screen, not the formula.
- **The unlabeled O/E/P sliders (05-cfo-05):** a visual-design reviewer may prefer the clean cards and consider labels clutter; I consider unlabeled money ranges disqualifying in a finance artifact.
- The recommended-vs-cheapest gap ($43,458 recommended vs $20,500 cheapest, +112%) is explained only by tags and a risk number; I stopped short of calling the recommendation itself wrong (risk 0.28 vs 0.39 is a defensible trade), but another reviewer might file "no visible rationale for paying 2x" as its own major finding; I fold it into 05-cfo-01/05-cfo-12 (composition and explanation gaps).
