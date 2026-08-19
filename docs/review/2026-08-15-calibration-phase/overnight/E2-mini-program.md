# E2 — Mini-program bridge experiment: full design (owner grant required to execute)

Agent X (experiment designer), overnight phase, 2026-08-15. STATUS:
DESIGN + FREE DRY-RUN ONLY. Execution needs an owner grant (slots 8/8
consumed; expansion currently forbidden — this document is the ask to
bring to the owner). The program definition is code, committed and
validated: `packages/evals/src/calibration/prototype/e2-program.ts`; the
dry-run is its test file (14 tests, green, no model invoked).

## 1. What E2 tests that no single-task run can

The corpus measures pre-scoped, frozen, single-writer, review-free,
all-success tasks. A program is none of those. E2 runs 5–10 REAL backlog
items end-to-end — spec authoring, agent execution, human review, merge,
integration — with the ledger on, measuring in one experiment: N for
unfrozen items, spec-authoring time, rework (q, f), review bottleneck
behaviour, integration overhead, and cross-item correlation. It is the
bridge between the short-horizon stack (measured to ±12% in-support) and
the long-horizon aggregation (currently priors with ≥×30 honest range).

## 2. The program: eight real items on cba-ai-layer1

All eight are genuine open gaps in this repository's measurement
harness, named by the calibration phase itself (consolidated report §15
"harness work, free"; A5's per-request-timestamp request; §11's
unmeasured failure branch). Executing them produces real value even if
every hypothesis dies — the experiment cannot be a waste of work, only
of measurement.

| id | title | owner | review-req | integration | depends on | declared h |
| --- | --- | --- | --- | --- | --- | --- |
| e2-i1 | Per-request wall-clock timestamps in telemetry | ai | YES | — | — | 3 |
| e2-i2 | Failure-outcome capture | ai | — | — | — | 3 |
| e2-i3 | Review-corpus rows as calibration LEVEL observations | ai | — | — | — | 2 |
| e2-i4 | Per-link ratio ledger in benchmark-compare | ai | YES | — | i1 | 4 |
| e2-i5 | Calibration corpus v3 builder (timing + failure) | ai | — | YES | i1, i2 | 3 |
| e2-i6 | Regime-sentinel freeze command (E5 free half) | ai | — | — | — | 2 |
| e2-i7 | Repository #3 wiring spec (E3 prep) | human | — | — | — | 2 |
| e2-i8 | Telemetry contract integration + e2e dry-run | ai | YES | YES | i1, i2, i5 | 4 |

Class coverage (validated by test): human-owned {i7}, AI-suitable
{i1–i6, i8}, review-required {i1, i4, i8}, integration {i5, i8}.

**Dependency DAG** (edges point from prerequisite to dependent):

```
 i7 (human spec)          i6 (sentinel)          i3 (review-corpus wiring)
   [independent]            [independent]            [independent]

 i1 (timestamps) ──────┬──────────────► i4 (ratio ledger)
        │              │
        ├──────────────┴───► i5 (corpus v3) ───► i8 (contract integration,
 i2 (failure capture) ──────►                        e2e dry-run)
        └───────────────────────────────────────────►
   (i1 ──────────────────────────────────────────────►)
```

Mermaid form:

```mermaid
graph LR
  i1[e2-i1 timestamps] --> i4[e2-i4 ratio ledger]
  i1 --> i5[e2-i5 corpus v3]
  i2[e2-i2 failure capture] --> i5
  i1 --> i8[e2-i8 contract integration]
  i2 --> i8
  i5 --> i8
  i7[e2-i7 repo-3 spec, human]
  i6[e2-i6 regime sentinel]
  i3[e2-i3 review-corpus wiring]
```

The DAG has real parallelism (i1, i2, i3, i6, i7 startable at once — the
scheduler question is live), a real critical path (i1/i2 → i5 → i8), and
a real integration item whose cost is the integration-overhead
measurement.

**Acceptance.** Per item: command-checkable criteria (typecheck + suite,
plus item-specific test obligations), listed in the committed definition;
evaluator-only criteria are marked `command: null`. Program-level
integration acceptance (beyond any item): all items terminal with
delivered scope stated; `pnpm -r build` and the evals suite green at the
final merge commit; one measurement row per item, one review-corpus row
per reviewed PR, benchmark records for every agent attempt.

**Free dry-run (done tonight, committed):** schema validation; cycle
detection + topological order; class coverage; every acceptance command
parsed (single plain invocation, shell operators refused) and its script
existence-checked against package.json; every target area
existence-checked. `pnpm exec vitest run src/calibration/prototype/e2-program.test.ts`.

## 3. Preregistered hypotheses (aggregation predictions under test)

Each maps a long-horizon model prediction to a measured readout with
bands fixed before execution. Bands partition the space; boundaries to
the middle band.

**H-E2-1 — shared-offset consistency (DIRECTIONAL, revised per E's code
review).** The original readout (mean pairwise correlation ρ̂ of
residuals) was undefined: with ONE residual per item there are no pairs
to correlate — withdrawn. Prediction unchanged: per-item ln-token
residuals r_i (vs each item's frozen forecast) share a common
program-level offset and do not diversify by √n. Estimable readouts,
from the ≥6 AI-item residuals:
- m̄ = mean(r_i) — the program's REALIZED shared offset (one draw;
  effective n=1 by construction);
- s = SD(r_i) — the within-program spread, which independently tests
  the within-group σ≈0.20 transfer to real items;
- R = n·m̄²/s² — under no shared factor and unbiased forecasts,
  approximately F(1, n−1); reported alongside.
Bands on |m̄| (boundaries to the middle band): |m̄| ≤ 0.10 — no visible
shared offset (one draw licenses NO narrowing of the floor either way);
|m̄| ∈ (0.10, 0.9] — consistent with the corpus between-group σ≈0.42
acting as a shared component (floor supported directionally); |m̄| >
0.9 (>2σ_between) — the shared component exceeds the modeled scale:
widen. Pre-stated label: one program is ONE draw of the shared offset;
the variance SHARE separating shared from idiosyncratic needs ≥3
programs; this experiment checks consistency and catches gross
violations, nothing stronger.

**H-E2-2 — rework rate (q, f).** Prediction (central priors): q ∈
[1, 3] rounds; f such that the attempt multiplier M ∈ [1, 1.27]
(D's label) — adversarial 1.6. Readout: measured q per reviewed item;
measured f from token telemetry (i1/i2 land early on the critical path
precisely so later items measure f properly). Bands on the program
attempt multiplier M̂: [1, 1.27] priors confirmed; (1.27, 1.6] D's label
low, B's adversarial live; > 1.6 rework dominates and the all-success
corpus's silence was hiding the main cost.

**H-E2-3 — review bottleneck.** Prediction: agent generation outpaces
review absorption (feasibility screen ×2.7 central); queue wait, not
agent time, drives item calendar. Readout: Σ review service minutes vs Σ
agent active hours; share of item calendar spent in review queue. Bands:
queue share < 20% — review is NOT binding at this scale (the screen's
optimistic edge gains support); [20%, 60%] — review is A binding
constraint (screen central supported); > 60% — review dominates calendar
(screen adversarial edge supported). Note: 1–2 reviewers and 8 items
make this a point measurement of the screen, not a calendar validation —
E1 remains the calendar key; G8 stays closed either way until E1
completes.

**H-E2-4 — integration overhead.** Prediction: prior +0–15% on items
consumed by integration/merge. Readout: (i5+i8 actual tokens+hours) vs
the same items forecast as standalone, plus integrationMinutes on all
items. Bands on overhead ratio: < 1.0 — integration cheaper than
standalone forecast (batching effect, record direction); [1.0, 1.15]
prior confirmed; > 1.15 prior low, program forecasts must widen the
integration term.

**H-E2-5 — N for unfrozen items.** Prediction: real (intention-shaped)
items land in or above the frozen-task support [7,18] — the support's
transferability is exactly what is untested. Readout: realized N per AI
item vs its declared effort mapped through the corpus group medians.
Bands on median ratio actual/mapped: [0.5, 2] — frozen-task N transfers
to real items (G1's declared-sizing guard gains teeth); > 2 — real items
cost systematically more requests than frozen equivalents (the corpus's
invisible-precondition discount is quantified); < 0.5 — mapped priors
overstate (record direction, investigate batching).

**H-E2-6 — spec-authoring time (level measurement, no prior to test).**
First measured points for the 70–652 h/program unpriced human line:
specAuthoringMinutes per item, human-owned i7 included. No bands — pure
level observation; it seeds the prior for the next program forecast.

## 4. Measurement schema (extends the corpus row)

Committed: `ProgramItemMeasurementSchema` (same file). One row per item;
agent consumption stays in benchmark records (linked via `agentRunIds`),
review-loop measurements stay in the E1 review corpus (linked via
`reviewObservationIds` = `repositoryId#pr-N`), and the program row
carries what neither contains: specAuthoringMinutes, specFrozenAt,
attempts, reworkTokenFraction + basis, integrationMinutes, started/ended,
terminal outcome (merged | abandoned | descoped — abandonment is data),
notes. Synthetic rows carry `evidenceClass: "synthetic_example"` and are
refused from measured analysis by class, exactly as everywhere else in
the calibration stack.

Per-item execution protocol: (1) human authors the real spec from the
summary (measured: specAuthoringMinutes); (2) spec frozen + committed
(benchmark-freeze mechanics, forecast in front); (3) agent executes
(benchmark record, usage telemetry); (4) human review via real PR (E1
row per round); (5) merge in topological order; (6) measurement row
completed and committed. The ledger (predicted/actual per link) runs on
every item from day one — an in-flight 10× miss is visible at item 1 or
2, not at the retro.

## 5. Spend cap proposal and stop rules

Agent spend (7 AI items, unfrozen N — the honest uncertainty IS the
point): central estimate per item $0.6–1.7 impl (N 15–40 at corpus
$/request), rework multiplier 1.3–1.6, evaluator replaced by human
review except deterministic-command evaluator checks (~$0.2/item) →
program central ≈ **$10–18**; adversarial (every item at 2× requests,
M=1.6, one abandoned-and-restarted item) ≈ **$35**. Human spend, stated
because it is a measured output, not a hidden input: spec authoring
~4–8 h, review ~4–10 h, integration ~2–4 h.

Proposal to the owner: **HARD aggregate cap $40**; per-run ceilings
unchanged ($10 impl / $6 evaluator / $20 combined — no E2 item
plausibly approaches them); existing global ledger and worst-case
booking unchanged; measurement-only (no production constant changes from
results, as always).

Stop rules (mechanical):

1. Topological order; an item starts only when its dependencies are
   MERGED (not merely complete).
2. Cap arithmetic per Experiment-4 §1: refuse before any call at
   settled ≥ $40; after each item settles, if (remaining AI items ×
   largest settled item cost) > (40 − settled), STOP and report; the
   item list is never quietly shortened.
3. An item reaching 3 failed attempts is terminal "abandoned" — recorded
   as data (the failure branch!), never retried past that, and its
   dependents are descoped with their own rows.
4. A gate-invalid run (validity gate / transcript cross-check, unchanged
   from experiments 1–4) does not count as an attempt's evidence but its
   cost counts against the cap.
5. Agent/model version change mid-program: STOP; sentinel first; the
   program does not straddle regimes.
6. Review queue congestion is DATA, not failure: no stop rule keys on
   reviewer latency (stopping on the bottleneck would censor the
   bottleneck measurement).

## 6. Success/failure interpretation matrix

| result pattern | interpretation | consequence |
| --- | --- | --- |
| All 8 merged; H-E2-1 \|m̄\| ∈ (0.10,0.9]; M̂ ≤ 1.27; queue share 20–60%; overhead ≤ 1.15; N ratio ∈ [0.5,2] | Aggregation model's central structure SUPPORTED at small scale | Program-level bands keep current widths; E1+E3 remain the blocking gaps; propose scaling E2's protocol to the next program |
| Items merge but M̂ > 1.6 or overhead > 1.15 | Rework/integration priors were the optimistic fiction B warned about | Widen the rework/integration links to the measured values; the compute-budget cap output widens; naive-anchor destruction gets a second measured leg |
| Queue share > 60% | Review bottleneck confirmed as dominating at even 8-item scale | The feasibility screen's adversarial edge becomes central; "add review capacity or do not commit" moves from robust advice to measured fact |
| N ratio > 2 (real items cost ≫ frozen equivalents) | The corpus's pre-scoped precondition was worth ≥2× — small-task excellence was conditional | All program forecasts inherit an unfrozen-item multiplier; E4's frozen-task levels get a stated external-validity caveat |
| \|m̄\| ≤ 0.10 | Shared offset invisible in this program's single draw | Correlation floor stays as POLICY (labeled), not measurement; no narrowing is licensed either way (one draw cannot retire a floor) |
| ≥1 item abandoned at 3 attempts | First measured failure-branch observation | P(failure) gets its first real rate; the ≤0.21 rule-of-three bound gets company; reserve becomes partially measured |
| Program cannot complete under $40 | The cost priors for real items were low — itself a headline measurement | STOP per rule 2; report measured burn vs prior; re-propose with measured numbers (never a silent cap raise) |
| Spec authoring ≫ declared (i7 or AI-item specs) | The invisible-precondition line (70–652 h at Q4 scale) is real and large | The human line enters program forecasts as a measured level, not a footnote |

Failure to launch (no grant): the program definition still stands as the
next quarter's measured-harness backlog; items i1, i2, i6 are
independently valuable and individually small enough for ordinary
development without experiment framing — but then WITHOUT the
measurement rows, which is precisely the difference the grant buys.

## 7. What E2 does not do

It does not unlock calendar (E1 does; G8 keys on review-service
provenance, and 8 items with 1–2 reviewers cannot measure a service-time
distribution). It does not break the repo-holdout blindness (E3). It
does not test N beyond ~50 (E4). It is the only experiment that tests
the JOINS: correlation, rework, integration, unfrozen N — the places
where the Q4 catastrophe scenarios C2/C3 live.
