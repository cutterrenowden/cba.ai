# Trust pass — evidence, cost credibility, scope clarity, path consistency (2026-07-30)

Branch: `reposition/hybrid-capacity-planning`. Nothing pushed, merged,
or PR'd. Three focused improvement cycles plus one credential fix, each
a logical local commit, each measured against the existing benchmark
before and after.

Kinds of evidence in this report, kept separate throughout:
**deterministic correctness** (engine suites, goldens, reruns) ·
**synthetic-Jira evidence** (fixture workspaces through the real
services) · **live-model evaluation** (claude-sonnet-4-5 profiling
runs) · **simulated evaluator feedback** (blind VP-Eng/EM agents —
directional, not customers) · **real Jira validation** (none exists) ·
**real-world forecast accuracy** (none exists; no such claim is made).

---

## 1. How the evaluator feedback was interpreted

The cycle-2/cycle-3/holdout blind reviews (12+12+4 reviews, committed
under `packages/evals/results/jira-workflow/`) were classified before
any change:

**Accepted as objective defects (fixed):**
- Pseudo-probability presentation — "Overall confidence 0.73
  (Moderate)", "Plan confidence 0.65", "Risk 0.08" are heuristics/
  indices with no statistical meaning, shown as decimals. → Cycle 1.
- "$0 engineering labor" on agent-executed plans — orchestration was a
  genuinely missing material cost. → Cycle 2.
- "70% scope" with no composition — mechanically nothing was deferred
  (all efforts were scaled by 0.7) while the label claimed deferral.
  → Cycle 3.
- Ingestion-path divergence — heuristic Jira profiles vs LLM pasted
  profiles silently flipped recommendations. → Cycle 3.
- Zero-configured review capacity treated as fact ("supports 0%",
  everything rejected). → Cycle 1.
- Dotted-path jargon in customer-facing questions ("work.items"),
  engine ids in failure lists ("engineer_only@1"). → Cycle 1.
- Confident output despite missing effort estimates → recommendations
  are now labeled provisional with named confirmations, rather than
  blocked (product judgment: fail-open-with-honesty beats blocking
  onboarding; the reviewer sees exactly what to confirm).
- $0 rows reading as "forgot QA" → "not staffed in this plan".

**Accepted as real but requiring real data (documented, not fixed):**
- Uncalibrated effort defaults undermine cost/timeline claims — true;
  needs logged outcomes via the actuals flow. The product now SAYS this
  on every analysis instead of hiding it in an assumptions footer.
- Cost-model constants (orchestration 0.15, tokens/hour, rework)
  asserted, not fitted.

**Rejected (with reasons):**
- "Block analysis until all inputs exist" — would make first-run
  onboarding impossible; provisional standing + confirmations preserve
  honesty without a dead end.
- "Sensitivity flip at ×0.5 effort means the planning is fragile" —
  the flip point is information, not a defect; a 2x estimate error
  SHOULD flip a recommendation.
- "Pessimistic duration exceeding the deadline contradicts low risk
  tolerance" — the gate is expected-basis by design and the
  deadline-risk note already disclosed the pessimistic overrun.
- Reviewer asks for headcount/hiring tables in the brief — out of the
  product's current scope; noted as roadmap material.

## 2. Confidence / evidence model — before and after

Audited semantics (code): plan `confidence` = 1 − capped cost/duration
spread (estimate-tightness heuristic, `confidenceScore`); overall
`confidence` = 0.4·completeness + 0.6·plan-tightness (drives the
internal review gate at 0.7); `risk` = documented composite index (AI/
intern effort share, sensitive assignment, schedule spread). None is a
calibrated probability.

| Surface | Before | After |
|---|---|---|
| Client overview | "Overall confidence 0.77 (Moderate)" + blend formula | "Evidence" cell: **Grounded inputs / Provisional** + one-sentence basis (estimate sources, profile sources, calibration status) |
| Scenario card | Confidence badge + "Risk: 0.08 (Low)" | "Risk: Low" (band + drivers tooltip); raw indices in Technical details |
| Brief Decision | "Overall confidence 0.73 (Moderate)" | standing + `Evidence:` basis line + robustness ("holds across the tested sensitivity range" / the flip) + provisional confirmations as the next action |
| Brief ranked table | Risk & Plan-confidence decimals | risk band + duration range columns |
| Brief provenance | blend formula | completeness % (a measured fact) + the gating index explicitly labeled "heuristic, not a calibrated probability" |

The `EvidenceSummary` (contracts 1.6.0, additive) derives
deterministically from stored state on both write and read paths:
estimate sources per item (new `WorkPacket.effortProvenance`), profile
sources, calibration status (true only on the effort-correction label
from real logged outcomes), sensitivity robustness, review-capacity
declaredness, standing, and ≤3 confirm-before-approval actions.
Standing rules (documented in `packages/api/src/evidence.ts`):
provisional when >10% of items have defaulted effort, completeness
< 0.6, or review capacity is undeclared. Internal gating thresholds and
stored values are unchanged everywhere.

Undeclared ≠ zero: `PolicyContext.reviewCapacityDeclared` (default
preserves strict behavior; the declared-zero dev case still rejects).
Undeclared capacity now yields schedulable provisional plans, a
"not configured" ceiling warning, and a clarification — measured:
greenfield-prototype went from hard "no viable plan" to 2 provisional
candidates; all other workspaces and goldens byte-stable.

## 3. Provenance approach

- Per-item: `effortProvenance` (declared / story points / default) and
  `profileProvenance` (declared / llm_inferred / default) stored on
  packets; surfaced in aggregate in the Evidence basis; named items in
  confirmations ("Estimate the 4 unestimated items (PAY-105, …)").
- Analysis-level: pricing snapshot effective date (already present),
  model id + token prices as a cost assumption (cycle 2), calibration
  status, context completeness. Primary UI gets the one-sentence
  basis; per-item detail stays in packets/Technical details/export;
  the audit trail keeps everything it had.

## 4. Cost-model audit — findings and corrections

Audited buckets: labor, AI tokens (input+output split, per-model price,
retry factor 1/reliability), reviewer/QA/security chains, mentoring,
coordination (k·n(n−1)/2), rework (human-rate repricing of AI work),
scope. Corrections:

- **AI orchestration** (the material gap): 0.15 human hours per AI
  effort-hour at the plan's average human rate, priced into LABOR.
  Measured: data-migration's recommended AI-heavy plan $11.9k → $23.2k
  with $10.9k labor now visible; **no recommendation changed on any dev
  case or workspace** — cost honesty, not tuning.
- Model/pricing provenance: assumptions name the exact model id(s) and
  the $/1M input & output prices used; cached-token discounts are
  explicitly NOT modeled (documented simplification, also on the
  marketing methodology page). Pricing source: the repo's OpenRouter
  snapshot pipeline; effective date on every analysis and brief.
- Per-model differences: reliability is per-profile (`aiModel`
  .reliability drives retries), suitability is per-task (profiler);
  no generic "intelligence score" exists or was added.
- Not modeled (documented): seats/subscriptions, cached tokens,
  orchestration calibration.

## 5. Scope presentation

Reduced scope now DEFERS specific packets (deterministic: lowest
priority first, dependency-safe, fitted to the 1−scope effort budget
without overshoot) instead of scaling every estimate by 0.7. Kept work
is planned at full effort; staffing derives from the full backlog so
deferral can never slow a plan (the eval suite caught that monotonicity
violation during development). Cards show "Scope: 70% — defers N
items" + the named list; the brief lists them under the Decision;
single indivisible backlogs no longer emit a meaningless @0.7 variant
(single_packet's recommendation moved ai_heavy@0.7 → ai_heavy@1).

## 6. Ingestion-path consistency

Chosen architecture: **one profiling process for equivalent work.**
`profileItems()` is shared by the pasted-backlog and tracker
(workItemSource) paths; Jira-synced items are profiled per item
(metered, input-hash cached) whenever a real model is configured.
Keyless deployments keep deterministic heuristics with an explicit
warning and provenance "default" — the difference is now explicit,
never silent. Normalization on tracker items still never touches the
LLM; all decision-critical values remain deterministic. Coverage:
integration test proving scripted-LLM profiles land on synced items
with `profileProvenance: "llm_inferred"`, metering events, and the
evidence summary reflecting AI-drafted profiles; the keyless test still
proves zero LLM usage.

## 7. Demo credential

`SEED_DEMO_PASSWORD` env override; otherwise a random per-seed password
printed once by `pnpm db:seed`. The login page no longer prefills a
password or prints one; docs and run instructions reference the seed
output. Verified: reseeded, empty prefill, login succeeds with the
generated credential. Nothing weak is committed anywhere.

## 8. Measured benchmark changes (before → after this pass)

- Engine suite: 204 tests green (198 before this pass; new regression
  cases for orchestration, deferral, undeclared capacity, evidence).
- Benchmark headline deltas, each deliberate and reviewed:
  cycle 1 none; cycle 2 none (cost-only golden changes); cycle 3
  budget_bound 7→6 candidates, single_packet recommendation
  ai_heavy@0.7 → ai_heavy@1. All other dev-case recommendations
  unchanged; 60-seed corpus 0 invariant failures throughout.
- Synthetic-Jira dev+regression (`trust-cycle1..3` runs, committed):
  greenfield 0 → 2 provisional candidates; all objective checks pass
  everywhere except the two deliberate heuristic-path profiling-gap
  indicators (SRE-419 dev; MLX-801 holdout).
- Holdout (`trust-holdout`, run once after cycles were finalized):
  both workspaces viable; ecommerce-replatform's recommendation moved
  engineer_only@0.7 → ai_heavy@0.7 under the corrected cost model —
  reported, not tuned against.
- Deterministic rerun checks: identical on every workspace.

## 9. Fresh evaluator results (simulated; directional only)

Fresh blind VP-Eng/EM pairs (never shown earlier outputs), now
explicitly testing the nine trust questions, over the regenerated
dev+regression packets (`trust-cycle3`) and holdout (`trust-holdout`):

- Verdicts: **16/16 would_not_use — unchanged** from before the pass.
  Presentation flags are roughly flat (verbose 2→4, scannable 9→8,
  decision-clear 10→9 of 12 dev reviews; the deferred-item lists and
  evidence lines add necessary length).
- **What changed is the complaint profile.** The pre-pass top cluster —
  pseudo-probability confidence, "$0 engineering labor", undefined
  "70% scope", raw engine ids, risk decimals — is gone from the
  highest-confidence actions. The post-pass actions concentrate on the
  real maturity gap: "block export until 3 logged outcomes exist",
  "require actual estimates before projections", "titles, not just
  ticket ids, for deferred items". Simulated senior reviewers refuse
  plans built on uncalibrated defaults however honestly labeled — a
  gap only real logged outcomes can close, and this pass makes the
  product say so instead of hiding it.
- One fresh finding was **verified and rejected**: a claimed "$200
  cost-table discrepancy" on platform-sre — the reviewer's own
  arithmetic is wrong (43,180 + 7,112 + 306 + 2,332 = 52,930, exactly
  the stated total; the whole-dollar allocator reconciles by
  construction).
- One fresh finding was **verified and fixed**: briefs approved while
  provisional said "see the confirmations below" but only rendered the
  list when undecided — an approved-yet-provisional contradiction. The
  confirmations now render regardless of decision state ("Still
  provisional — confirm before relying on these numbers").
- Preserved disagreements (from the syntheses): whether provisional
  analyses should be blocked vs. exportable-with-confirmations (we
  chose exportable; both reviewers in three workspaces preferred
  blocking); whether sensitivity flip points indicate fragility or
  useful information.

Changes were kept on root-cause and measured-benchmark grounds, not to
move simulated verdicts — and the verdicts indeed did not move.

## 10. Remaining issues that need real data / real customers

- Forecast calibration: every number is honest-but-uncalibrated until
  the Log-actuals flow accumulates real outcomes.
- Orchestration fraction, token throughput, rework constants: asserted.
- Live Jira Cloud auth/API behavior: never validated here (fixtures
  inject the transport).
- Whether real VPs/EMs weight the same concerns as simulated ones.
- Ranking explanation depth (why balanced beats cheaper alternatives)
  remains terse; candidate for a future cycle with real user feedback.

## 11. Reproduce

```bash
docker compose up -d postgres
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"

pnpm -r test                          # all suites (db-backed need DATABASE_URL)
pnpm --filter @cba/evals test         # engine benchmark: 204 tests, goldens, baseline

# Synthetic-Jira runs (deterministic; no key needed)
pnpm --filter @cba/evals run jira:run -- --sets=dev,regression --paths=jira
pnpm --filter @cba/evals run jira:run -- --sets=holdout --paths=jira

# Blind reviews (real model; refuses mocks) + rollup
export ANTHROPIC_API_KEY=...          # apps/client/.env.local
pnpm --filter @cba/evals run jira:evaluate -- --run=<runDir> --tag=<tag>
pnpm --filter @cba/evals run jira:report -- --run=<runDir>

# Seeded workflow
SEED_DEMO_PASSWORD=<yours> pnpm db:seed && pnpm dev:client   # login manager@acme.test
```

## 12. Commits in this pass

| Commit | What |
|---|---|
| `8ed10bd` | demo password: env/per-seed random, no weak credential anywhere |
| `b15797e` | cycle 1 — evidence model, provisional standings, undeclared-capacity questions, humanized wording |
| `05a265b` | cycle 2 — AI orchestration labor, model/pricing provenance, unstaffed-row honesty |
| `a275814` | cycle 3 — scope deferral with named items, shared Jira-path profiling |
| (final)  | fresh evaluator evidence, holdout run, this report |
