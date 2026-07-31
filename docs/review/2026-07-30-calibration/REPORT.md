# Calibration readiness and real-pilot evidence (2026-07-30)

Phase A on `reposition/hybrid-capacity-planning`; Phase B on
`pilot/calibration-readiness` (branched from the repaired Phase A HEAD).
Nothing pushed, merged, or PR'd; working tree clean.

Evidence kinds, kept separate throughout: **deterministic arithmetic
correctness** (engine suites, goldens, byte-identical reruns) ·
**pricing correctness** (pinned-snapshot tests) · **formula-version
reproducibility** (new: pinned cost config + engine version stamps) ·
**historical replay correctness** (fixture proofs only; no real
Atlassian history) · **sensitivity** (what-if probes) · **calibration
readiness** (the machinery is in place and tested) · **observed
calibration** (none exists — zero real outcomes are logged) ·
**synthetic-Jira evidence** (fixture workspaces through real services) ·
**simulated reviewer feedback** (audit/review agents — directional, not
customers) · **real Jira validation** (none) · **real customer
evidence** (none) · **real-world forecast accuracy** (none; no such
claim is made anywhere in the product).

---

# PHASE A — CI standalone-output failure

**Root cause.** The client distDir split (`ab363bb`) moved production
builds to `.next-build` so `next build` cannot corrupt a running dev
server's `.next` — but three consumers of the old path were never
updated. CI's "Verify standalone output" tested
`apps/client/.next/standalone/apps/client/server.js` (a path the
production build no longer writes), the Dockerfile copied
`.next/standalone` and `.next/static` (so the Railway image would have
shipped without the freshly built server), and `.dockerignore` excluded
`.next` but not `.next-build`. The overnight VERIFICATION.md claim #11
("no `.next` path references anywhere") is disproved by this.

**Configured distDir**: `NODE_ENV === "production" ? ".next-build" :
".next"` (`apps/client/next.config.ts:16`).
**Old verification path**: `apps/client/.next/standalone/apps/client/server.js`.
**Corrected verification**: `pnpm --filter @cba/client verify:standalone`
runs `apps/client/scripts/verify-standalone.mjs`, which derives the
expected path from `next.config.ts` itself (distDir +
outputFileTracingRoot, loaded under the same env `next build` uses), so
the check cannot drift from the config again. The Dockerfile's three
hardcoded paths collapse into one `CLIENT_DIST_DIR=.next-build` build
arg (documented against the config; COPY cannot execute TypeScript).

**Files changed**: `.github/workflows/ci.yml`, `Dockerfile`,
`.dockerignore`, `apps/client/package.json`,
`apps/client/scripts/verify-standalone.mjs` (new),
`apps/client/next-env.d.ts` + `tsconfig.json` (Next's own regeneration
for the split, matching what apps/marketing already committed).

**Exact local CI-equivalent** (Windows lacks the symlink support
standalone tracing needs, so the faithful run is a Linux container —
the same class of environment as CI and the Dockerfile):

```bash
git archive HEAD | tar -x -C <staging-dir>
docker run --rm -v <staging-dir>:/src:ro -w /work node:22 bash -c '
  cp -a /src/. /work/
  corepack enable && corepack prepare pnpm@9.15.0 --activate
  pnpm install --frozen-lockfile
  pnpm --filter @cba/db generate
  pnpm --filter @cba/client test
  NEXT_STANDALONE=1 NEXT_TELEMETRY_DISABLED=1 pnpm --filter @cba/client build
  pnpm --filter @cba/client verify:standalone'
```

**Verification**: container run green end to end (install, generate,
265/265 client tests, standalone build, verify finds
`apps/client/.next-build/standalone/apps/client/server.js`); both local
dev servers still served 200 after a production build (dev/prod split
intact). Re-verified on the final Phase B HEAD (299/299 client tests,
same standalone path found).

**CI repair commit**: `e521e39` on `reposition/hybrid-capacity-planning`.

---

# PHASE B — calibration readiness

## Investigation structure

Baseline exploration (read-only agent; findings in `BASELINE.md`), then
three independent pre-design auditors run concurrently (≤3 at a time):
**A. statistical validity** (quantified every claim: sampling variance
of small-n medians, duplicate-window breakdown, coverage CIs),
**B. historical replay / data integrity** (traced every channel through
which a stored analysis's meaning could drift), **C. design-partner /
VP-Eng** (walked the real surfaces; separately audited the marketing
sample against its own data). Design decisions in `DESIGN.md`. After
implementation: a fresh adversarial verifier (attacked 10 claims with
live DB probes) and a fresh design-partner reviewer (neither saw the
implementation happen). One repair cycle used (of the two allowed); the
second was not needed — all verified holes closed in cycle 1 and the
full workspace re-ran green.

## Previous claims confirmed / disproved

Confirmed by fresh, independent verification: analyses immutable
(append-only recompute), pricing pinning under moved snapshots,
deterministic reruns, scope-aware predicted effort, median robustness,
holdout non-degradation, tenant isolation of analyses/reviews/reports.

Disproved: overnight #11's "no `.next` path references anywhere"
(Phase A); "calibrated from N logged outcomes" as evidence of
calibration (the N counted duplicate re-logs of one project — the
repo's own e2e test crossed the bar by logging one analysis 3 times);
the implicit claim that the auto-applied correction would converge
(it provably oscillates without a stored raw baseline); ActualsPanel's
"calibrates future effort **and rework** estimates" (outcomes never fed
rework); the marketing "$412k" (the visible triplets give $400k).

## Baseline capabilities and gaps (full detail: BASELINE.md)

The actuals flow existed and was structurally sound (append-only,
tenant-checked, audited) but write-only: no read-back, no comparison
surface, no executed-plan link, silent quality-score default, dead
supervision column, checkbox deadline conflating unknown with missed.
Forecast snapshots were nearly complete; the two leaks were the
conditionally-pinned cost config (recompute read LIVE constants for
most tenants) and undetectable Jira source drift.

## Architecture selected (rejected alternatives in DESIGN.md)

The `PlanningAnalysis` row remains the immutable forecast snapshot —
extended, not duplicated (rejected: a separate approval-time
`ForecastSnapshot` table). The loop: **pin → attach → compare → learn
(versioned)**.

- **Pin**: cost config always persisted; `PLAN_ENGINE_VERSION` +
  `outputHash` stamped per analysis; applied correction stored
  numerically (`calibrationApplied`); per-item Jira fingerprints
  (`contentHash`, `syncedAt`, title) in `llmMeta.workItemSource.items`.
  Boundary (documented tradeoff): structural constants living in code
  (risk weights, scope ladder, probe multipliers, planner logic) are
  not per-analysis-pinned — git provides the old build; the version
  stamp + output hash make drift detectable and attributable, and a
  golden corpus fails when output changes without a version bump.
- **Attach**: `OutcomeRecord` + `companyId`, `status`
  (delivered/partially_delivered/abandoned), `executedPlanId`
  (validated against stored candidates), supervision/AI-spend/unplanned
  hours, `undeliveredPacketIds`, tri-state `deadlineMet`, nullable
  quality score and (post-review) nullable cost. Latest-per-analysis
  supersede semantics. Adopted-plan resolution: `executedPlanId` →
  latest validated review `selectedOption` → engine recommendation.
- **Compare**: pure `computeAccuracyReport` — counts-first (median +
  range, k-of-n coverage, sign counts), per-analysis rows with
  eligibility notes, supervision share vs the orchestration
  assumption's predicted share, cost-residual diagnostic. Standing:
  no_evidence / early_evidence (1–2) / observed (3–4) / provisional
  (5–9) / better-established (≥10).
- **Learn**: `CalibrationParameter` — deterministic proposals
  (median_ratio_v1 over deduped raw-baseline ratios), human
  approval/rejection/rollback, versioned with evidence
  (ratios, sign counts, clamp disclosure, source outcome ids,
  proposer/decider), DB-enforced (unique version per company+key;
  partial unique index: one open proposal). No LLM touches
  coefficients anywhere.

## Formula architecture changes

- `computeCalibration` measures against the **raw pre-correction
  baseline** (each sample divides out the correction its analysis was
  created under). Demonstrated necessity: corrections measured against
  corrected forecasts un-learn themselves in a period-2 oscillation
  (true 1.4× bias → corrected forecasts come true → next window
  measures 1.0 → correction removed → bias returns). Regression
  encodes exactly this scenario.
- **Auto-application removed** (behavior change, deliberate): at n=3,
  log-sigma 0.4, an unbiased org had a ~41% chance of a >25% spurious
  correction. Observation always; proposal at ≥5 distinct comparable
  outcomes with ≥80% sign consistency; application only on approval.
  Historical analyses are unaffected (their packets embed whatever was
  applied at creation; stored rows never change; rollback affects
  future analyses only — tested).
- Clamp [0.5, 2] retained with disclosure when it binds ("measured
  3.1x, capped at 2x"). Cost bias remains reported-not-applied (the
  double-count argument held under audit); a new cost-residual
  diagnostic (median costRatio/effortRatio) flags rate/AI-spend
  misconfiguration that effort error cannot explain.
- Orchestration 0.15: **observation-only this cycle** (decision, not
  omission). Supervision hours are now loggable and the report compares
  supervision share against the assumption's predicted share — the
  least-confounded observable per the statistical audit. No proposal
  below 5 supervision-logged distinct analyses; the versioned pathway
  exists when the data does. Sensitivity probing (0.5×–2×) continues
  on every analysis; sensitivity robustness is not treated as accuracy.

## Calibration metrics selected / rejected

Selected: median ratio (+ range, individual ratios listed at n≤4),
over/under sign counts, interval coverage as counts (k of n),
per-component comparisons only where actuals exist (per-component n,
abstain below 3), scope-adjusted effort only when `undeliveredPacketIds`
provided, supervision share. Rejected: MAPE at pilot n
(outlier-dominated, asymmetric); coverage percentages below n=20
(a 4-of-6 observation has a 95% CI of [0.22, 0.96]); any
probability-style confidence score; pooled per-component ratios across
selectively-filled fields. Every reported statistic carries its n and
eligibility notes; the no-outcome denominator is disclosed.

## Sample eligibility and small samples

Eligible for ratios: latest outcome per analysis, status delivered, or
partially-delivered WITH the undelivered list (prorated); unplanned
hours subtracted and disclosed. Abandoned and unprorated partials are
counted and disclosed, never silently dropped and never ratio'd.
Missing actuals stay NULL end-to-end (never zero; cost "$0" is also
excluded-with-note). Small samples cannot generate strong claims: the
statement generator lists raw ratios below n=5 and never emits a
percentage below n=20.

## Predicted-vs-actual cost components

Forecast components (labor incl. orchestration, AI tokens, reviewer,
QA, security, mentor, coordination, rework) reconcile to the forecast
total (re-verified by the overnight independent reconstruction; not
re-litigated). Actual-side granularity is deliberately coarser — total
cost, plus optional supervision/rework/review hours and AI spend —
because an EM cannot produce per-bucket actual dollars; the mapping is
supervision↔orchestration (hours, as shares), review↔reviewer+QA
(hours), AI spend↔ai bucket (dollars), rework↔rework (hours).
Cost totals compare only when scope is intact (cost is not linear in
effort; prorating it would fabricate precision — excluded with a note).

## Privacy and tenant boundaries

New records carry tenant scope directly (`OutcomeRecord.companyId`
denormalized + backfilled; `CalibrationParameter.companyId`);
cross-tenant logging/reading/deciding is refused (tested, including
cross-tenant parameterId probes). Outcome content is numbers + optional
notes; no new prompt content is stored; calibration involves no LLM.
The seed script's unscoped deleteMany now refuses non-local database
hosts (a dev shell pointed at a pilot DB previously sailed through).
Data minimization records unchanged. No legal/compliance claims made.

## Pilot workflow (what exists end to end)

1. Import context / paste backlog / sync Jira → 2. missing-information
clarifications + provisional standing → 3. confirm assumptions →
4. generate scenarios → 5. review decision (approve/override with
validated selectedOption) → 6. the analysis row IS the frozen forecast
→ 7. recompute what-ifs never touch it → 8. log actuals (read-back,
supersede warnings, version hints) → 9. forecast-vs-actual per analysis
+ company accuracy page → 10. proposal appears when evidence clears the
bar → 11. admin approves/rejects/rolls back (reasons recorded) →
12. export brief (buckets, sensitivity, assumptions, pricing date,
engine version) + audit history. A 3-project pilot cannot cross the
proposal bar (n≥5) — set expectations accordingly: it exercises
logging and the accuracy report.

## Marketing changes (Meridian)

$412k→$400k (arithmetic, now pinned by a derivation test); AI-heavy
one-liner explains the $4.3M "realistic" figure as the review-capacity
stretch; absorption-ceiling definition at first use on /sample-analysis;
win criterion + scope caveat in the rationale; "(±9d)" on the landing
tile. Unchanged with recorded reasons: "Lands" wording,
synthetic/fictional label density, row order, highlights, all
animation/motion code.

## Independent verification results

Adversarial verifier: 7/10 claims CONFIRMED-SOUND under attack
(pinning incl. chained recomputes and sentinel-config replay;
raw-baseline no-double-divide; adopted-plan attachment; outcome
validation; accuracy honesty incl. uncapped supervision shares;
evidence legacy path; tenant isolation; client routes). 3 holes found
→ all closed in repair cycle 1 with regressions: write-path evidence
omitted `calibrationApplied` (POST/GET disagreed); newest-N-then-dedup
window evictable by heavy re-logging (+ wrong denominator); rollback
not key-scoped (+ no DB race backstop for proposals). Fresh
design-partner review: would pilot; 11/12 dimensions SATISFIED, one
PARTIAL (field definitions) → both must-fixes closed in cycle 1
(delivery-hours unit definition; optional/unknown cost path), plus five
of its nice-to-haves. Second repair cycle: not needed.

Preserved disagreements / judgment calls: "better-established" at n≥10
is a label compromise (reviewer wanted humbler; we renamed rather than
re-thresholded); executedPlanId cannot name a policy-rejected plan
(teams that executed one omit the field and get a disclosure note);
malformed-JSON request bodies still map to 500 (pre-existing repo-wide
pattern, out of scope); recompute children count in the no-outcome
denominator (they are analyses without outcomes; semantic noted).

## Tests and builds (final HEAD)

`pnpm -r test` green: pricing 2, contracts 3 (fixtures at 1.7.0),
db 2 (incl. 9 seed-guard), core 11 (incl. calibration oscillation/
proposal-gate/residual + 9 accuracy), integrations 3 (incl. 11 replay),
ai 4, api 18 files (incl. 24 calibration-loop + jira fingerprint/
cutoff), evals 8, client 36 files / 299 tests, marketing 7 files / 79.
Containerized CI-equivalent (node:22): packages typecheck, client
tests, standalone build + verify:standalone, marketing tests + build —
all green. Schema drift check clean. Synthetic-Jira dev+regression:
deterministic reruns identical, recommendations unchanged, 44/45
checks (the 1 failing is the known deliberate heuristic-path profiling
indicator SRE-419). Secret scan clean. Live-model evaluations: not run
(no evidentiary purpose — no prompt or LLM-path changes).

## Remaining real-data blockers (cannot be closed from here)

- Real Atlassian changelog history for actual historical replay
  (deleted issues leave no tombstone; changelog retention truncates —
  the local contract + proofs are architecture evidence only).
- Real logged outcomes: every calibration statistic ships empty until a
  company delivers projects. n≥5 distinct comparable outcomes before
  any proposal; n≥20 before coverage percentages.
- Real supervision-hours logging before the 0.15 orchestration
  assumption can even be proposed against.
- Whether EMs can produce all-in actual cost, distinguish supervision
  from review hours, and reach n≥5 within a pilot period — open
  customer questions recorded by the design-partner reviewer.
- Live Jira Cloud behavior (fixtures inject the transport).

## Reproduce

```bash
docker compose up -d postgres
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"
pnpm install --frozen-lockfile && pnpm --filter @cba/db generate
pnpm --filter @cba/db exec prisma migrate deploy
pnpm -r test                                    # full workspace
cd packages/api  && npx vitest run calibration-loop planning jira-planning
cd packages/core && npx vitest run calibration accuracy
pnpm --filter @cba/evals run jira:run -- --sets=dev,regression --paths=jira
# CI-equivalent client job: see Phase A section (node:22 container)
```

Design-partner pilot steps: provision a tenant
(`packages/db/scripts/provision-company.ts`), operator-assisted context
import (rates, review capacity — the JSON-paste burden is a recorded
open item), run analyses on real backlog, review/approve, execute,
log actuals at project end (hours required; everything else optional
and honest), read /planning/calibration together, decide any proposal
that appears.

## Commits

| Commit | Branch | What |
|---|---|---|
| `e521e39` | reposition/hybrid-capacity-planning | Phase A CI repair |
| `5f7595c` | pilot/calibration-readiness | marketing Meridian fixes |
| `6878972` | pilot/calibration-readiness | seed guard + audit label |
| `ce3505d` | pilot/calibration-readiness | Jira changelog replay contract |
| `820e364` | pilot/calibration-readiness | calibration loop (core+api+db) |
| `0a69813` | pilot/calibration-readiness | client surfaces |
| `5c6938c` | pilot/calibration-readiness | repair cycle 1 |
| (this)   | pilot/calibration-readiness | final report |
