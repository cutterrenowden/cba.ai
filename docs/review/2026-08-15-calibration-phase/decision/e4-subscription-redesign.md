# E4 subscription-mode redesign: information-optimal N-scaling program

Agent X (statistical-power specialist), 2026-08-17. Owner approved
subscription-mode execution (~zero marginal invoice, PENDING the
comparability gate); the $10/$20/$130 tier structure of
`decision/e4-tiers.md` is superseded for spend but its validity
machinery, frozen thresholds, and off-ramps are reused as QUOTA
protection. The optimization target is information per run under plan
quota, not dollars. All power numbers reproduce from the committed sim
(`packages/evals/scripts/scratch-x/e4-power-sim.ts`, sections
`SUBSCRIPTION NESTED-DESIGN POWER` and `SIGMA_N PRECISION`).

## 1. Program structure: cells × reps

| block | cells | target N | design | runs | impl tokens | evaluator tokens |
| --- | --- | --- | --- | --- | --- | --- |
| A — σ_N / in-support | 3 existing frozen tasks (globtoregexp, express-utils, changesurface) | 8–13 | 3 cells × 6 IDENTICAL reps | 18 | ~11.3M | ~6.0M (1-in-3 sample) |
| B — scale (nested) | 4 levels × 3 distinct frozen subsets each | 25 / 50 / 100 / 150 | 3 subsets × 3 identical reps per level | 36 | ~168M | ~21.6M (1 per subset) |
| C — out-of-support probe | 1 large-scope task on cba-ai-layer1 (express catalogue tops out ≈150) | ≈250 | 1 × 3 | 3 | ~43M | ~7.5M (all runs) |
| D — failure probes | 2 hard-bar cells (N≈11, N≈50) | 11 / 50 | 2 cells × 6 | 12 | ~29M | ~18M (all runs) |
| E — api_credits anchors | 2 block-A cells re-run INVOICED | 11 / 50 | 2+1 | 3 | (invoiced) | (invoiced) |

**Expected totals: 69 subscription runs + 3 invoiced anchors; ~252M
implementation + ~53M evaluator ≈ 305M tokens.** Linear-world central;
under superlinear truths the off-ramps (§6) cancel the expensive cells,
so the total can only fall. Calendar: ~12–14 batches at ≤6 runs/batch.
Marginal invoice: **~$7 central (≤$12 adversarial) per regime version**
— the three anchors only.

Nested-cell logic (why subsets AND identical reps): identical reps of
one frozen subset estimate σ_N and σ_resid (variance, not just means);
distinct subsets at the same size estimate σ_task (the quantity the
task-effect fix showed caps shape power); levels estimate the
elasticity. One design, three variance components, each with stated df.

## 2. Power / information per question (honest, task effect included)

**Linear-vs-superlinear:** 100% at every design size (quad β-band 100%,
mild flag 98.5–100%); the per-level off-ramp threshold test is
≥99.7%/run independently. Settled by any block-B prefix.

**Saturating-vs-linear (the expensive contrast):** S3×3 (36 scale runs)
84.1% at σ_task = 0.10 / 76.9% at 0.20; the ADAPTIVE rule (§6) adds a
4th subset per level (+12 runs → S4×3) when the measured σ_task
projects power < 80%, restoring 87.2% / 80.1%. This is the first design
in the program that can actually decide this contrast at ≥80% under
pessimistic task heterogeneity — the invoice-capped tiers could not.

**σ_N (stochastic request count):** current corpus support is df = 6
(5+3 reps, two cells) → rel SE 28.9%, 90% CI on 0.20 = [0.124, 0.322] —
too wide to price run-to-run bands honestly. Program pooling: block A
df 15 + block B within-subset df 24 = **df 39 → rel SE 11.3%, 90% CI
[0.166, 0.241]**; distinguishes σ_N 0.20 vs 0.30 at >3σ. Per-level
within-task sd (df 6/level) powers the trend test for σ_N GROWTH with N
— the variance model beyond support, currently an assumption.

**Floor stability:** every run re-measures first-request context for
free (per-request telemetry); 69 runs across two repos and 20×+ scale
range monitor the 39.6k harness floor (corpus geoSD 1.008); band: geoSD
< 1.05 = stable; the N≈250 probe additionally tests H_sess/compaction
(second budget ramp = session re-establishment, directly observed).

**P(failure) — data we lack entirely (14/14 successes, bound ≤0.21):**
block D gives the first measured failure rate (n=12 at a bar where
failure is plausible), plus failure-MODE consumption (do failures burn
more tokens? wedge? truncate?). Free bonus: 54 standard-bar
subscription successes pooled with the corpus tighten the standard-bar
rule-of-three bound from ≤0.21 to ≈≤0.044 even if nothing fails.

## 3. Failure-probe design (measurement rules UNCHANGED)

Hardness lives in CONTENT, not in rules: same freeze mechanics, same
deterministic acceptance style, same 21-check gate, same recording. The
bar is raised by a frozen adversarial edge-case suite added to the
acceptance commands — authored free and VERIFIED PASSING against a
reference implementation before freeze, so a failure measures agent
capability shortfall, not task impossibility. Prior P(fail) ~30–60%
(deliberately uncertain — that is the point). Failures are recorded as
first-class outcomes with partial usage; DEPENDENCY: the
failure-outcome-capture harness item (e2-i2, free) must land first.
No run is ever retried-to-success inside a cell; a failed run is a
completed observation.

## 4. Evaluator policy: subsample, with escalation (the big quota saver)

**The evaluator is NOT needed for every N-scaling rep.** The measured
quantities of this program — requests, tokens, composition, trajectory,
timing — come from telemetry; completion validity is carried by the
deterministic commands (suite passes; test count ≥ baseline +
behaviours; only named files changed). The evaluator's marginal
contribution is auditing the coverage criterion against gamed tests
(trivial tests inflating the count). Note the risk direction: gaming
produces FEWER requests/tokens per behaviour, biasing scaling DOWNWARD
— so it must be policed, but not on every run. Policy:

- evaluator on 1 identical rep per subset (every task content audited
  ≥ once), on ALL probe (C) and failure (D) runs, and on the anchors;
- escalation: if any audited run fails the evaluator while passing
  deterministic checks, the evaluator runs on 100% of that cell and the
  cell's unaudited runs are re-audited before use;
- every run additionally gets a free deterministic proxy (diff lint:
  assertion count, distinct behaviour references).

Saving: full coverage would cost ~105M evaluator tokens; the subsample
costs ~53M — ~50M tokens (~half) saved with the audit guarantee stated.

## 5. api_credits anchors and pricing-identity reverification

What remains invoiced, deliberately: **3 anchor runs per regime
version** (2 × N≈11 on a block-A cell, 1 × N≈50 on a block-B subset),
serving two purposes at once: (a) PRICING IDENTITY — recorded cost must
reproduce from composition × pricing snapshot to ≤$0.0014, keeping the
cost-derivation link measured while the bulk program runs uninvoiced;
(b) COMPARABILITY GATE — paired same-task cells. **Admission band
(reconciled per E's review): D's ×/÷1.39 GOVERNS.** Derivation: 1.39 =
exp(1.645·0.20), the 90% band of the measured within-group logSD, i.e.
matched to the noise scale of the paired test; my earlier ×/÷1.25 was
not — at 3v3 anchors it would false-reject genuinely comparable modes
20.5% of the time versus 6.1% for 1.39 (sim, `COMPARABILITY ADMISSION
BAND`). Ruling: paired mean-log difference within ×/÷1.39 on tokens AND
requests = ADMITTED; outside = quarantined (exploratory telemetry
only); the ×/÷1.25 figure is DEMOTED to a watch threshold — a
difference in (1.25, 1.39] triggers extending anchors to 4v6 (false
reject 1.8%, detection of a true ×1.5 shift 70.8%) before any
admission. Cadence: re-run the anchor trio on ANY agent version change,
model change, or pricing-snapshot change; otherwise none. NO
subscription run becomes corpus-eligible before the gate passes.

## 6. Quota governance (proposal)

1. **Batching:** max 6 executions/batch, one batch/day; max 45M tokens
   (impl+eval) per day; max 6h wall-clock per batch; a single run
   exceeding 2h wall-clock is stopped and recorded with its partial
   usage (an observation, not a retry).
   **The daily token budget is ENFORCED, not intended (E fix 2):
   REQUIRED harness feature, blocking alongside e2-i2** — before each
   launch the batch runner reads the day's cumulative `tokensConsumed`
   from the run ledger and REFUSES the launch when cumulative + the
   worst-case estimate for the candidate run (its level's adversarial
   per-run tokens) would exceed 45M. Ships with a unit test: a fixture
   ledger sitting near the budget must produce a refusal, and a
   same-day re-check after a settle must see the new total. No launch
   path may bypass the check (same structural pattern as
   `assertDriverIntegrity`).
2. **Mandatory escalation triggers (E fix 3 — mechanical, not notes).**
   Each of the following ends the batch immediately, gate-flags the
   affected run, and PAUSES the program pending owner review (resume
   requires a recorded decision):
   - throttle or usage-limit EVENT (tokens to the event recorded as
     partial; hours contaminated and flagged);
   - throttle WARNING from the provider, even without enforcement;
   - latency spike: a run's median inter-request latency exceeding 3×
     the fitted latency-law prediction (1.90 s/req + 115 tok/s) for its
     size;
   - any authentication/permission event mid-run;
   - any evaluator-audit failure under §4's escalation.
   ≥2 triggers in any 7-day window: the program stays paused until the
   owner explicitly re-authorizes — subscription mode must not degrade
   the shared plan.
3. **Sequencing + off-ramps as quota protection:** blocks A → B
   (ascending levels, off-ramp per `e4-tiers.md`: superlinear at a
   level cancels higher levels AND block C) → C → D. Anchors run with
   block A (gate first).
4. **Adaptive allocation (pre-registered):** after block-B batch 1
   (one subset ×3 per level), estimate σ_task; if projected sat-vs-lin
   power < 80%, extend to 4 subsets/level (+12 runs). Identical-rep
   extensions in block A stop when the σ_N CI improvement per
   additional cell falls below 5% relative (from df 39: one 6-rep cell
   → −6%, second → −5.3%, third < 5% → stop; hard ceiling df ≈ 51).
5. **Marginal-information stop (general):** a question is CLOSED when
   its next batch's projected CI-width reduction < 5% relative (σ_N,
   β̂, failure rate each tracked); closed questions release their
   remaining cells.
6. **No run-forever — the cap is MECHANICAL (E fix 1):** the future
   subscription-mode authorization entry in
   `packages/evals/results/paid-run-authorizations.json` carries
   `maxLiveExecutions: 80`, enforced by the existing run-authorization
   guard exactly as paid grants are — execution 81 is refused
   structurally, whatever anyone intends. Every run still enters the
   run ledger with $0 invoice plus full token counts under that entry;
   the pre-registration is amended only BEFORE the affected batch,
   never after data.

## 7. What this supersedes and what it keeps

Supersedes: the tier spend caps as the binding constraint (quota
replaces invoice). Keeps, unchanged: frozen catalogues and thresholds
(6.36M / 18.08M midpoints), variant-subset structure, per-run validity
gate + transcript cross-check, regime pinning (version change = STOP +
sentinel + new anchor trio), the H-map bands of
`overnight/E4-n-scaling.md` §3, and the honesty rule that σ_task ≈ 0.20
with power still short after S4×3 is reported as "undecidable at this
scale", not squeezed.
