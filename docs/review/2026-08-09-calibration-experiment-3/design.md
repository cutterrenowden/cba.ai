# Experiment 3: task-size variation — pre-registered design

Written BEFORE the task was added to the catalog, before any freeze, and
before any paid execution. Owner authorization (2026-08-09): per-run
implementation ceiling raised to $25, combined ceiling to $30, specifically
for the size axis; the global `TOTAL_EXPERIMENT_BUDGET_USD = 50` is
unchanged. Canonical ledger verified before design: $8.70 committed, $41.30
remaining, all entries settled.

## 1. Question

Does ARCHITECT's forecast error shrink, remain stable, or grow as task size
increases? Experiments 1–2 established (n=8, one repository, ~2h forecast
size, two task types): tokens 3.3–6.5x over, hours 72–213x over, the error
concentrated in the time anchor, and the work chain (requests, tokens per
request) nearly right. All of that is at ONE size. The floor-vs-general
question — are minutes-scale sessions a small-task floor effect or a
general scale error — is exactly what size variation discriminates.

## 2. Design: everything held but size

- **New task** `cba-ignorerules-match-feature`: same repository and pinned
  commit (55b3ef16), same task type as experiment 2 (`backend_feature`),
  same two files, same executor model and version, same runner, gates and
  measurement definitions, same acceptance SHAPE (deterministic command
  checks + one evaluator-only behaviours criterion). Only the authored
  size doubles: **4.0 human-equivalent effort-hours** (two backlog items:
  implementation 2.5h, tests 1.5h) against experiment 2's 2.0h.
- The content is a genuinely larger work item, not a relabel: gitignore-style
  ignore-rule support (a five-step line parser producing typed rules, a
  last-match-wins matcher with four distinct semantic branches for
  anchored/unanchored × file/directory-only rules, and fourteen specified
  behaviours each requiring its own test). Whether this honestly represents
  ~4h is submitted to an independent reviewer BEFORE freezing (owner
  requirement 3).
- **Repetitions: ONE paid execution** from the prepared state (owner
  requirement), then the standard workflow. If that run is valid and the
  remaining budget and ceilings allow, up to two more repetitions of the
  same frozen task may run autonomously, and the rules below apply to the
  median of valid runs. A materially larger size class (16–40h) is out of
  scope without new authorization.
- Executor blinded to the forecast, as always (statement passed verbatim;
  no forecast content in it).

## 3. Expected forecast (to be confirmed at freeze, before execution)

Layer-1 scales linearly in effort: 4 effort-hours → 8 agent-hours →
~6,525,245 tokens expected, ~$11.18 expected / ~$18.69 pessimistic. Ceiling
check: $18.69 < $25 implementation ceiling; $18.69 + $6 evaluator < $30
combined; ledger reservation $31 (impl ceiling + evaluator ceiling) ≤
$41.30 remaining. If the frozen numbers differ from these expectations,
the freeze is still the pre-registration of record; this section records
what was anticipated.

## 4. Pre-registered decision rules (exhaustive bands — no gray zones)

Reference points, same task type at 2h forecast size (experiment 2
medians): hours ratio 212.45x, token ratio 5.19x, cost ratio 15.01x,
burn 32.7M tokens/agent-hour, 11 requests, ~57k tokens/request.

Define, for the 4h task's valid run(s) (median if more than one):

- **S1 (hours scaling):** R_h = hours_ratio(4h) / 212.45.
  - R_h in [0.5, 2] → "stable error across a size doubling" — consistent
    with a scale-independent time-anchor error; strengthens the queued
    loops-first restructure over a size-dependent intensity fit.
  - R_h < 0.5 → "error shrinks with size" — evidence FOR floor effects /
    size-dependent intensity; the successor hypothesis is a size term, and
    a third size point becomes the priority.
  - R_h > 2 → "error grows with size".
  The bands partition (0, ∞); every outcome classifies.
- **S2 (token scaling):** R_t = token_ratio(4h) / 5.19, same three bands,
  same reading (applied to the token chain).
- **S3 (interval error):** report, per primary quantity, whether the
  actual falls inside the frozen band — the first experiment where the 2x
  band-width has a chance on tokens if R_t < 0.5.
- **S4 (burn ceiling):** report burn vs the falsified 5M ceiling
  (tally only; the queued change stays queued).
- **Work-chain and composition quantities** (requests, tokens/request,
  output tokens/request, token composition, cost link) are REPORTED
  descriptively; no rules attach at n=1.
- **n=1 is provisional by construction**: any S1/S2 classification from a
  single 4h run is labeled provisional and hardens only with the planned
  repetitions (median) — and a general SCALING claim (a fitted exponent,
  an extrapolation beyond 4h) requires at least a third size point and is
  out of scope here regardless of outcome.
- **No numeric ARCHITECT change from this experiment, regardless of
  outcome.** Two sizes, one repository, one model cannot fit constants.
  Evidence accumulates to the queue.

## 5. Validity and failure handling

A run failing any of the 21 gate checks is invalid, excluded, and repaired
per the standing policy (diagnose → reproduce free → fix → verify free →
independent review → only then paid). Invalid runs never calibrate. If the
single authorized run is invalid, no further paid execution occurs until
the fault is fixed and independently reviewed.

## 6. What this experiment cannot answer (declared now)

Other repositories, models, cache regimes; completion modeling; any size
beyond ~4h (a 16–40h task's pessimistic forecast exceeds even the new $25
ceiling and needs new authorization — projected pessimistic at 16h is
~$74.7); whether a scaling trend seen across 2h→4h continues (needs a
third point).

## 7. Deviations

Any deviation from this design or its addenda must be recorded in the
experiment 3 report with its reason, before analysis.
