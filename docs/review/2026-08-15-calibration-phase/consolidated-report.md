# ARCHITECT Calibration Phase — Consolidated Report (2026-08-15)

Five-agent adversarial loop (A short-horizon, B long-horizon, C statistics,
D architecture, E adversarial reviewer), four rounds plus an amendment
cycle. Every number is reproducible from committed scripts (scratch-a/…-e/,
q4-scenario.ts, fit-candidates-v3.ts, verify-*.py/ts). No paid runs, no
slots, no production changes, no Experiment-4 edits.

## 1. Current chain and where the error enters

Production (ai-drivers.ts et al.): human effort ×2.0 (`agentHoursPerEffortHour`)
→ agent-hours ×6–10 loops/hour → per-loop tokens → cost. Measured: the
first constant is 72–231× HIGH (measured 0.0086–0.0278 h/effort-h), the
second 14–41× LOW (measured 203–584 requests/active-hour); they cancel to
a 5.5× median token error that Layer-3's hour-ratio checks are
structurally blind to. The context-per-request link is the one that holds
— but as a repo-invariant HARNESS FLOOR (~39.6k, geoSD 1.008 across all
14 trajectories in both repos) plus a task exploration budget, not as the
repo-size mapping we believed: mapping level right within its band at the
measured points (Exp-4 R_ctx 1.245), slope overstated (measured 1.17×
across a 5.2× LOC gap vs mapped 1.63×), mechanism mostly wrong (E's
round-1 ruling; the floor+increment model out-predicts the mapping).
Chain diagram: round1/agent-D.md; rebuilt version round2/agent-D-revision.md.

## 2. The corpus

`packages/evals/results/calibration/corpus-v2.json` — immutable,
versioned; 14 measured runs (12 confirmatory-eligible; auth-5 rows
flagged, never headlined), 4 task groups, 2 repositories (112,738 and
21,478 LOC), one regime (claude-sonnet-5 / claude-code 2.1.229–232).
Implementation usage strictly separated from evaluator usage everywhere
(E verified: zero contamination in any candidate). v2 fixed v1's
outputTokens column (streamed snapshot lower bound; all 14 rows
corrected — found by A, drove C's pricing retraction).

## 3. Short-horizon findings

- Consumption structure: input tokens = (C_floor + B)·N − D; tokens are
  LINEAR in request count N (within-group elasticity 0.998; the quadratic
  trajectory model was withdrawn in round 2 — trajectories saturate).
- All run-to-run variance concentrates in N (log-SD ≈ 0.20; the
  exploration budget B is N-independent, corr −0.03). The ~51% Exp-4
  token spread is request-count stochasticity.
- Cost derives EXACTLY from composition at list prices (cache-write
  $3.75/M 5-min TTL; every recorded cost reproduces to ≤$0.0014) — cost
  must never be fitted independently.
- Hours: in-group skill is real (LORO 0.084 at the 0.094 floor) via
  N × latency (1.90 s/req + 115 tok/s, R²=0.96) — but out-of-group the
  evidence is one-fold-driven (p≈0.31, E's audit). Ship hours as a
  labeled constant or derived output with wide bands, not as a driver.
- P(failure): unfittable — 14/14 succeeded; rule-of-three bound ≤0.21.

## 4. Long-horizon findings

Aggregation is attempt-based work items under a three-level factor model
(shared regime M × repo R × task T × idiosyncratic), sampled by seeded
Monte Carlo around the EXISTING production DAG scheduler; reviewer
capacity is the binding constraint in every non-optimistic scenario
(agents at measured speed generate 0.1–10× a 10h/wk reviewer's capacity
in review demand). Three structural protections: (i) correlation floor —
the shared regime offset has effective n=1, so program bands never narrow
by √n on shared components; (ii) calendar comes only from the scheduler,
never from summed agent-hours; (iii) domain-of-validity gates with
measured-coverage share reported.

## 5. Candidates tested

C1 production; C2d global multiplicative with derived cost; C3
recalibrated hour-based; C4 request/loop with repo mapping; C5 hybrid
with disagreement widening; C6≡C7 floor+budget request chain (A′ and D's
chain proved bit-identical; D adds the mandatory per-link ledger and
divergence gate). Full tables: round2/agent-C-revision.md,
round3/agent-C-empirical.md (scripts committed).

## 6. Holdout results (eligible n=12, median |ln error|)

| candidate | tokens LORO/LOGO/LOREPO | notes |
| --- | --- | --- |
| C1 production | ~1.65 everywhere | coverage 0/36; bands disjoint from reality |
| C2d global ÷5.16 | 0.189 / 0.193 / 0.196 | robust everywhere; cost derived; LORO cost coverage 12/12 |
| C4 mapped requests | 0.181 / 0.168 / 0.154 | REJECTED: cross-repo total is mirror-cancellation (links 0.32–0.49 vs total 0.15); dropping the mapping IMPROVED error |
| C6/C7 floor+budget | 0.111 / 0.195 / 0.511 | sweeps in-repo; ties C2d on new groups; REPO-BLIND (LOREPO ≈ null) |

Hours: no candidate beats the no-feature null out-of-group decisively.
Deployment (new-group forecast mode): C6 0.65–1.80× (median 0.195);
bands must use between-group σ≈0.42. Noise floors (replicate σ): tokens
0.235, cost 0.116, hours 0.140 — nothing can honestly beat these.

## 7. Adversarial objections and resolutions

E raised 20 round-1 objections; all resolved (18 by verified revision,
1 conceded by E, 1 resolved by conditioning); round-3 audit found the
harness leakage-CLEAN and the corpus governance-clean. Signature
resolutions: A's vacuous self-reconstruction → honest LOGO; C's pricing
finding → retracted (corrupted column); C4's celebrated transfer →
exposed as relocated cancellation; B's irreproducible 159× → scripted
152×; B's unfalsifiable floor → split into measured quantities + a
labeled POLICY reserve; round-4 attack → G8 gate (below). Full ledger:
round3/agent-E-audit.md, round4/agent-E-crosshorizon-attack.md.

## 8. Remaining disagreements (preserved, not averaged)

- Hours out-of-group skill: C says structure exists (N×latency); E says
  the evidence is one fold (p≈0.31). Preserved as: emit hours with wide
  bands; resolve with per-request timestamps (harness gap) + new groups.
- C2d vs C6 for new task groups: statistically tied on tokens
  (0.193 vs 0.195). C6 is preferred structurally (interpretable links,
  ledger); the tie is real and only new-group data breaks it.
- Trajectory mechanism (A′'s saturation model) is corpus-untestable at
  group level (E: corpus-level C6 reduces to medians). Needs
  per-request instrumentation on longer tasks.

## 9. Recommended architecture

Two-regime, shared primitives, ledger-first:
- SHORT-HORIZON (primary): regime-keyed floor+budget request chain —
  N from work characteristics (group median where measured; effort as
  ordinal prior only), context = C0(regime) + B(task), output = ω·N,
  tokens linear in N, cost derived at pricing snapshot, hours derived
  (N × latency) with wide bands. MANDATORY per-link ratio ledger on
  every forecast; dual-path divergence (requests-path vs effort×burn
  path) widens bands instead of being resolved silently.
- NEW REPOS: C2d global factors (bounded 21k–113k LOC evidence) until a
  measured G(repo) increment model exists (repo #3).
- LONG-HORIZON: attempt-based seeded MC over the existing DAG scheduler
  with correlation floors; outputs — compute-budget cap, binding-
  constraint identification with sensitivity ranking, naive-anchor
  destruction. Calendar and total-delivery-cost are REFUSED by the G8
  prior-provenance gate while the binding constraint (review service
  time) is provenance-PRIOR; the engine emits a feasibility screen and a
  measurement demand instead of a date.

## 10. Uncertainty model

Lognormal per-link with the measured decomposition (within-group 0.20;
between-group 0.42; shared-regime effective n=1, no √n narrowing);
combined multiplicatively into stated LOWER-BOUND bands; coverage
reported against replicate noise floors; bands widen mechanically
outside measured support (N>18, repos outside 21k–113k LOC, any new
model/agent version = new regime with the reserve until measured).

## 11. Bad runs are data

No run was trimmed or excluded for inefficiency at any point (E
verified). The messy r3-valid (51% more tokens than its twin) sits at
~P83 of the fitted distribution — inside. Variance lives in N, so the
model prices wandering, retries, and debugging as more requests, not as
outliers. Failures: unmeasured; the corpus supports only the ≤0.21
bound, and the failure branch is carried as an explicit reserve.

## 12. Long-project protection

Five mechanisms: correlation floors (no √n on shared factors); calendar
severed from summed agent-hours (scheduler-only); domain-of-validity
gates with measured-coverage share; the G8 prior-provenance gate
(refuses outputs whose binding constraint is an unmeasured prior —
closes the "optimistic priors pass every gate" authority-laundering
hazard E proved); naive-anchor destruction (the linear extrapolation of
measured medians falls OUTSIDE the honest band — the engine says so).

## 13. Production learning design

Versioned corpora (v1→v2 precedent); every real analysis records
predicted vs actual per link (the ledger makes this structural);
hierarchical shrinkage: regime prior → ARCHITECT corpus → org history →
repo/task evidence, with sparse cells shrinking toward the parent;
calibration updates are proposed as new corpus versions, holdout-tested
against history, auditable and reversible; no single observation ever
mutates production.

## 14. Exact proposed production changes (NOT implemented)

1. Replace the effort→hours→burn consumption chain with the floor+budget
   request chain (C6) for short-horizon known-regime forecasts.
2. Demote `agentHoursPerEffortHour=2.0` and the 6–10 loops/h constants to
   the secondary cross-check path (effort×burn ~242k tok/effort-h).
3. Context link: C0(regime) + B(task); repo mapping predicts only the
   increment; current mapping slope corrected or gated.
4. Cost: strictly composition × pricing snapshot (already exact).
5. Hours: derived output with wide bands; the 1h/item floor removed.
6. Add the per-link ratio ledger and G8 prior-provenance gate to the
   plan engine's output contract.
7. Long-horizon: seeded-MC aggregation over the existing scheduler with
   correlation floors; three safe outputs; calendar refusal while
   review-time is a prior.
All gated on owner approval + the minimum experiments below.

## 15. Minimum experiments before deployment

E1 review-loop instrumentation (~30 real PRs; unlocks calendar outputs —
the single highest-value measurement). E2 instrumented mini-program of
5–10 real backlog items (needs owner grant; tests aggregation,
integration, rework). E3 third repository (breaks the C2d/C6 tie and
repo-blindness; cheap). E4 N-scaling probe (one task engineered for
N≈50–150; tests linearity beyond support). E5 regime sentinel (rerun one
frozen task per new agent/model version; prices regime drift). Plus
harness work, free: per-request timestamps; failure-outcome capture.

## 16. Git state and artifacts

Branch accuracy/layer1-calibration, pushed through the loop's final
commit. Artifacts: corpus v1/v2 + builder; round1/ (4 proposals +
E review); round2/ (4 revisions); round3/ (empirical head-to-head +
E audit); round4/ (cross-horizon + attack + amendment); scratch-a…e
scripts (all numbers reproducible); this report. Spend this phase: $0.
Production constants, Experiment-4 records, YC demo: untouched.
