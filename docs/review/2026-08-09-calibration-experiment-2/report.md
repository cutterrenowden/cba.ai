# Experiment 2: task-type variation at fixed size — report

Companion to `design.md` (pre-registered before any freeze) and
`design-addendum-1.md` (gray-zone reading, committed before any paid run).
Baseline: experiment 1, `docs/review/2026-08-09-calibration-experiment/`.

## 1. Summary

Three live repetitions of a new `backend_feature` task, frozen to a forecast
numerically identical to experiment 1's, all three gate-valid (21/21),
transcript-verified exactly, and completed at 6/6 acceptance criteria.
Outcome against the pre-registered rules:

- **R2 fires — same token regime.** Token ratios 5.14x / 5.73x / 5.19x
  (median 5.19x), inside the pre-registered [2x, 8x] band. ARCHITECT's token
  overprediction generalizes across these two task types at this size.
- **R1 does not fire — INCONCLUSIVE.** Agent-hours ratios 206.07x / 213.41x
  / 212.45x (median 212.45x), inside the pre-registered upper gray zone
  (180x, 300x]. Per addendum 1, neither the type-independence claim nor the
  type-dependence claim is licensed.
- **R3 gains a second task type.** All three runs sustained 30.4–33.4M
  tokens per agent-hour against the model's 5M plausibility ceiling. The
  queued `BURN_CEIL_TOKENS_PER_AGENT_HOUR` falsification now has two task
  types behind it. Still queued; still not applied.
- **R4 supported.** 10–11 requests per run against experiment 1's 9–18,
  and 57.0–57.7k tokens per request against 51.7–61.9k — the work chain
  reproduced while wall-clock halved: consistent with loops tracking work
  items rather than hours.

No model change was made. Spending: $2.64 settled across the three rounds;
experiment total $8.71 of the $50 code-enforced cap.

## 2. The three rounds

| Round | Run | Task tokens | Turns | Active hours | Impl cost | Tests | Criteria | Completion |
|---|---|---|---|---|---|---|---|---|
| 1 | r1 | 635,107 | 11 | 0.019411 | $0.3725 | 52 | 6/6 | completed, scope 1.0 |
| 2 | r2 | 569,775 | 10 | 0.018743 | $0.3519 | 52 | 6/6 | completed, scope 1.0 |
| 3 | r3 | 629,184 | 11 | 0.018828 | $0.3725 | 53 | 6/6 | completed, scope 1.0 |

Every round: 21/21 validity checks; per-response ledger complete/clean and
agreeing with the runtime roll-up at 0.00%; raw transcript reconstruction
matching the record token-for-token on all four provider categories; exactly
two changed files (the two the statement names); zero permission denials;
deterministic checks and the independent evaluator agreeing on completion —
the first experiment where the merged completion fields are TRUE on every
run (the ANSI-stripped count parser and the new export-declaration check
both ran live for the first time and read correctly: 52/52/53 through
vitest's colored output).

Costs are the runtime's own report (basis `internal_compute_rate`; the
reviewer's independent four-category rate multiplication lands 0.3–0.6%
below it) — never to be compared against an invoice.

Forecast (bit-identical across r1–r3 and to experiment 1's, inputsDigest
b5bc1692): 3,262,622.72 tokens [2,389,424–4,768,396], $5.591208
[$3.616–$9.343], 4 active agent-hours [2.171–8.643], 32 loops.

## 3. Pre-registered rule readings

- **R1 (time-anchor type-independence): INCONCLUSIVE FOR R1.** Median hours
  ratio 212.45x lands in the addendum's upper gray zone (180x, 300x].
  Neither branch fires; per the pre-registration, no claim about
  type-independence or type-dependence of the time anchor is made. The
  descriptive fact is recorded in §4.
- **R2 (token regime): FIRES — same regime.** Median token ratio 5.19x is
  inside [2x, 8x]. Combined with experiment 1 (3.3–6.5x, median 4.2x), the
  token overprediction is now observed in 8/8 valid runs across two task
  types, spanning 3.3–6.5x, with 0/8 inside the forecast band.
- **R3 (burn ceiling): second falsification set.** 30.4–33.4M
  tokens/agent-hour sustained, versus experiment 1's 11.3–20.1M and the
  model's 5M ceiling. The queued change gains evidence; it remains queued
  (this experiment pre-committed to making no numeric change).
- **R4 (work chain): within range.** Requests per run 10–11 vs experiment
  1's 9–18, and tokens per request 57.0–57.7k vs 51.7–61.9k — both work
  quantities landed inside experiment 1's observed ranges while wall-clock
  halved. The forecast's 32 loops remain 2.9–3.2x high (secondary,
  definitional caveat unchanged).

## 4. Descriptive observations (not pre-registered, no rules attach)

- The feature task ran FASTER than the test-expansion task: median session
  68 seconds vs ~160, median requests 11 vs 13, output tokens 4.6–4.7k vs
  11–16k, cost $0.35–0.37 vs $0.48–0.66. The anticipated direction (feature
  work slower) was wrong; sessions sped up, moving the median hours ratio
  ~2.4x (90.3x → 212.4x) into the gray zone.
- The reviewer's mechanism, adopted here: the speed difference is mediated
  by OUTPUT VOLUME, not work quantity. Per-request wall time (6.2–6.8s vs
  9.3–15.9s) tracks output tokens per request (~430–460 vs ~750–1,420)
  while total tokens per request is nearly constant across both experiments
  (52–62k). The exp2 agents produced MORE code (75–86 inserted lines vs 27
  in exp1's r5) in one-third the output tokens: experiment 1's statement
  (documented-vs-actual analysis) induced deliberation-heavy output, this
  one (fully prescriptive spec) induced transcription. "Type effect on
  hours" is therefore confounded with "demanded deliberation volume" — one
  more reason the R1 gray-zone INCONCLUSIVE is the right reading.
- Time of day was not controlled (experiment 1 ran ~06:26–06:57Z, this one
  ~02:38–02:50Z the next day); server load cannot be excluded as a
  contributor to session speed, though it is not needed to explain the data.
- Spread collapsed: token span 1.11x across three runs vs experiment 1's
  1.94x across five. n=3 is too small to make anything of it beyond noting
  the direction.
- Completion-status asymmetry, footnoted rather than compared (the
  pre-registration forbids cross-task completion comparisons): experiment
  1's RECORD fields say scope 0.8/not-completed on all five rounds — four
  of them the disclosed ANSI parser artifact, one (r4) a genuine miss —
  while this experiment's records are clean 3/3. The parser was fixed
  between the experiments, so record-field completion is not
  regime-comparable.
- "Fixed size" throughout means fixed FORECAST size (identical frozen
  inputs). Actual work content differed — ~3x in output volume — and both
  tasks are prescriptive, near-dictation specifications, so "backend_feature"
  here means "prescriptive feature spec", not features generally.
- Token composition unchanged in regime: ~94% cache reads (r1: 597,933 of
  635,107), ~2 uncached input tokens per response under the cache-first
  harness — the same predicted-composition gap (23% of forecast tokens
  billed at input rate) identified in experiment 1's calibration analysis.
  USD-per-token link 2.77–2.92x high accordingly.

## 5. Independent adversarial review

A fresh adversarial reviewer challenged the readings from primary evidence
only (records, raw transcripts, checkout diffs, git/ledger ordering).
**Verdict: READINGS CONFIRMED**, with tempering notes adopted throughout
this report. Highlights of what was independently verified:

- All three transcript totals reconstruct exactly (dedup genuinely needed:
  20/18/21 stream events collapse to 11/10/11 unique messages); the
  four-category composition matches token-for-token; served model
  `claude-sonnet-5` in every raw event.
- The forecast is bit-identical across all 8 records of both experiments,
  including the bands.
- The checkout diffs are real, faithful, and independently varied
  implementations (three different internal designs; all six behaviours as
  separate test cases in each; r3 added a seventh test). The r1 tool trace
  is pure implementation — two Reads, three Edits, vitest/tsc — no git
  archaeology: blinding held in practice, not just by construction.
- No evaluator leakage (implementer transcript alone equals the task
  total); no double counting (monotonic cache-read growth confirms a single
  conversation); gate re-run 21/21 three times.
- Pre-registration order verified against the ledger: addendum commit
  02:37:49Z, first reservation 02:38:00.744Z, session start 02:38:22.154Z.
  The margin is 11 seconds and is reported here honestly; the gaming
  hypothesis fails on content — the addendum NARROWS what may be claimed,
  and it forbids exactly the R1-support narration the 212x result might
  otherwise have invited.
- One dead confound (statement length — longer, yet faster) and one live
  one (time of day) — the latter adopted into §4.
- A wording defect carried from experiment 1, to fix for experiment 3:
  criterion 3's text names the pinned sha while the check correctly diffs
  against the setup commit (pin + install artifacts). Executed correctly
  both experiments; the text should say so.

## 6. What cannot be concluded (declared in the design, still true)

Anything about task size (ceiling-blocked; owner authorization needed for
tasks whose pessimistic forecast cost exceeds the $10 implementation
ceiling, which ARCHITECT's own scaling crosses at ~2.14h authored effort);
anything about other repositories, models, or no-cache regimes; whether the
minutes-scale sessions are floor effects; completion modeling. n=3 medians
cannot distinguish "no type effect" from "≤2x type effect" on any quantity.

## 7. Spending

- This experiment: $2.64 settled (r1 $0.88, r2 $0.89, r3 $0.87), each
  reserved at $16.00 worst-case before spawn and settled after.
- Experiment ledger total: $8.71 of $50.00; historical r2 (~$0.57) reported
  separately, never charged.
- Ceilings held: worst implementation $0.373 of $10; worst evaluator $0.54
  of $6; max-live-runs 1 per invocation, three sequential invocations.

## 8. Repository state

- Branch `accuracy/layer1-calibration`, nothing pushed.
- Experiment 2 commits: `0e33e60` (design + task + acceptance), `ae9cf21`
  (freeze r1–r3), `51a6484` (addendum 1, before any spend), `f6c0f76`
  (rounds 1–3), plus this report.
- Corpus: 8 valid measured records (5 test-expansion + 3 feature), two
  distinct task groups — one short of the ≥3 groups the holdout machinery
  requires before any correction fit.
