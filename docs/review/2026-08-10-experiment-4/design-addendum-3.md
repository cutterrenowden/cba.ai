# Experiment 4 — Design addendum 3: Option A harness amendment (2026-08-14)

Issued after r2-valid ran but produced no measurement: its implementation
session completed and passed the full acceptance ($0.27 settled), while
the independent evaluator exited 1 at the default 30-turn ceiling ($0.66
settled) — best evidence: 29 recorded evaluator responses against
`DEFAULT_EVALUATOR_MAX_TURNS = 30`, with only benign CLI warnings in the
kept stderr slice. The experiment stopped per the standing rule and the
owner chose Option A with amendments. This addendum records the grant,
the amendment, and the exact mechanics. The frozen implementation task,
acceptance criteria, forecast, scoring rubric, and every
agent-under-measurement limit are unchanged.

## Slot grant 2 (verbatim)

"I authorize one additional Experiment 4 slot, increasing the total slot
allowance from 6 to 7, solely to preserve the preregistered requirement
of 3 measurable repetitions. The $10 Experiment 4 spend cap remains
unchanged."

Implemented: `auth-6-second-repository-rounds.maxLiveExecutions` 6 → 7;
history pin updated. After this grant: 5 consumed + 2 remaining = exactly
r2-valid-b and r3-valid. Zero replacement headroom remains; the owner:
"Do not rerun or replace either one again without stopping for approval."

## Supersession (extended)

- r1-valid — confirmatory repetition 1. PRESERVED as measured, gate-valid.
- r2-valid — PERMANENT unavailable failed attempt. Never relabeled, never
  overwritten, never in confirmatory analysis. Its ledger entries stand.
- **r2-valid-b** — fresh immutable id; if its execution is valid it is
  confirmatory repetition 2.
- r3-valid — unchanged; repetition 3.
- Final confirmatory dataset: exactly r1-valid, r2-valid-b, r3-valid.

## Harness amendment: evaluator turn ceiling 30 → 60 (fixed)

Owner-approved, contingent on a FREE adversarial review (run before any
spend) confirming this is strictly a verifier-harness change. Chosen
value: **60**, passed as `--evaluator-max-turns=60`, identical for BOTH
r2-valid-b and r3-valid, never adjusted per run. Why 60: three times the
one successful evaluation (r1-valid's evaluator finished in 20
responses), double the observed failure point (29/30), and its worst-case
cost (~2× the $0.66 observed at 29 responses) stays far under the
unchanged $6 evaluator ceiling and $10 aggregate cap. The flag threads
through `benchmark-run.ts` (`evaluator-max-turns`, pre-existing) into
`runIndependentEvaluation`; nothing else reads it. The implementation
session's `--max-turns 60` ceiling (frozen agent config) is untouched.

Comparability note, stated rather than hidden: r1-valid's evaluator ran
under the 30-turn default; r2-valid-b and r3-valid run under 60. The
ceiling bounds the VERIFIER's session length, not the implementation
under measurement — r1-valid's evaluator finished at 20 turns and never
met its bound, so its verdict could not have differed under 60. The
implementation sessions of all three repetitions run under identical
frozen conditions.

## Observability repair: evaluator streams persisted on every exit

`runIndependentEvaluation` gains an optional `transcriptDir`; the runner
always passes `<checkout-root>/evaluator-transcripts/`. The evaluator's
raw stdout (stream-json) and stderr are written there — secret-redacted,
via the host abstraction — REGARDLESS of exit code, and the
nonzero-exit failure reason now names the stream's own terminal status
(e.g. `limit_reached` for `error_max_turns`). Persistence failures are
reported as notes and never affect the evaluation. No evaluation
behavior, prompt, tool policy, or scoring changes: the repair writes
files after the session ends and annotates the existing failure text.
Regression test: "persists the evaluator's streams and names the
terminal status when it dies at its ceiling" (auto-runner.test.ts).

## Measurement directive: realized agent inefficiency counts (owner, verbatim intent)

For every paid implementation run, the implementation model's actual
realized behavior counts exactly as it occurred — unnecessary
exploration, irrelevant reads, redundant tool calls, repeated test runs,
failed edits and reversions, debugging detours, retries, excessive
reasoning, inefficient sequencing, and any other model-generated wasted
work. A run that succeeds after waste keeps its full token usage, cost,
turns, and active agent-hours: no trimming to the successful portion, no
normalizing away waste, no replacement with a cleaner repetition. A run
that fails after consuming resources keeps its consumption and its
failure outcome. This run-to-run variation is part of what Experiment 4
measures. Only resource usage caused by the measurement apparatus —
evaluator activity, harness bugs, broken checkout behavior,
orchestration failures — is classified separately from
implementation-agent usage (the direct-usage ledger already separates
`implementer` and `evaluator` roles; r2-valid's failure is apparatus,
not implementation). The final analysis reports each repetition's
implementation actuals INDIVIDUALLY before any aggregate, so unusually
efficient or inefficient runs stay visible.

## Launch conditions

1. FREE adversarial review of this amendment passes — else do not spend.
2. Launch-time free baseline (gate-proof) re-run passes — else do not
   spend.
3. r2-valid-b → validity gate → r3-valid → validity gate → preregistered
   analysis. Sequential; any new paid-run failure or ambiguous validity
   condition stops the experiment immediately.
