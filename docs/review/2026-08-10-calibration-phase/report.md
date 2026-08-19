# Calibration generalization phase — consolidated report (2026-08-10)

Companion artifacts in this directory: `model-map.md`, `error-trace.md`,
`sandbox-report.md`, `candidates.md`. All work in this phase was free and
local; no paid execution occurred; the run-authorization guard holds zero
open quota.

## 1. Model architecture map
See `model-map.md`. Entry `generateScenarios` → templates → scheduler →
`estimateAiUsage` (L1 infer → L2 cost → L3 validate) → cost → policy →
selection. Calendar→consumption is SEVERED (work-driven agent-hours,
duration-independence pinned); AI speed→calendar couples through exactly
one seam (`aiExecutionCapacityFrom(benchmarks)`); coordination, mentor and
subscription are the only calendar-bound cost lines.

## 2. Evidence map
The 11 live runs (9 confirmatory) constrain Layer A directly (hours anchor
falsified ~200x; loops-per-hour falsified as a time rate; composition
falsified under cache-first; cache-write fraction 0.038–0.113, median
0.061; burn ceiling 5M falsified at 13.2–33.4M/h total — but non-cached
burns 0.93–2.05M/h sit INSIDE the band), touch Layer B/C at one point each
(effort→hours mapping; context 52–67k/request vs mapped 66,983), and touch
Layers D/E/F not at all. The large-plan suite now protects D/E/F
mechanically (16/104/320-packet fixtures; routing/human-work/review
speed-invariance, chain floor, add-work monotonicity, 20→200 scaling,
determinism at quarter scale).

## 3. Root cause of the forecast error
`error-trace.md`: tokens = hours × burn, where the SAME wrong time anchor
inflates hours (~200x) and deflates burn (~20–40x); the residual token
error (~5x) is the work chain (loop count ~3x × per-loop ~1.7x, of which
~1.33x is falsified composition). Fixing either factor alone exposes the
compensation (sandbox-demonstrated: 20x under / 100x over). The
un-overridable 1h/item floor binds any small hours anchor (and
accidentally reproduces per-session token volume at n=1 items); Layer-3
bounds and the ingestion gate encode the pre-measurement worldview and
reject all measured data.

## 4–5. Large-plan fixtures and invariants
`datasets/large-plans.ts` + `large-plan.test.ts` (12 tests): described in
§2. Building them surfaced and fixed a fail-open sensitivity-level edge
(unknown level routed to AI; now fails closed; legal levels unchanged).

## 6. Candidates, sandbox behavior, and reviewer verdicts
`candidates.md` (fresh analyst, all 12 questions answered per candidate)
and the independent generalization review (fresh reviewer; all arithmetic
re-derived, C2 re-run through the sandbox independently):

- **V1 regime-true validation/ingestion — REVISE.** Points 1–2 (burn check
  over NON-cached tokens against the unchanged [50k,5M]; write-fraction
  floor replacing the 0.98 cache-share ceiling) verified causal and safe
  (defaults pass; no forecast moves under default benchmarks). Point 3
  (ingestion unlock) REJECTED as written: `deriveTokenBurn` applies a
  total-burn scale to every per-loop component with hours uncorrected —
  task-level evidence would mechanically inflate plan tokens ~20x. The
  consumption semantics must be redesigned first, and
  `deriveAiScaleEvidence`/`COMPANY_HISTORY_MISMATCH` re-keyed in the same
  commit. The 2% write floor must be session-length-aware (short-session
  ratio; false positives land on enterprise sessions).
- **C2 cache-first composition — REVISE.** Numbers independently
  reproduced (tasks 3.24x/3.99x/6.84x vs measured; Q4 tokens ×0.718, cost
  ×0.566; everything else ×1.000; invariants green; genuine correction,
  not absorption — the work-chain overshoot stays visible). Blockers: the
  conditioning seam (`promptCachingEnabled`) does not exist in core; the
  write fraction must be median-labeled (0.061) or explicitly conservative
  (0.113); one control run (long-session or caching-off) is a hard
  precondition — requires a new owner grant; stage strictly behind V1
  (under the current validator the truthful composition flips validation
  to unresolved: the validator demands a ~7x overstatement of a measured
  quantity as the price of publishing). Band coverage stays 0/11 even
  after C2 — the level error remains and must be disclosed.
- **W3 work-anchored token chain — NEED MORE EMPIRICAL EVIDENCE.** The
  one measured anchor (per-session volume ≈ R×C×1.113 ≈ 833k, R flat
  across sizes) is real; H_sess=4h is invented (no session exceeded 200s),
  the sessions(work) unit is unresolved (2.27x vs 1.14x on the 4h task),
  the 2h-task 1.07x is in-sample, and two invariant breaks are confirmed
  (phase-sum exactness under ceil; revision-loop keying). Nominated as
  TARGET ARCHITECTURE (it removes the compensation, making the time
  anchor separately fixable — sandbox candidates A/B prove nothing else
  does), to be prototyped OFFLINE against the task holdout with its
  sessions unit pre-stated.
- **Time anchor — NO CHANGE, ACCEPTED.** Falsified 11/11 and still not
  changeable defensibly (floor binding; scheduler coupling ×2.5–15 on
  critical paths; 3x spread on near-dictation specs only). Disclosure
  obligation: the customer-facing assumption text should say the hours
  anchor is under active recalibration and overpredicts massively for
  cache-first agent harnesses on prescriptive tasks.

## 7. Before/after (sandbox, per scale)
`sandbox-report.md` + reviewer rerun: C2 at small/medium/quarter: AI
tokens ×0.72, AI cost ×0.57, agent-hours/durations/critical
paths/human/reviewer/routing ×1.00. V1: no default number moves. W3
(hand-computed, unmeasured H_sess): Q4 AI tokens ×0.21, cost ×0.09 —
NOT publishable on current evidence.

## 8. Recommendation
**Defer all production calibration this phase** (the mandate's option B),
with a concrete adoption path: implement V1 points 1–2 with the reviewer's
revisions and pinned falsified-bound tests → build C2's conditioning seam
and re-label its constants → run the C2 control (needs grant) → adopt C2
behind the flag → prototype W3 offline → only then revisit the time anchor.
Task-level evidence was applied at plan level nowhere in shipped code; the
one candidate that would have done so (V1 point 3) was caught in review.

## 9. Next empirical experiment (priority order; ALL need a new grant)
1. **Second repository** (~2h task, 3 reps, ~$3–5 expected, ≤$16/run
   worst-case at prior ceilings): every conclusion carries the one-repo
   caveat; unlocks the repository holdout and tests C, R, and the context
   mapping's slope.
2. **C2 control run** (1 rep, caching-off or long-session variant).
3. **1h size point** (3 reps, ~$3): discriminates W3's flat-tokens
   (~800k) vs the current chain (~halving), with the corrected floor
   polarity (hours ratio SHRINKS) pre-registered.
4. **>4h multi-session task**: the only way to measure H_sess.

## 10. Authorization request (no spend without it)
Recommended first grant: second-repository experiment — up to 4 paid
executions (1 smoke + 3 rounds), ceilings $10 implementation / $6
evaluator / $20 combined per run, worst-case incremental exposure $64
booked sequentially (≤$16/run), expected ~$4–6 total against the $38.14
remaining. Would be pre-registered, frozen, blinded, and design-reviewed
before any spend, with the run-count counter enforcing the grant.

## 11. Repository state
Branch `accuracy/layer1-calibration`, nothing pushed, tree clean. Phase
commits: 6458003 (eligibility scope), 82ca7a8 (fixtures + invariants +
fail-closed guard), 8b71475/16b29d3 (sandbox), 724d5cf (map + trace),
898558a (candidates), plus this report. Corpus: 11 measured records (9
confirmatory), 3 task groups, task holdout scoring, repository/time
holdouts refusing. Experiment ledger $11.86 of $50; run-authorization
file: zero open quota.
