# E4 — N-scaling experiment: preregistration draft (no grant attached)

Agent X (experiment designer), overnight phase, 2026-08-15. Written
BEFORE any task authoring, freeze, or spend, in the Experiment-4
preregistration style. STATUS: DESIGN ONLY — no authorization exists; the
spend caps below are a PROPOSAL for an owner grant, not a grant. Every
simulated number reproduces from the committed, seeded script:

```
cd packages/evals && pnpm exec tsx scripts/scratch-x/e4-power-sim.ts
```

## 1. Question and hypotheses

The corpus supports tokens-linear-in-N only inside N∈[7,18] (within-group
elasticity 0.998; support ends at N=18 — round-4b correction of record).
80–94% of a Q4 program's tokens sit beyond that support, priced by a
PRIOR with 3–14× injectable error. E4 buys measured support at
N≈25/50/100/150 and decides the growth shape.

Hypotheses (mechanism → observable), all anchored to agree at the
measured support (T(11) = 632k tokens, eligible-12 median) and diverge
only beyond it:

- **H-lin** (Model A′ plateau: context saturates at P = C_floor + B):
  T = a·N, elasticity β = 1.
- **H-sat** (compaction economy: late-session compaction caps or shrinks
  carried context): T = a·N^0.85, β = 0.85.
- **H-quad** (context accretion, the withdrawn round-1 model: no
  plateau): T = a·N(N−1)/2, β ≈ 2 over the design range.
- **H-mild** (budget-repay: extra exploration budget per session window
  raises the effective slope): generated at β = 1.3 in the power study;
  shape-wise near-linear but steeper — the design must flag it as
  superlinear, and the per-request trajectory analysis (§6) attributes it.

## 2. Design: what varies, what is held fixed

ONE lever varies: **scope** — the number of documented behaviours the
task must cover with direct tests. Everything else frozen:

| held fixed | value |
| --- | --- |
| repository | `expressjs/express`, same pin as Experiment 4 |
| task type | test-expansion (largest existing group; mirrors exp-1 and exp-4 classes) |
| acceptance style | deterministic commands (suite passes; test count ≥ baseline + behaviours; only named files changed) + one evaluator-only behaviours criterion |
| agent / model | claude-code pinned version / claude-sonnet-5 — any version change = new regime = restart level |
| evaluator config | identical across all runs |
| session/agents | single session, single agent, prompt caching on |

Why express and not cba-ai-layer1: smaller exploration budget B (16.6k vs
22–31k) → lower per-request cost at large N; independent codebase; the
behaviour catalogue (documented-but-untested helpers across lib/) is deep
enough to author nested scopes.

**Levels.** Exp-4's express task: 4 behaviours → N ∈ [7,10]. Working
ratio ≈ 2 requests/behaviour (a measured input, re-checked at level 1):

| level | behaviours | target N |
| --- | --- | --- |
| L1 | 12 | ≈25 |
| L2 | 25 | ≈50 |
| L3 | 50 | ≈100 |
| L4 | 75 | ≈150 |

The full 75-behaviour catalogue is authored and committed before L1's
first run. A LEVEL is a behaviour COUNT; a RUN executes a frozen SUBSET
of that size. Because a level is otherwise a single authored task, task
idiosyncrasy is a random effect that repetitions of one frozen task can
never average away (E's code-review finding — §4b) — so reps within a
level use DISTINCT frozen subsets ("variant" structure) wherever the
catalogue allows: fully at L1 (3×12 disjoint) and L2 (3×25 disjoint =
the whole catalogue), partially at L3 (3×50, overlapping by
construction), not at L4 (75 = the full catalogue; its reps share one
task and are labeled so). All subsets are frozen and committed before
any run. If express's documented surface yields fewer than 75 verifiable
behaviours during free authoring, L4 shrinks to the catalogue maximum
and the preregistration records the change BEFORE any spend.

**Realized N is the regressor.** Scope targets N but does not fix it
(within-group logSD(N) ≈ 0.20). Analysis regresses ln(tokens) on
realized ln(N) per run; the scope→N transfer is its own secondary check.

## 3. Confirmatory H-map (bands partition (0,∞); boundaries to middle band)

**Primary: β̂ = OLS elasticity of ln implementer tokens on realized ln N
across all runs of the chosen design.**

- β̂ ∈ (0, 0.90): **SUBLINEAR** — H-sat supported; the linear
  extrapolation in the floor+budget chain overstates large-N cost;
  forecast bands beyond support may keep their lower edge and pull the
  center down.
- β̂ ∈ [0.90, 1.15]: **LINEAR SUPPORTED** — Model A′'s linear term is
  extended to measured support up to max realized N; the out-of-support
  widening in program forecasts shrinks accordingly (to the residual
  spread, not to zero).
- β̂ ∈ (1.15, ∞): **SUPERLINEAR** — the linear chain understates
  out-of-support consumption; the program-level N-extrapolation prior's
  adversarial edge is RAISED, not retired; sub-reading (exploratory): if
  the RSS fit prefers N(N−1)/2, the accretion mechanism returns.

Secondary (pre-stated, same data): (a) RSS shape selection among
{N, N^0.85, N(N−1)/2}, one intercept each in log space; (b) scope→N
transfer: realized median N per level within ×/÷1.5 of target — outside
that band the scope lever itself failed and levels are re-anchored
before interpretation; (c) per-request context trajectory per run (the
plateau is directly observable per run; a second budget ramp = session
re-establishment, feeds H_sess).

## 4. Power (seeded simulation, committed; 4000 trials/cell)

Generative model per §1's anchored shapes: realized
ln N = ln target + 0.20·z; ln T = ln shape(N) + σ_resid·z′ with σ_resid
∈ {0.05, 0.08 central, 0.12 adversarial} (nearly all corpus token
variance flows through N; the residual is the B-budget spread).

P(β̂ lands in the true band), central σ_resid = 0.08:

| design | runs | P(ok\|lin) | P(ok\|sat) | P(ok\|quad) | P(ok\|mild) |
| --- | --- | --- | --- | --- | --- |
| D1 3-lvl ×3 | 9 | 98.4% | 86.9% | 100% | 99.9% |
| **D2 4-lvl ×3** | 12 | **99.9%** | **94.3%** | **100%** | **100%** |
| D3 4-lvl 3/3/3/2 | 11 | 99.7% | 91.9% | 100% | 100% |
| D4 stage-1 {25,50}×3+{100}×2 | 8 | 97.3% | 84.0% | 100% | 99.7% |
| D5 4-lvl ×2 | 8 | 99.2% | 88.8% | 100% | 100% |

Adversarial σ_resid = 0.12: D2 holds 97.9/85.4/100/99.9; D4 degrades to
87.5/74.0/100/97.3. RSS selection accuracy ≥93% for D2 in all noise
scenarios. **These numbers assume no task-level random effect and are
the IDEALIZED ceiling — see §4b, which supersedes them for the
saturating-vs-linear contrast.**

### 4b. Task random effect (E's code-review fix — the honest power)

A level is one authored task; its idiosyncrasy (own B budget, scope→N
quirk) is a random effect σ_task the idealized table ignored. Grounding:
within-group B logSD 0.10–0.12 (~0.05 on totals) is the floor, corpus
between-group sd(ln tokens) 0.391 the ceiling; 0.10/0.20 bracket the
plausible range for same-type, same-repo subsets of one catalogue.
Simulated (4-level design, central σ_resid, P(band ok) lin/sat/quad):

| structure | σ_task | ×3 reps | ×8 reps | sat ≥80% at |
| --- | --- | --- | --- | --- |
| shared task per level | 0.10 | 88/75/100% | 91/75/100% | **UNREACHABLE ≤8** |
| shared task per level | 0.20 | 61/64/100% | 62/63/100% | **UNREACHABLE ≤8** |
| variant subsets per rep | 0.10 | 96/83/100% | 100/94/100% | **3 reps** |
| variant subsets per rep | 0.20 | 83/73/100% | 97/81/100% | **8 reps** |

Honest reading: under a shared task per level, sat-vs-lin power is
capped by the number of LEVELS — no repetition count restores it. The
variant-subset design (§2) restores ≥80% at 3 reps if σ_task ≈ 0.10,
and needs ~8 reps/level (≈32 runs, roughly 2.7× the D2 budget) at
σ_task ≈ 0.20. **Quadratic detection survives every scenario at 100%.**
The confirmatory claim is therefore re-scoped: the PRIMARY question E4
answers unconditionally is SUPERLINEAR-OR-NOT; the sublinear/linear
separation is CONDITIONAL — decidable only if σ_task, estimated from
the variant spread at L1/L2 (6 runs, df≈4, admittedly crude), supports
≥80% power within granted reps. Pre-registered rule: if the σ_task
estimate implies sat-vs-lin power < 80% at the granted budget, the
experiment REPORTS "sublinear-vs-linear undecidable at this scale"
rather than a weak verdict, and the per-run trajectory analysis (§3c,
level-effect-immune because the plateau is observed within each run)
carries the mechanism question.

## 5. Spend (corpus cost model; observed full runs $0.40–1.12 at N∈[7,18])

Basis: implementer $/request 0.0363/0.0418/0.0495 (low/central/adv, from
tokens/request 49.0–66.8k median 56.4k at blended 0.741 $/Mtok);
evaluator/implementation cost ratio 1.0/1.22/1.5; E[realized N]/target =
1.0202.

| design | E[requests] | impl $ (low/central/adv) | TOTAL $ (low/central/adv) |
| --- | --- | --- | --- |
| D2 4-lvl ×3 | 995 | 36.11 / 41.58 / 49.24 | 72.21 / **92.30** / 123.09 |
| D3 4-lvl 3/3/3/2 | 842 | 30.55 / 35.18 / 41.66 | 61.10 / 78.10 / 104.16 |
| D4 stage-1 | 434 | 15.74 / 18.12 / 21.46 | 31.48 / **40.24** / 53.66 |

Per-run: L1 ≈ $1.05 impl / $2.4 total; L4 ≈ $6.4 impl / $14 total
(central). This is an order of magnitude above prior grants ($10 caps) —
that IS the price of measuring beyond support, and it is stated rather
than squeezed.

### 5b. Spend if the world is NOT linear (E's code-review fix)

The table above prices the linear world. Per-run implementation cost at
central pricing UNDER EACH TRUTH (from the script):

| level | lin | sat | mild (β=1.3) | quad |
| --- | --- | --- | --- | --- |
| L1 (N≈25) | $1.06 | $0.94 | $1.36 | $2.55 |
| L2 (N≈50) | $2.13 | $1.70 | $3.35 | **$10.43** |
| L3 (N≈100) | $4.26 | $3.06 | $8.26 | **$42.15** |
| L4 (N≈150) | $6.39 | $4.32 | $13.98 | **$95.15** |

Under quadratic truth L3/L4 are unpayable (an uncensored L4 quad run
needs a ~$218 impl ceiling at P95 realized N) AND unnecessary: the
quadratic signal is decisive far earlier. The design therefore never
buys them in a quadratic world:

**Quadratic off-ramp (pre-registered level-ascent rule).** Ascend to the
next level ONLY if the current level's median implementer tokens < the
geometric midpoint of the linear and quadratic predictions at that
level (L1: 2.23M; L2: 6.36M; L3: 18.08M — all frozen here, before any
run). Otherwise declare SUPERLINEAR on the evidence in hand, cancel the
higher levels, and report — their information is no longer needed and
their quadratic-truth cost is unpayable. The superlinearity signal thus
SURVIVES censoring because the decision is made from completed cheap
levels, never from truncated expensive ones.

**Per-level implementation ceilings (grant ask), sized so no
informative run is censored under any still-possible truth at its
level:** L1 $8 (quad P95 ≈ $6), L2 $25 (quad P95 ≈ $24), L3 $25 and
L4 $30 (these run only after the L2/L3 off-ramps have excluded the
quadratic branch; ceilings cover linear/sat/mild upper tails, mild-L4
P95 ≈ $25). Evaluator per-run ceiling $8 at L3/L4 (scales with criteria
count). Ceiling-hits, should one still occur, are recorded censoring
events reported with the fit — never re-run to replace, never trimmed.

## 6. Recommended execution: two pre-registered stages

**Stage 1 = D4** ({25,50}×3 + {100}×2, 8 runs, variant subsets, total
$31–54 linear-world): decides H-quad at 100% (with the §5b off-ramp
usually firing at L1/L2 in a quadratic world, well before L3) and gives
a first out-of-support β̂ plus the σ_task estimate from the L1/L2
variant spread.
**Stage 2 = complete D2** (add {100}×1 + {150}×3, 4 runs, total $41–69
linear-world): runs UNCONDITIONALLY unless (a) an off-ramp fired —
superlinear declared, remaining budget returned; or (b) the L1/L2
medians sit ABOVE the linear prediction but below the off-ramp midpoint
(mild-world signature): then STOP and return to the owner with the
measured slope, because L3/L4 costs under the measured shape (up to
~$14/run central at β=1.3) must be re-approved against the cap rather
than silently absorbed. The escalation rule is fixed here, before any
data: Stage 2 is not optional on a friendly Stage-1 result.

Aggregate spend proposal for the grant: **HARD cap $130** (adversarial
linear-world D2 total $123.09; quadratic world off-ramps at ≈$87 total;
mild world checkpoints at (b) for re-approval), stage-1 sub-cap $55.
Optional pre-authorized extension (owner's choice, not default): if the
σ_task estimate lands ≤0.10, +$60 buys reps to 5 at L1–L3 and lifts
sat-vs-lin power to ~89% (§4b); at σ_task ≈0.20 the honest answer is
"undecidable at this scale" and no extension is requested. Existing
global ledger and worst-case booking continue unchanged.

## 7. Stop rules (mechanical, pre-registered)

1. Ascending level order within each stage; all runs of a level complete
   before the next level starts. LEVEL ENTRY is gated by the §5b
   quadratic off-ramp: median tokens of the completed level must sit
   below the frozen geometric-midpoint threshold, else SUPERLINEAR is
   declared and higher levels are cancelled (findings reported from
   completed levels only).
2. Before each paid call: refuse if settled-so-far ≥ the applicable cap.
   After each settle: if (remaining planned runs × largest settled
   same-level run cost) > (cap − settled), STOP with "cannot complete
   within cap" — the run count is never quietly reduced. Before each
   LEVEL: project its cost as reps × the current best-fit shape's
   prediction at that level; if settled + projection > cap, STOP and
   re-propose with the measured shape (the mild-world checkpoint, §6(b)).
3. Scope-lever failure: if a level's realized median N < 0.6× target
   (e.g. the agent batches behaviours), STOP after that level; the
   scope→N design is re-anchored and re-preregistered before any further
   spend. Runs already executed remain evidence.
4. Regime change (agent/model version bump mid-experiment): STOP; the
   level restarts under the new regime with the sentinel (E5) run first.
5. Ceiling-hit at L4 under option (b) only: record as censoring, never
   re-run to replace, never trim.
6. Validity gate + transcript cross-check per run, as in experiments
   1–4; a gate-invalid run does not count toward its level and its cost
   still counts toward the cap.

## 8. What this changes and does not change

Changes if run: the N-extrapolation prior (the second-worst program
link, 3–14× injectable) becomes measured up to N≈150; the floor+budget
chain either earns its linear term to ~8× beyond current support or is
corrected in the direction the data says. Does NOT change: review-time
provenance (E1's job — calendar stays refused by G8 regardless of E4's
outcome), repo-blindness (E3's job), the failure branch, production
constants (measurement-only, as always).
