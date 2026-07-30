# Overnight investigation: pilot readiness, reliability, cost accuracy

Date: 2026-07-30 (overnight session). Branch: `reposition/hybrid-capacity-planning`.
Mandate: independently verify — not accept — the trust-pass claims; reconcile cost
computation by an independent method; challenge every default (0.15 orchestration
in particular); test pilot failure modes; assess calibration readiness; fix only
verified defects, smallest-first, with regression coverage and fresh verification.

Throughout this report, every claim is tagged by evidence type:
**[verified]** = reproduced by test, recomputation, or live probe in this session;
**[derived]** = follows from read code, not separately executed;
**[assumed]** = an assumption we chose and documented, not evidence.

---

## 1. Verification structure (who checked what, independently)

Three independent lines, none of which reused the implementation under test:

- **Cost-reconstruction auditor** (fresh subagent): learned the cost model ONLY
  from `docs/cost-model.md` + the marketing methodology page, built a Python
  reference implementation, and reconciled it against the stored trust-cycle3
  analyses **before** reading `cost.ts`. It never called `computePlanCost`.
- **Reliability/security auditor** (fresh subagent): live probes through the
  service layer against throwaway tenants — two-tenant IDOR attempts, RBAC
  matrix, concurrency races, mid-LLM-failure states, secrets scan, error
  envelopes.
- **Fix verifier** (third fresh subagent): adversarially attacked the night's
  own fixes after implementation (section 8).

The implementer (main session) audited pricing, assumptions, calibration
readiness, and demo repeatability, and wrote the fixes — never verifying its own
work alone.

## 2. Independent cost verification — result

**Arithmetic: RECONCILES.** [verified] All **16 candidates** across
payments-platform, data-migration, and greenfield-prototype reproduced from
documented formulas to worst-case |Δ| = **$0.0103** per bucket (pure
cent-rounding). Zero triplet-ordering violations. Deferred packets contribute
exactly nothing. Retry factor increases AI cost (no-retry would be $252.42 vs
stored $296.96 on payments ai_heavy@1). Duration-dependent buckets use each
plan's own weeks.

**Exports: EXACT.** [verified] Every `jira-report.md` cost table row is within
$1 of its stored bucket and each column sums exactly to the printed total,
which equals the dollar-rounded stored total.

**Docs: drifted in 9 places, all silence/omission, none numerical.** [verified]
The worst: `docs/cost-model.md` omitted the AI-orchestration component entirely
— 62% of ai_heavy@1's labor bucket ($18,751 of $32,479) — and its demo table
predated the orchestration change. The doc was rewritten from the reconciled
formulas (bucket table now includes orchestration, avg-human-rate definition,
dual review-floor mechanism, deferred-packet rule, rounding policy, rework-base
composition, `$4/effort-hour` AI fallback, reliability default), with the
independently reconciled payments-platform numbers as the audited example.

**Display-only defect fixed:** assumption strings printed `retry factor 1.18`
(2dp) while the computation used exactly 1/reliability; recomputing from the
printed figure gave a different total. Now prints `1/<reliability> (~1.18)`.
[verified by the cost auditor's $297.85-vs-$296.96 demonstration]

**Pricing consistency:** [verified] every stored analysis's ai bucket matches
its own declared prices ($2/$10 per 1M for `anthropic/claude-sonnet-5`, snapshot
fetched 2026-07-29T23:27Z — same date stamped on each analysis). A briefed
$3/$15 figure turned out to be test-fixture-only; the auditor caught and
resolved the contradiction against stored evidence.

## 3. Defects found and fixed (per-issue method)

Each entry: defect → invariant → smallest fix → regression → verification.
All fixes below pass the full workspace suite (1,076 tests) and were
adversarially re-verified by the fresh fix verifier (section 8).

### 3.1 Recompute silently repriced AI costs [verified defect]
`recomputePlanningAnalysis` re-resolved AI pricing from the **live** snapshot
and restamped `pricingFetchedAt` with it. A blank-override "identical replay"
would move AI costs whenever the snapshot moved — the snapshot moved the night
before this audit (sonnet-5 $3/$15 → $2/$10 era), so this was live, not
theoretical. **Invariant:** a replay of stored inputs reproduces stored outputs;
old analyses are never silently repriced. **Fix:** `NormalizedInputs` now pins
`aiPricing` + `pricingFetchedAt` at creation; recompute replays the pinned
values (post-override values on recompute rows, so chained recomputes keep
override semantics). Legacy rows without pinned pricing fall back to the live
snapshot **with an explicit warning**. **Regression:** replay-under-moved-
snapshot test (10× price move; totals identical, date preserved) + legacy-row
warning test.

### 3.2 Fuzzy model matching could borrow another model's price [verified defect]
`aiPricingFrom` fell back to substring containment on normalized ids —
first-match, snapshot-order-dependent. The live snapshot contains real
collisions: `anthropic/claude-sonnet-5` ⊂ `anthropic/claude-sonnet-5:batch`
(different price), `openai/gpt-5.4` ⊂ `gpt-5.4-nano`. **Invariant:** never
silently assign one model's price to another. **Fix:** exact id, else
suffix-equality (the same matching the usage meter already used), else **no
price** — fallback blended rates with a warning naming the unmatched id; any
non-exact match is disclosed in a warning naming both ids. **Regression:**
three matching tests including the containment-refusal case.

### 3.3 Non-atomic persistence → uncloseable ghost reviews [verified defect]
`analysisRun` → `recommendation` → `planningAnalysis` → audit row were four
sequential writes. A crash after #2 left a pending Recommendation that
surfaced in the review queue but could never be decided (the only decision
endpoint keys on analysis id) — reproduced live by the reliability auditor.
**Invariant:** an analysis either fully exists or doesn't. **Fix:** one
`prisma.$transaction` around all four writes (audit helper gained an optional
transaction client). **Regression:** existing suites cover the happy path; the
fix verifier timed real transactions against the interactive-transaction
timeout (section 8).

### 3.4 Concurrent identical LLM calls 500'd the request [verified defect]
`meteredComplete` is check-then-write; two identical in-flight calls both
missed the cache and the loser's cache upsert threw P2002 → mapped to
**500 INTERNAL, retryable=false** for a call that had succeeded. Reproduced
live (3 of 6 concurrent calls failed). **Invariant:** a successful provider
call never surfaces as an error. **Fix:** the cache upsert (and only it)
tolerates P2002 — the winning row is identical by construction. Plus:
`toErrorResponse` now maps any escaping P2002 to **409 CONFLICT,
retryable=true** (a lost write race is transient, not internal), and `withApi`'s
last-resort catch routes through the same mapper instead of flattening every
escaped domain error to INTERNAL. **Regression:** 4-way concurrent identical
metered calls all fulfill, exactly one cache row, later call cached at $0;
handler-mapping tests for 409/retryable and Retry-After.

### 3.5 Concurrent Jira syncs 500'd one of them [verified defect]
Per-issue find-then-create raced; the loser 500'd a sync that had actually
succeeded, and the raw Prisma diagnostic (absolute server path + source
excerpt) was persisted to `IntegrationSyncRun.errorMessage` and the audit
payload. **Fix:** atomic `upsert` on `(companyId, provider, externalKey)`;
persisted sync errors sanitized (first line, ≤300 chars; race → actionable
"re-run the sync" message). **Regression:** two fully concurrent syncs both
fulfill; items stored exactly once.

### 3.6 Default rate limit failed ordinary pilot backlogs [verified defect]
`ratePerMinute: 10` with 1 normalizer + 1 profiler call per item meant any
≥10-item pasted backlog **paid for its calls and then failed wholesale**
(reproduced live: 10 calls billed, 0 analyses persisted). **Fix:** default
raised to 30/min (spend remains separately capped; the limit still stops
runaway loops). Stored per-company policies override as before. The fresh
verifier caught that the first fix missed three sites — the provisioning
script, the schema column default, and the onboarding doc all still said 10,
so provisioned pilots kept the defect; cycle 2 fixed all three plus a
migration that moves rows still on the un-tuned 10 to 30 while preserving
explicitly chosen values (5-min smoke and 60-min eval tenants untouched).

### 3.7 Data-minimization record over-declared [verified defect]
`includedDataCategories` — the audited "what was sent to the model" record —
listed company-context categories computed by `redactForLlm` even though that
payload was discarded and never entered any prompt. **Invariant:** the
compliance record names exactly what the prompts carried. **Fix:** the record
now says `["backlog_text","work_item_text"]` (pasted path),
`["work_item_text"]` (tracker+LLM path), `[]` (deterministic path).
**Regression:** exact-equality assertion in the pasted-backlog test.

### 3.8 Calibration compared actuals against undelivered scope [verified defect]
`loadCalibration` summed the **full backlog's** predicted effort even when the
recommended plan was a scope-cut variant with deferred packets — every
scope-cut sample would read ~1/scope biased once real outcomes arrive (the
seeded template recommends @0.7 variants, so the bias factor was ~1.24 in our
own test fixture). **Invariant:** predicted-vs-actual compares the scope that
was recommended. **Fix:** deferred packets of the recommended plan are excluded
from predicted effort (`predictedEffortForSample`, pure + unit-tested). The
pre-existing calibration test itself encoded the bias and was corrected — its
"took 1.5× longer" fiction now reads 1.5×, not 1.86×.

### 3.9 Absorption ceiling hid its horizon assumption [verified defect]
"Review capacity supports X%…" stated precise h/wk figures derived from an
undisclosed, hardcoded assumption that the backlog's review load spreads
evenly over 12 weeks (a 6-week actual schedule doubles the true per-week
load). **Fix:** both note variants now state the horizon and its direction of
error ("a shorter actual schedule concentrates the load and lowers the
supported share"). The 12-week constant itself is unchanged — replacing it
with another constant would swap one unsupported assumption for another; the
honest fix is disclosure.

### 3.10 Story-point conversion was undisclosed [verified defect]
6 h/point (±50%) silently converted customers' own story points into
decision-driving effort with no assumption line anywhere. **Fix:** analyses
whose packets used story-point conversion now carry a labeled
`configured_assumption`: "…converted from story points at 6 hours per point…
not calibrated to your team's velocity."

### 3.11 `next build` corrupted the running client dev server [verified defect]
Reproduced during this session's own verification (login 500 after a build —
same failure the marketing app already fixed). **Fix:** the same
`distDir` split applied to `apps/client/next.config.ts`; `.next-build`
gitignored. [verified: build + dev server now coexist, login 200 after build]

## 4. The 0.15 orchestration assumption — challenged, decision

- **What it is:** 0.15 human hours per AI-executed effort-hour, priced into
  labor at the plan's average human rate. **[assumed]** — no in-repo empirical
  basis exists, and the label says so ("asserted constant, not yet calibrated").
- **Decision: retain + configurable + bounded + provisional.** Replacing 0.15
  with a different constant would fabricate support (no verifiable source);
  removing it reinstates the $0-labor defect every blind reviewer flagged.
- **New bounding evidence [verified]:** an `ai_orchestration` sensitivity
  driver now probes 0.5×–2× (0.075–0.30) on **every analysis**, reporting flip
  points and cost impact. Corpus sweep across the 60-seed property corpus (41
  recommendable): **1 of 41 recommendations flips** anywhere in that range
  (seed 60, at 0.5×); max recommended-plan cost impact **36.6%**. So
  recommendations are largely robust to the assumption, but its dollar
  magnitude is material — exactly what the per-analysis driver now surfaces.
- **Rejected alternatives (documented):** literature constant (unverifiable),
  removal (reintroduces known defect), immediate calibration (requires
  supervision-hours actuals that `OutcomeRecord` does not yet capture — see
  section 7).
- **Rework interaction [derived, then independently confirmed]:** orchestration
  dollars sit inside the rework base (redoing agent work includes re-steering).
  The cost auditor proved the engine does this ($7,422.21 with vs $6,634.66
  without) and that no doc said so; the doc now says so. Judged defensible,
  not double counting: rework is a fraction of the packet's full human
  production cost, and orchestration is part of that cost.

## 5. Assumption inventory (all engine defaults, classified)

| Constant | Value | Configurable | Disclosed on analyses | Bounded by sensitivity | Calibratable from outcomes |
|---|---|---|---|---|---|
| AI orchestration fraction | 0.15 | ✓ | ✓ ("asserted, not yet calibrated") | ✓ **new probe** | needs supervision-hours field (absent, documented) |
| Token throughput | 30k in/15k out per effort-h | ✓ | ✓ per packet | ✓ economically ≡ `ai_model_price` probe (both scale the token bucket linearly; orchestration is per effort-hour, unaffected) | app-side usage is metered; delivery-side is not |
| Rework probability | 0.15 default | ✓ + per-category + history override | ✓ labeled which applied | partially (effort probes) | ✓ (`actualReworkHours` logged) |
| Rework fraction | 0.30 | ✓ | doc-level | — | ✓ |
| Coordination k | 0.05 | ✓ | ✓ assumption line | — | — |
| AI review floor | {1,2,4} h | ✓ | ✓ warning on floor | adjacent (`reviewer_capacity`) | — |
| Intern ramp | 1.5× | ✓ | ✓ per packet | — | — |
| AI fallback rate | $4/effort-h | ✓ | ✓ warning | — | — |
| Reviewer fallback rate | $90/h | ✓ | ✓ assumption line | — | — |
| Model reliability default | 0.9 | per-profile | ✓ in retry-factor line | — | — |
| Capacity horizon | 12 weeks | ✗ hardcoded | ✓ **now disclosed** in ceiling notes | — | — |
| Story points → hours | 6 h/pt ±50% | ✗ | ✓ **now disclosed** | ✓ via `effort_estimates` probe | ✓ (effort correction) |
| Default effort (no estimate) | 32 h | ✗ | ✓ (drives provisional standing) | ✓ | ✓ |
| Pricing staleness window | 14 days | ✓ | ✓ warning when stale | — | — |

None of these can now read as company-confirmed: they are either labeled on the
analysis, disclosed in the note that uses them, or both.

## 6. Pricing and usage-metering audit

- **Source [verified]:** one snapshot (`tools/docs-agents/data/pricing-snapshot.json`),
  source URL + fetch date embedded, effective date stamped per analysis, 14-day
  staleness warning, fail-closed to `available:false` + fallback rates.
  Single-source risk (OpenRouter aggregator, not vendor rate cards) is a known,
  documented limitation — prices are third-party-reported.
- **Model mapping:** plan-cost path fixed (3.2); usage-metering path was
  already safe [verified: suffix-equality; `claude-sonnet-4-5` resolves
  uniquely to `anthropic/claude-sonnet-4.5`; misses use conservative $5/$25
  fallback that over-charges quota, never under].
- **Retries:** plan-cost retry factor = 1/reliability ≥ 1, multiplies token
  cost [independently verified]. Metering records failures as $0/success=false
  rows excluded from quota [verified by reliability auditor].
- **Cached tokens — decision: remain disclosed-unmodeled. [assumed, with
  materiality evidence]** Token spend is ≤0.80% of recommended-plan totals in
  the audited workspaces (data-migration worst case: $188 of $23,487); input
  tokens are ~29% of token spend; a 90% cached-input discount therefore moves
  plan totals by **≤ ~0.2%**. The snapshot source carries no cached-price
  field, so modeling it would add an unverifiable constant to move totals by
  a fifth of a percent. Every AI-priced analysis already discloses
  "Cached-token discounts are not modeled."

## 7. Calibration readiness (predicted-vs-actual, future-proofing)

**Stored at decision time [verified]:** full normalized inputs (packets with
effort triplets + provenance, profiles, policy, cost config), public scenario
set (per-candidate cost buckets, deferred packet ids), sensitivity drivers,
assumptions with provenance labels, context snapshot, completeness, **and now
pinned AI pricing + effective date** (3.1).
**Logged after the fact [verified]:** actual cost, hours, quality, rework
hours, review hours, deadline-met, notes (`OutcomeRecord`).
**Comparison machinery [verified]:** effort + cost correction factors from the
last 20 outcomes, labeled `calibrated from N logged outcome(s)`, scope-correct
as of 3.8.

**Adequate for the pilot.** Two documented gaps, deliberately not built
tonight: (a) no `supervisionHours` actual → the orchestration fraction cannot
be calibrated from outcomes yet (schema + UI change; smallest-useful-improvement
rule says defer until a pilot actually logs outcomes); (b) outcomes implicitly
assume the *recommended* plan was executed — an `executedPlanId` on
`OutcomeRecord` is the right future shape. Neither blocks collecting outcomes
now; both are additive.

## 8. Fresh verification of the fixes

A third independent subagent attacked every fix (chained recomputes with
overrides, ambiguous suffix matches, costConfig clobbering, transaction
timeouts, stale category consumers, doc-vs-code re-check, full suite reruns,
plus 31 DB-backed attack checks of its own). **Outcome: 10 of 12 fixes
confirmed sound under attack; 2 holes found and closed in repair cycle 2**
(the rate-limit fix had missed the provisioning script / schema default /
onboarding doc; the rewritten cost doc contained two claims the code
contradicts). Full verdict table with dispositions: `VERIFICATION.md` in this
directory. The two repair cycles allowed by the mandate are both spent; no
open verified defects remain.

## 9. Reliability & security posture (pilot go/no-go inputs)

**SAFE, live-probed [verified]:** tenant isolation (7/7 cross-tenant attempts
refused; no bare-id lookups anywhere in the service layer), RBAC matrix,
session integrity (tamper, expiry, revocation), password-reset/invitation
flows (single-use, race-safe, no enumeration), secrets (key only in gitignored
`.env.local`, never in tracked files or visible history; credentials sealed
AES-256-GCM), no sensitive logging, error envelopes leak nothing, mid-analysis
LLM failure leaves zero partial analyses and resumes cheaply from cache.

**Fixed tonight:** 3.3–3.7, 3.11.

**Documented, not fixed (with rationale):**
- **Spending cap is soft under concurrency** [verified: 8 concurrent calls ×
  $8 each all passed a $1 cap]. Real fix is a reservation ledger (architecture
  change); pilot exposure is bounded by the 30/min rate limit, the cap
  detecting overshoot on the next call, and single-tenant pilot scale. The cap
  remains a hard guarantee for sequential use.
- **No idempotency keys** (by design for the pilot): double-submit creates two
  analyses; UI disables buttons while pending; sequential retries are absorbed
  by the LLM cache at $0; review/export state converges. Cost of a duplicate
  is bounded and visible; keys are additive later.
- **Dormant second review-floor prices shortfall at the $90 fallback** rather
  than the packet's reviewer rate. Unreachable via the planner (which floors
  chains at the reviewer's own rate first); left as a documented backstop
  asymmetry rather than churning goldens for a path no current plan exercises.
- **Login rate limiting is per-process, in-memory** — resets on restart,
  per-(IP,email). Acceptable single-instance; needs a store when horizontally
  scaled.
- `.pnpm-store/` is committed (20 MB, scanned clean) — repo hygiene, deferred
  to a daytime change since removing it touches history/PR noise, not runtime.

## 10. Demo repeatability [verified]

The seeded demo workflow (analysis → review approval → markdown export) was
run twice back-to-back on the seeded workspace: **identical** scenario sets,
sensitivity, assumptions, warnings, evidence, and export briefs (modulo
ids/timestamps); recommendation `ai_heavy@0.7` both times; the second run
provably independent of the first's state; workspace restored (probe rows
deleted). Engine determinism is separately pinned by the identical-JSON test
and the golden corpus.

## 11. Cost-correctness vs forecast-accuracy (kept distinct)

- **Correct today [verified]:** arithmetic, units, bucket composition,
  export/stored/display reconciliation, pricing consistency with each
  analysis's own declared basis, deferred-scope exclusion, retry direction.
- **Unknowable until real outcomes exist [assumed, labeled in-product]:**
  orchestration fraction, token throughput per effort-hour, rework
  probability/fraction defaults, coordination k, effort estimates themselves.
  The product's job tonight was to make this boundary visible: every such
  constant is labeled, probed by sensitivity, or both, and the calibration
  loop (section 7) is the path from the second category to the first.

## 12. Reproduction commands

```bash
# Full workspace suite (1,076 tests; needs local Postgres + DATABASE_URL)
pnpm -r test

# Independent-verification regressions specifically
cd packages/api  && npx vitest run planning usage-concurrency
cd packages/core && npx vitest run sensitivity
cd apps/client   && npx vitest run _lib

# Orchestration instability sweep (60-seed corpus)
#   (scratch script; re-create from section 4 numbers if needed)

# Demo repeatability: seeded workflow twice, identical outputs
#   (scratch script exercising createPlanningAnalysis → review → export twice)

# Builds (dev servers survive: distDir split in both apps)
cd apps/client    && npx next build
cd apps/marketing && npx next build
```

## 13. Commits

Listed in `git log` on this branch (this session's commits follow the
trust-pass five); each commit message names the defect class it closes. No
push, merge, or deploy was performed. Working tree left clean; no secrets,
env files, or scratch artifacts committed.
