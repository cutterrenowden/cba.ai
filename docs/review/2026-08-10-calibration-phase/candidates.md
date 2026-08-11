# Candidate calibrations (fresh analyst, 2026-08-10)

Full 12-question answers were produced per candidate; this file records the
proposals and verdicts. Sandbox numbers are reproducible via
`pnpm --filter @cba/evals run calibration:sandbox` plus the analyst's
composition candidate.

## V1 — Regime-true validation and ingestion (ADOPT recommended)

Layer 3 + ingestion; code change; moves NO forecast at any scale.
1. `BURN_OUT_OF_RANGE` (ai-usage.ts:2220–2233): compute burn over
   NON-CACHED tokens (uncachedInput + tool + cacheWrite + output) per
   agent-hour against the unchanged [50k, 5M] band. Measured non-cached
   burns: 1.92M/h (exp2 r1), 2.05M/h (exp3 r1), all ≤ ~4.0M/h — inside
   the band; the 5M ceiling was falsified only because cache RE-READS
   (unbounded re-serves of a stored prefix) entered the numerator.
2. `CACHE_ASSUMPTION_IMPLAUSIBLE` (MAX_CACHE_SHARE_OF_INPUT=0.98): replace
   the share ceiling with a cache-write-fraction floor (fail when
   cacheWrite < 2% of cachedRead). Measured share ~99.99%, 11/11.
3. Ingestion gate (ai-actuals.ts:59): gate non-cached burn on [50k, 5M]
   when composition is present; total burn on [50k, 50M] labeled coarse
   otherwise. Today the gate rejects all 11 measured burns — the
   calibration loop structurally cannot learn from the only real data.
Causal, not fitted (rate-limited vs unbounded token categories); reduces
to current behavior in a no-cache regime; current defaults still pass
every redefined check. Falsified by: cache-first runs with non-cached
burn > 5M/h, write fractions < 2%, or a fabricated-discount override
surviving ingestion cross-check.

## C2 — Cache-first per-loop composition (sandbox-run; staged behind V1)

Layer A composition only; seam-expressible; must land conditioned on
`promptCachingEnabled`, not unconditionally.
Change: perLoopTokens.uncachedInput {1,2,20}, tool {50,200,1000},
cacheWriteFraction 0.113; cachedRead/output/hours/loop rates untouched.
Sandbox: task tokens 3.26M → 2.51M (3.24x/3.99x measured) and 6.53M →
5.02M (6.84x); cost $5.59 → $3.33, $11.18 → $6.65; Q4 fixture tokens
×0.72, cost ×0.57 on every AI plan; hours, durations, critical paths,
human/reviewer costs, routing all ×1.00; invariants green. Validation
flips passed → unresolved on every task/plan under the CURRENT validator
(99.6% cache share vs the 0.98 ceiling) — the analyst's boundary probe
shows today's validator demands a ~7x overstatement of the measured
uncached input as the price of publishing; V1 is the unblock.
Falsified by: long sessions crossing cache TTL, compaction, or a second
harness with different cache behavior. One control run recommended before
adoption (needs a new owner grant; open quota is zero).

## W3 — Work-anchored token chain (DEFER; nominated target architecture)

Structural: tokens stop routing through time. Per AI item i:
sessions_i = max(1, ceil(E_i / H_sess)), H_sess=4h placeholder;
tokens_session = R × C × 1.113 + R×u + Out(E), with R={8,11,18} measured
requests/session (flat across sizes), C = the existing repository context
mapping (66,983 for the measured repo vs 52–67k/request observed — the
one Layer-B/C constant measurement supports), u≈2, Out = output volume
(the only content-scaling term). agentHours keeps its current derivation —
the point is the divorce: it removes the H×B compensation deliberately,
making the time anchor separately fixable without exploding tokens.
Hand-computed: ~833k/session → 1.07x / 1.32x on the 2h tasks; the 4h task
exposes the unresolved sessions(work) unit (per-item: 2.27x; per-session:
1.14x). Q4 hand-compute: ai_heavy@1 ~670M tokens (×0.21), ~$590 (×0.09),
hours/durations unchanged; needs Layer-3 envelopes re-derived (non-cached
burn falls below the 50k floor).
The floor coincidence examined honestly: 1 item × 1h × 815,656/h matches
measured SESSION totals because two wrong factorizations land on the same
real quantity (~600–900k context volume per session); the durable content
is a per-SESSION anchor, not per-item (the floor path predicts 2.2x over
on the 2-item single-session 4h task).
Missing evidence, named: a 1h size point (~$4.7 pessimistic; discriminates
~800k flat vs ~halving, ~2x separation vs 1.1–1.44x spread; floor
hypothesis pre-registered with corrected polarity — hours ratio SHRINKS),
a >4h multi-session point, a second repository, one non-prescriptive
statement, and the owner's ratify-or-strike on exp3 r2/r3.

## Time anchor (~200x): NO CHANGE proposed

Falsified 11/11, and still not changeable defensibly: (a) the
un-overridable 1h/item floor binds any small anchor and the loops-per-hour
compensation explodes tokens (sandbox: 33–180M); (b) hours feed the
scheduler seam, so a real re-anchor moves plan durations/critical paths
(×2.5–15 in sandbox) on single-repo minutes-scale evidence; (c) measured
hours-per-effort-hour spans 0.0094–0.028 on near-dictation specs — no
value generalizes to genuine backlogs. Change requires: second repository,
non-prescriptive tasks, multi-session sizes, and W3 landed first.

## Ranked
1. V1 ADOPT (after full test battery; each falsified bound replicated as a
   pinned test). 2. C2 staged behind V1 + one control run. 3. W3 defer;
   build offline against the task holdout; pre-register the 1h point.
4. Time anchor: no change.
