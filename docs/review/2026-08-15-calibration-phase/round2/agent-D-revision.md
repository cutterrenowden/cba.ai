# Agent D — Round 2 revision (response to E's objections D1–D5)

Verdict received: REVISE. Each objection is answered below with a revision or
an evidence-backed rebuttal. All numbers recomputed against
`packages/evals/results/calibration/corpus-v2.json` (finalized `outputTokens`)
and the raw per-request records under `packages/evals/results/benchmark/**` by
`packages/evals/scripts/scratch-d/agent-d-round2-verify.mjs` (sections [1]–[7];
read-only, deterministic, no cost). Round-1 document:
`../round1/agent-D.md`.

**corpus-v2 refresh, first:** verified that v2's finalized `outputTokens`
equals `implementationTotalTokens − uncached − cacheCreation − cacheRead` in
all 14 rows [1]. My round-1 composition numbers (output-per-turn 426–1,728,
cache-read share of input side 83.0–96.3%) were already computed from that
identity, never from the corrupted field, so v2 confirms them unchanged. All
scratch-d scripts now read v2.

---

## D1 — Path A's context link inherits the C4 cancellation. ACCEPTED; link re-anchored as floor + increment

E is right, and my own "RETAINED, validated" wording overstated what Exp-4's
band check validated. I re-verified E's mechanism independently from the raw
per-request records [4][5]:

- **First-request input-side context is 39,243–40,064 in every one of 14 runs
  across both repos** (geoSD 1.008× — the tightest quantity in the entire
  dataset, tighter than tokens/request). A 112,738-LOC 12-package monorepo and
  a 21,478-LOC single package open within 2% of each other. This is a
  harness floor (system prompt + tool definitions + task statement), not repo
  context.
- Trajectories saturate: session context growth B = (last − first request
  context) is a task-group constant — changesurface 22.26–22.41k,
  globtoregexp 23.06–31.80k, ignorerules 29.20–32.92k, express 15.51–19.39k —
  while N varies 2.6×. corr(ln N, ln s) = **−0.708** across runs, **−0.922**
  within the five globtoregexp reps (E reported −0.56/−0.95; same structure,
  my B is raw last−first rather than a fitted slope).
- Measured cross-repo median context ratio 1.174 over a 5.25× LOC gap vs the
  mapping's 1.63× — the slope is overstated ~2.3× in log terms.

**Revised context link.** Per-request input context = **C0_floor +
B_increment**, where:

- `C0_floor` ≈ 39.6k: measured, **repo-invariant, regime-keyed to the
  harness** (agent version × tool set × system prompt — a harness upgrade
  moves it, a repo change does not). Calibrated from any single run's first
  request.
- `B_increment` (measured 15.5–32.9k; plateau−floor medians: cba 25.2k,
  express 17.0k): the task/repo exploration-read budget. **The repository
  mapping is demoted to predicting only this increment**, with its slope
  bounded by the measured evidence (≤ a few k per LOC decade; the measured
  repo-attributable difference is ~8k over 0.72 decades, confounded with task
  type).

**Consequence for large repos, stated plainly:** the current mapping adds
20k/decade to the *level* and predicts ~110.5k/request for a 5M-LOC monorepo;
floor + increment predicts ~55–70k. **The retained-as-was mapping
over-predicts large repos by ~1.7× and rising** [5]. Round 1's Layer-3
`repository_context` route keeps its unavailability honesty but its implied
band must be rebuilt on floor + increment.

**The ledger is now structural, not optional.** The per-link ratio ledger
(N_req, C0, B, output/turn, latency, burn — each vs its regime-keyed corpus
anchor) becomes a REQUIRED output of every forecast, enforced the way
`assertDriverIntegrity` enforces driver provenance: a forecast that does not
emit the ledger is a structural defect, raised as `DRIVER_INTEGRITY`. This is
the direct answer to the C4 decomposition ([4]/[12] in E's review): requests
0.44–0.89× times per-request 1.23–1.59× mirror-cancelling is exactly what the
ledger renders visible per forecast, and the widening gate consumes the
ledger, not the netted total.

**Shared latent factor (coordinator's question): yes — and it is now
structural.** N_req and tokens/request share the session budget B: more
requests spread a roughly fixed exploration budget thinner (corr −0.71/−0.92
above). Sampling N and per-request tokens independently overstates total
variance. Revised Path A samples **N and B** (near-independent given task
group), and derives input-side tokens ≈ N × C0 + Σgrowth(B, N) — the negative
correlation falls out of the structure instead of needing a copula. E's
objection that "tokens/request is tight *because* of the floor" is accepted
and absorbed: the tightness is real, its cause is C0 dominance, and the
repo-sensitive part is only B.

## D2 — Criteria-scaling justification. RETRACTED

My own table contradicted the claim (requests/AC geoSD 1.349 > requests-per-
task 1.301; AC count spans only 5–6 so no criteria-scaling is testable), and
the 2-item task drew few requests, not many. Retracted without replacement
dressing. **Re-derived request-count driver:** N_req = regime-keyed
task-group median (~11 requests; eligible-only med 11, range 7–18 [3]) with
lognormal spread σ ≈ 0.30, calibrated per workspace as actuals accrue —
which is C4's honest predictor. Nothing measured predicts N_req beyond that
median. Effort, item count, and criteria count enter only the **domain gate**
(outside measured support → widened band + flag), not the point estimate,
until a corpus with variation actually shows a slope.

## D3 — Arithmetic. PARTIALLY REBUTTED with division-verified numbers; one round-1 figure corrected

E objects that "47–93 implied requests" is not producible and should be
58.2–93.2. **Rebuttal:** the frozen forecast records themselves settle this
by division [2]. `forecastTokens ÷ perLoopAllIn` (with the repo-mapped
cachedRead of 66,983 cba / 41,077 express) recovers implied loops of
**exactly 32.00 / 32.00 / 64.00 / 32.00** across the four task groups — i.e.
8 loops/hour, the **medium** band, in every frozen forecast including
express (consistent with Exp-4 final-analysis §7's "forecast 32 loops").
E's 58.2 applies the corpus `taskComplexity: simple` label; the frozen
forecasts did not. Implied requests are therefore **46.6–93.2** — round 1's
"47–93" stands.

**Correction accepted:** round 1's "forecast ~57–84k tokens/request" was
wrong. The division-verified figures are **70.0k (cba) / 50.1k (express)**.
E's replacement "40.1k–70.0k, express 20% LOW" is also wrong on the low end
for the same band-label reason: on the frozen-forecast basis express
per-request size is F/A 0.94–1.02 — essentially exact.

The substantive claim strengthens under correction [2]: per run,
F/A tokens ≡ F/A requests × F/A tokens-per-request, with **F/A requests
2.59–11.65 (all >1) and F/A per-request 0.94–1.35**. The request-count link
carries essentially all of the surviving token error; the headline 168× ÷
23× ≈ 7.3× cancellation diagnosis was verified by E and is unchanged.

## D4 — Path B not independent enough. ACCEPTED; divergence anchor replaced

Both sub-objections are correct: the latency route shares N_req (so A-vs-B
divergence was blind to request-count error — the dominant error), and
"reproduces activeAgentHours by construction" is an identity
(apiDuration + overhead ≡ elapsed), not a check. Revised Path B:

- **Divergence anchor (consumes no N_req):** Tokens_B = effort ×
  hours-per-effort-hour (eligible median 0.0138, range 0.0094–0.0278,
  regime-keyed) × burn (eligible median 17.5M/h, range 11.4–33.4). Net:
  ~242k tokens per effort-hour [6]. Wide (≈1.5×–1.4× geoSD links in
  quadrature), which is acceptable for a divergence gate; it shares nothing
  with Path A except the regime key.
- **The latency route is reclassified** as the duration *derivation* (an
  output: activeHours = N_req × latency + tool runtime), explicitly labeled
  as sharing N_req and excluded from the divergence gate.
- **Third structural check — the session-budget invariant:** the forecast's
  implied total context growth must sit inside the measured task-group budget
  band (15.5–32.9k). Both paths are linear in N; this check is not, and it is
  the one that fires on context-regime change at large N (E's point that
  neither path detects it).

## D5 — Governance labeling. ACCEPTED; eligible-only restatement

The two auth-5 confirmatory-forbidden runs are ignorerules r2/r3 — the two
8-request rows. Restated on the 12 eligible rows alone [3]:

| chain decision | eligible-only evidence | survives? |
| --- | --- | --- |
| Hours falsification (2.0 constant) | F/A hours 72–213×; h/effH 0.0094–0.0278 | **Yes, trivially** |
| Burn falsification (0.3–0.9M band) | 11.35–33.42 M/h (forbidden rows were interior points) | **Yes, identically** |
| Tokens/request tightness | geoSD 1.090× (vs 1.097 all-14), range 48,990–66,784 unchanged | **Yes** |
| Requests-primary inversion | F/A requests 2.59–8.47 carries the token error | **Yes** |
| Requests-per-task most stable key | geoSD 1.296 vs requests/effort-h 1.385 | **Yes** (margin narrows) |
| Effort sub-linearity (2h→4h flat) | eligible contrast **n=1** (N=11 vs 7–18 for 2h) | **Directional only, labeled n=1** |

The effort demotion therefore rests on (a) the falsified 2.0 multiplier and
(b) the *absence* of any measured positive effort scaling — not on the
presence of contra-scaling, which is n=1 eligible. Round 1's §5.5 disclosure
("one 4-hour task, 3 runs") is amended to "of which two are
confirmatory-forbidden; eligible contrast n=1."

## Failure behavior (E §7.1 gap). ADDED

The corpus is success-conditioned twice over — implementation success AND
evaluator success (r2-valid's completed implementation is excluded because
its evaluator crashed). Revision: an **attempt-level multiplier M ≥ 1** sits
above N_req (attempts × requests-per-attempt); failed attempts consume full
tokens and deliver zero scope. Bound: rule-of-three at n=14 gives an
unobserved catastrophic-failure rate ≤ 0.214 [7], so M ∈ [1.0, ~1.27] as a
labeled benchmark with zero measured failures behind it — flagged unmeasured,
never presented as history, and listed in the ledger like every other link.

---

## Revised chain (round-2 mermaid)

```mermaid
flowchart TB
  subgraph inputs [Inputs]
    WI["Work items (scope enters the<br/>DOMAIN GATE only, not the estimate)"]
    REPO["Repository signals"]
    REG["Regime key: model x agentVersion x harness"]
    HIST["Recorded actuals (per-request)"]
  end

  subgraph pathA [PATH A — consumption (PRIMARY)]
    NREQ["N_req: regime-keyed task-group median ~11<br/>(sigma~0.30; nothing measured predicts more)"]
    M["Attempt multiplier M in [1.0, 1.27]<br/>(rule-of-three bound; UNMEASURED, labeled)"]
    FLOOR["C0 harness floor ~39.6k<br/>(repo-INVARIANT, geoSD 1.008;<br/>keyed to harness regime)"]
    BUD["Exploration budget B 15.5-32.9k<br/>(task-group constant; repo mapping<br/>DEMOTED to predicting only this increment)"]
    OUT["Output per turn (v2-confirmed 426-1,728)"]
    TOKA["Input tokens ~ M x (N x C0 + growth(B,N))<br/>+ output; N-B shared latent made structural"]
    NREQ --> TOKA
    M --> TOKA
    FLOOR --> TOKA
    BUD --> TOKA
    OUT --> TOKA
  end

  subgraph pathB [PATH B — divergence anchor (NO N_req)]
    EFF["effort x h-per-effort-h (0.0138 med, regime-keyed)"]
    BURN["x burn (17.5M/h med) ~ 242k tokens/effort-h"]
    EFF --> BURN
  end

  subgraph checks [Structural checks — every forecast, enforced]
    LEDGER["REQUIRED per-link ratio ledger<br/>(N_req, C0, B, out/turn, latency, burn vs anchors);<br/>missing ledger = DRIVER_INTEGRITY defect"]
    INV["Session-budget invariant:<br/>implied context growth inside measured B band<br/>(the non-linear check both paths lack)"]
    DIV{"Tokens_A vs Tokens_B in band?"}
    WIDE["No -> widen to convex hull, name divergence"]
    HEAD["Yes -> headline = Path A"]
    DIV -- no --> WIDE
    DIV -- yes --> HEAD
  end

  TOKA --> DIV
  BURN --> DIV
  TOKA --> LEDGER
  TOKA --> INV
  REPO --> BUD
  REG -.-> FLOOR
  REG -.-> NREQ
  REG -.-> BURN
  HIST -.-> NREQ
  HIST -.-> FLOOR
  HIST -.-> BUD

  subgraph outputsG [Outputs]
    COST["Cost = categories x pricing snapshot<br/>(price identity E-verified to ~0.1%)"]
    TIME["Active hours DERIVED: N_req x latency + tool runtime<br/>(shares N_req; an OUTPUT, never a check)"]
    ITEM["Per-item envelope + regime + ledger<br/>-> aggregator (review, waits, calendar)"]
  end
  HEAD --> COST
  WIDE --> COST
  NREQ --> TIME
  TOKA --> ITEM
```

Retained from round 1 unchanged: token-category partition, cost strictly from
categories × pricing snapshot (now E-verified to ~0.1% via the price
identity), regime keying, shadow-mode migration, provenance discipline,
aggregator hand-off. Changed: context link (floor + increment), N_req driver
(median, not structure), Path B divergence anchor (effort-route), ledger made
mandatory, failure multiplier added, domain gate carries E's measured-support
statement (N ∈ [7,18], single-session, 2 repos, one regime, all-success).

Reproduction: `node packages/evals/scripts/scratch-d/agent-d-round2-verify.mjs`.
