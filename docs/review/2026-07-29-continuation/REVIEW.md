# Continuation review — marketing restore + synthetic-Jira evaluation (2026-07-29)

Branch: `reposition/hybrid-capacity-planning`. Nothing pushed, merged, or
PR'd. All work is in logical local commits listed at the end.

---

## 1. Marketing: restored from origin/staging, reworded from product truth

### What was restored

`git fetch origin && git restore --source origin/staging -- apps/marketing`
(commit `4bf7642`) — the staging design verbatim: layout, hero grid with
firefly animation, staged sample-demo choreography, motion timing,
interactions, theme system. Files that existed only in this branch's
newer marketing implementation were removed with it (absorption-flow
hero, hero motion pause toggle).

Marketing-owned files outside `apps/marketing` restored with it:
`apps/marketing/vercel.json` + `scripts/vercel-ignore-marketing.sh`
(staging's Vercel deploy config references the script; both are
exclusively marketing deployment files). No client, API, DB, core,
eval, infrastructure, or shared-package code was restored or modified.

### What was reworded (commit `7eb888c`), and why

Copy-only pass against the current repository, product behavior, and
`docs/strategy/hybrid-capacity-planning.md` (the founder-approved
source of truth):

- **Hero + metadata**: "The Architecture of Efficiency" (pre-pivot) →
  "AI ships faster than you can absorb." with the hybrid
  capacity-planning value proposition. Gradient-text animation and
  timing untouched.
- **Slack removed everywhere.** Staging claimed "reads your Jira and
  Slack activity" and showed a "Slack Enterprise" integration card; the
  Slack integration exists only as a mock. The integrations grid now
  shows Jira Cloud ("Available today: read-only backlog sync…", which
  is what `packages/api/src/jira-sync.ts` actually does) and an honest
  "Roadmap: GitHub & AI-tool usage" card.
- **Sample analysis**: staging's per-ticket "AI vs engineer vs hybrid
  routing" demo (built on the deleted legacy `runDecisionEngine`) became
  a quarter-planning walkthrough over three labeled-fictional synthetic
  workspaces (deadline-bound, budget-capped, policy-bound). The staged
  idle→scan→assess→result choreography, durations, and transitions are
  staging's own; only strings and row data changed. The data lib is
  static and engine-free on purpose, so the marketing site cannot imply
  it runs live analyses.
- **Personas/roles**: demo-request roles and use-case cards return to
  the repositioned buyer set (VP Eng/CTO, Eng Ops, CFO, Founder,
  reviewer).
- **Pages re-added on staging primitives**: `/methodology` (the cost
  model: buckets, accounting principles, known simplifications — all
  constants verified against `DEFAULT_PLAN_COST_CONFIG`) and the
  branded 404.
- **No invented customers, results, testimonials, accuracy claims, or
  integrations.** Sample figures are labeled illustrative/fictional on
  every surface.

### Animation confirmation

Animation/motion files were **not redesigned**. Exact changes to
animation-adjacent files, all accessibility-gating only:

| File | Change |
|---|---|
| `interactive-grid-pattern.tsx` | firefly flashes not scheduled under `prefers-reduced-motion` (static grid stays) |
| `animated-gradient-text.tsx` | one class name added so a CSS reduced-motion rule can stop the shimmer |
| `globals.css` | the reduced-motion rule + the light-mode gold-ink text token |
| `tailwind.config.ts` | `text-gold` maps to the ink token (WCAG 1.4.3; dark mode identical since ink = accent there) |

The gold-ink token is the one deliberate visual deviation from staging,
light theme only: staging's gold text on white measures ~2.2:1 and
fails WCAG AA. Same solution the earlier audit adopted (BL-02).
Also: footer gained nav links (staging hides header nav on mobile with
no menu — the footer is the fallback), and the CTA default says
"quarter" instead of "task".

### Marketing verification (commit `3d91cb7`)

All 7 routes + branded 404 return 200 with zero console errors; every
internal link resolves; reduced-motion verified (demo skips to result,
0 flash rects scheduled, gradient `animation: none`); one-`h1`-per-page
and labeled-fields probes clean; mobile 375px sweep; production build
green (11 routes). Media: 8 screenshots + 2 short videos in
`docs/review/2026-07-29-continuation/media/` (~4 MB total).

Note: `next start` (production mode) intentionally fails closed without
Resend/reCAPTCHA secrets (`src/lib/env.ts`); interactive verification
ran on the dev server, the production build itself is verified by
`next build`.

## 2. Existing benchmark — state before this continuation

Reproduced exactly as documented in `docs/audit/2026-07-29-ux-audit/FINAL-REPORT.md`:
185/185 eval tests green (invariants, monotonicity, sensitivity,
calibration holdout, goldens, benchmark vs committed baseline);
benchmark `current.json` matched `baseline.json` (12 dev cases, 60-seed
corpus, 0 invariant failures). Nothing from the prior work was deleted
or replaced; the synthetic-Jira system below extends it.

## 3. Synthetic-Jira evaluation design (commit `db751d3`)

8 hand-authored synthetic workspaces (`packages/evals/src/jira-workflow/`),
every workspace name prefixed SYNTHETIC and every issue labeled
`synthetic-fixture`, built into real Jira REST v3 JSON (ADF
descriptions, issuelinks, story-point custom fields) so the production
mapper (`mapJiraIssue`/`flattenAdf`) and Jira client (pagination
included) run unmodified:

| Workspace | Set | Deliberate challenge |
|---|---|---|
| payments-platform (34 issues) | dev | deadline quarter; senior review capacity should bind |
| data-migration (26) | dev | budget cap; mechanical AI-suitable work + accuracy-critical core |
| mobile-release (24) | dev | messy backlog: vague one-liners, missing estimates, duplicate pair, stale Done item, MOB-311↔312 dependency cycle |
| platform-sre (22) | dev | single senior reviewer; interns gated on mentor hours |
| security-compliance (20) | regression | HIPAA; policy keeps agents off most work |
| greenfield-prototype (16) | regression | signal-starved: no estimates, no history, review capacity undeclared |
| ecommerce-replatform (30) | holdout | deadline + budget both near-binding; full labor mix |
| ml-experimentation (18) | holdout | research-vs-engineering profiling nuance |

Dev is iterated on; regression pins behavior; **holdout is only run
after changes are finalized and never tuned against**. Objective
expectations (`expectations.ts`) exist only for clear-cut labels and are
never shown to evaluator agents.

The harness (`packages/evals/scripts/jira-workflow-*.ts`) drives the
actual product services against Postgres per workspace: context import →
Jira connect/sync over injected HTTP → `createPlanningAnalysis` (both
the deterministic `workItemSource` path and the real-LLM `backlogText`
path) → review approval → report export, plus determinism reruns,
objective checks, evaluator packets, and full provenance
(fixture/prompt/engine versions, model id, git commit, tokens, runtime).

**Honest scope:** the injected transport means these runs prove nothing
about live Jira Cloud authentication or API behavior, and synthetic
fixtures prove nothing about real-world forecasting accuracy.

## 4. Improvement cycles (evidence-first, measured)

### Baseline (committed: `results/jira-workflow/baseline-jira-only`)

On the product as it stood, **5 of 6 dev+regression workspaces ended in
"no viable plan"** on the Jira path, and the sixth recommended
engineer-led-at-70%-scope in a migration org built for hybrid work.

### Cycle 1 — deterministic planning layer (commit `bf19980`)

Four objective defects, each with a regression case in
`packages/evals/src/scope-review.test.ts`:

1. **scopePct never scaled review hours** (schedule or cost): a
   70%-scope plan carried 100% review load; 30% scope cut moved
   reviewer-bound durations ~1%.
2. **Review blocked execution**: review steps marked the whole reviewer
   resource busy, so dual-role senior pools stalled all execution while
   any review ran (payments: 32.3wk for a ~15wk backlog).
3. **Review rotations staffed at quantity 1**: a 4-senior rotation
   scheduled at a quarter of its capacity — the plan-local half of the
   reviewer mismatch the prior audit documented as unresolved.
4. **Dependency cycles masked** as "No composition template is
   applicable"; now named ("Dependency cycle in the backlog:
   MOB-311 -> MOB-312 -> MOB-311…").

Measured effect (committed: `results/jira-workflow/cycle1-jira-only`):
payments 0→6 viable candidates, platform-sre 0→3, security-compliance
0→4; mobile-release now names its cycle; greenfield still fails
honestly (review capacity genuinely undeclared — a product question,
not an engine bug). Engine benchmark: `deadline_bound` 4→5 candidates;
recommendations unchanged on all 12 dev cases; 60-seed corpus still 0
invariant failures; goldens/baseline regenerated deliberately and the
diff reviewed. Full suite 201/201 green.

### Cycle 2 — AI layer (commit `030e5c0`)

The first real-model run of the pasted-backlog path failed 100% of
normalizer calls. Two objective defects, invisible under the scripted
mock provider:

1. Prompts said "match the requested schema" but never showed the model
   the schema → exact wire shapes now stated in both prompts;
   `PROMPT_VERSION` → planning-v3.
2. Normalizer output was capped at the client's 4096-token default →
   realistic backlogs truncated mid-JSON; now 32k with a matching
   timeout.

After the fix: probe workspace runs the full real path green
(claude-sonnet-4-5, 17 calls, 22.7k tokens) with sane profiles.

### Cycle 3 — presentation layer (commit `30fd6d1`)

Driven by the updated mandate plus an emphasis inventory of the client
(~190 simultaneously emphasized elements on analysis detail):

- The exported brief now leads with **Decision → why → primary tradeoff
  (quantified vs the strongest alternative) → next action**; provenance
  moves to the end; the duplicated disclaimer collapses to one line.
- Client analysis surfaces calmed: per-card capacity notes lose their
  gold boxes (the deadline-risk callout stays, once, on the recommended
  card); the "Pareto optimal" badge is gone (only dominance is
  flagged); the 5-sentence card legend becomes one line + a disclosure;
  healthy pricing is one quiet line; confidence-band thresholds move to
  a tooltip. Math, audit attribution, risks, and disclosures intact.

## 5. Real-model pipeline run + agent-to-agent review

Run `results/jira-workflow/cycle2-full` — dev+regression, both paths,
×2 rerun consistency. Model **claude-sonnet-4-5** (managed Anthropic),
prompt `planning-v3`, fixtures 1.0.0, at commit `030e5c0`. 148 metered
LLM calls, ~196k tokens, ≈$1.77, ~30 min wall.

| Workspace | Jira path (deterministic) | Pasted path (real LLM) | Agree? |
|---|---|---|---|
| payments-platform | engineer_only@0.7 | engineer_only@0.7 (35 calls) | yes |
| data-migration | ai_heavy@0.7 | engineer_only@0.7 | **no** |
| mobile-release | fails: names MOB-311↔312 cycle | fails: normalizer also finds the cycle | yes |
| platform-sre | engineer_only@0.7 | fails: LLM review-intensity + security profiles reject all plans | **no** |
| security-compliance | balanced_hybrid@0.7 | engineer_only@0.7 | direction-consistent |
| greenfield-prototype | fails (0 review capacity) | fails (same) | yes |

Measured findings:

1. **Ingestion path changes the answer.** LLM profiling systematically
   raises review intensity (0.5–0.9 vs the 1/3 default) and security
   sensitivity (never lowers — by design), pushing recommendations
   toward engineer-led or into policy rejection. Neither path is
   "wrong"; the divergence itself is the finding — Jira-synced items
   currently get heuristic profiles, pasted items get LLM profiles.
2. **Decision-stable, detail-noisy reruns.** 6/6 workspaces produce the
   identical recommendation, item count, and confidence on a fresh
   LLM rerun; scenario numbers, warnings, and clarification wording
   drift. Deterministic-path reruns are value-identical.
3. **Defense-in-depth works where it can.** `AI_ON_SECURITY_SENSITIVE`
   fires on the LLM path when profiles route sensitive items to
   agents; templates could be policy-aware at drafting time to offer
   viable alternatives instead of rejections (logged, not fixed —
   cycle budget spent).
4. All 45 objective checks pass on this run, including the profiling
   bounds that the deterministic path cannot satisfy.

The blind agent-to-agent review (VP Eng + EM per workspace, separate
synthesis; simulated reviewers, directional only) ran twice with fresh
reviewers each time — `reviews-cycle2-jira.json` on the old output
format, `reviews-cycle3-jira.json` on the regenerated decision-first
packets — including explicit verbosity / noise / scanability /
decision-clarity judgments (of 12 reviews):

| Presentation judgment | cycle 2 (old) | cycle 3 (new) |
|---|---|---|
| too verbose | 7 | **2** |
| easy to scan | 4 | **9** |
| decision immediately clear | 6 | **10** |
| visually/conceptually noisy | 12 | 11 |

Verdicts stayed 12/12 "would not use" in both rounds: the surviving
blockers are substantive — plans built from uncalibrated default
estimates, missing per-item effort on unpointed issues, an
uninterpreted risk metric, token-only AI-labor costing that reads as
"$0 engineering labor", and unspecified @0.7 scope composition.
Simulated senior reviewers refuse to sign off on exactly the maturity
gap the repo already documents (no real logged outcomes). The loop
stopped at the mandated three cycles; those items are the forward
backlog, most of them gated on real data.

**Holdout (`results/jira-workflow/holdout-final`, run once, never
tuned against):** both workspaces viable on both paths;
ecommerce-replatform agrees across paths (engineer_only@0.7);
ml-experimentation reproduces the dev-set path divergence
(jira ai_heavy@0.7 vs LLM-profiled engineer_only@0.7) — the finding
generalizes. One profiling bound failed on holdout (MLX-801 research
spike scored above the authored 0.5 AI-suitability ceiling even with
LLM profiling); reported, not tuned. Holdout blind reviews repeat the
dev-set substantive verdicts.

## 6. Updated benchmark results

- Engine suite: **201/201** (was 185/185; +9 fixture-structure tests,
  +7 cycle-1 regression cases).
- Benchmark headline: `deadline_bound` 4→5 candidates; all 12 dev-case
  recommendations unchanged; 60-seed corpus 0 invariant failures;
  goldens/baseline regenerated deliberately (reviewed diff: durations
  shorten for dual-role reviewer orgs).
- Synthetic-Jira dev+regression: baseline 1/6 viable → cycle 1 4/6
  viable + 2 honest failures (named cycle; undeclared review capacity).
- Package suites: api 127, client 263, core 93, contracts 23, ai 23,
  marketing 78 — all green at the close-out commit.

## 7. Customer-facing UX

What changed and what deliberately did not: see cycle 3 above. Nothing
from the evaluation internals (evaluator transcripts, fixture labels,
benchmark mechanics, prompt content) is exposed in the product. The
known ranking finding — the balanced pick can prefer a 70%-scope plan
when no constraint forces the cut — is documented here for a future
cycle rather than patched into the UI.

## 8. Limitations — read before quoting any number

- All Jira workspaces are synthetic; distributional match to real
  backlogs is unknown. **No claim of real-world forecasting accuracy is
  made or supportable.**
- The Jira transport is injected; production Jira Cloud auth/sync is
  **not** validated by any of this.
- VP/EM reviewers are simulated (same model family as the profiler);
  their feedback is directional, not customer validation.
- Cost-model constants remain asserted, not empirically fitted; the
  calibration loop still has no real logged outcomes.
- The deterministic path assigns default AI-suitability heuristics to
  Jira-synced items (no profiling); this gap is measured and visible in
  the objective checks by design.

## 9. What requires real Jira / real customers

- Live Jira Cloud authentication, JQL behavior, rate limits, webhook
  strategy.
- Any accuracy claim (cost, duration, rework): needs the Log-actuals
  flow fed by real delivery outcomes.
- Whether real VPs/EMs weigh the same issues the simulated reviewers
  did.
- AI-profiling quality on real (messier, longer, org-specific) issue
  content.

## 10. Reproduce everything

```bash
docker compose up -d postgres
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"

# Existing engine benchmark + all package tests
pnpm --filter @cba/evals test          # 201 tests incl. jira fixtures + cycle-1 regressions
pnpm -r test                           # all packages (db-backed suites need DATABASE_URL)

# Synthetic-Jira workflow — deterministic legs (no key needed)
pnpm --filter @cba/evals run jira:run -- --sets=dev,regression --paths=jira

# Full run with the real model + rerun consistency (never commit the key)
export ANTHROPIC_API_KEY=...           # from apps/client/.env.local
pnpm --filter @cba/evals run jira:run -- --sets=dev,regression --consistency=2

# Blind simulated reviews + synthesis, then the human-readable rollup
pnpm --filter @cba/evals run jira:evaluate -- --run=results/jira-workflow/<runId> --tag=<tag>
pnpm --filter @cba/evals run jira:report -- --run=results/jira-workflow/<runId>

# Marketing
pnpm --filter @cba/marketing test && pnpm --filter @cba/marketing build
pnpm dev:marketing                     # http://localhost:3001

# Client (seeded demo tenant: admin@acme.test etc.; password printed by db:seed or SEED_DEMO_PASSWORD)
pnpm db:seed && pnpm dev:client        # http://localhost:3000
```

## 11. Marketing release-blocker (reported mid-continuation) — root cause and closure

Reported: "the marketing site appears broken beyond the homepage."
Diagnosis: running `next build` while `next dev` served the site
corrupted the shared `.next` directory (stale webpack chunk map →
`Cannot find module './NNN.js'`, 500s on non-warm routes). Reproduced
deliberately, then fixed durably: production builds now write to
`.next-build` (`distDir` keyed on NODE_ENV) — verified by rebuilding
while the dev server was live with all routes staying green. Page code
was never at fault.

The mandated agent loop ran once: browser QA (all routes 200 direct
load desktop+mobile, journeys pass, favicon 404 found) + independent
UX review → synthesis → repair commit (`c2e3231`: favicon from the
brand mark; ceiling % in the sample payoff; "Vs. AI-heavy realistic
cost"; "Why the numbers hold up"; "One cost function..."; fiction
labeling and /safety trims) → fresh QA (all pass, zero attributable
console errors) + fresh UX ("calm & clear... ship it"). Preserved
disagreement for the founders: staging's mobile header hides nav with
no menu (footer nav is the fallback); the UX reviewers call it the top
usability issue, but adding a menu would redesign the protected
header. Animation code remained byte-identical to staging throughout
(the earlier reduced-motion additions were reverted on instruction;
note: staging's grid fireflies and gradient shimmer therefore do not
honor prefers-reduced-motion — the sample demo's own reduced-motion
skip is staging code and still works).

## 12. Final verification (all at the close-out commit)

- Suites: core 93, contracts 23, ai 23, evals 201, integrations 12,
  pricing 17, marketing 78, api 127, db 10, client 263 — all green.
- Builds: marketing (11 routes) and client production builds green.
- Deterministic rerun checks: identical on every workspace (committed
  `jira-determinism.json` per workspace).
- Seeded product workflow: seed → login (manager@acme.test) → Load
  demo project → analysis detail (calm surface verified: 0 gold
  callout boxes, no Pareto badges, legend disclosure, quiet pricing
  line) → capacity board ("Supports 77% of proposed AI output") →
  review/export panels present; zero console errors.
- Media (7 files, ~2.5 MB): 3 marketing screenshots + 1 sample-run
  video (fresh post-repair verification) + 3 product screenshots.

## 13. Commits in this continuation

| Commit | What |
|---|---|
| `4bf7642` | marketing: staging implementation restored verbatim |
| `7eb888c` | marketing: wording rewritten from product truth |
| `3d91cb7` | marketing: footer nav fallback, quarter CTA, first verification media |
| `db751d3` | evals: synthetic-Jira fixtures + harness + honest baseline |
| `bf19980` | core: cycle 1 — scope-consistent review, review lanes, pooled rotations, named cycles |
| `cd24058` | evals: harness docs; pricing snapshot refreshed |
| `030e5c0` | ai: cycle 2 — wire schemas stated in prompts; normalizer output budget |
| `e744cfc` | marketing: staging animation code restored exactly; conciseness pass; evaluator presentation judgments |
| `30fd6d1` | api+client: cycle 3 — decision-first brief; calmed analysis surfaces |
| `bdd2b6c` | evals: cycle2-full real-model run + blind reviews; packet/evaluator harness fixes |
| `c2e3231` | marketing: release-blocker root-cause fix + QA-loop repairs |
| `d1749d7` | docs(review): final marketing evidence (3 shots + 1 video) |
| `4653110` | evals: cycle-3 fresh blind reviews (before/after presentation) |
| (final)  | docs(review): holdout results, this document, product evidence |
