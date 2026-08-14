# Experiment 4 — Design addendum 2: owner decisions of 2026-08-14

The free gate of the overnight repair (`overnight-repair.md`) was accepted
by the owner on 2026-08-14. Three decisions were issued verbatim; this
addendum records them and the exact mechanics used to implement them. It
changes no task statement, no acceptance criterion, no cap, and no
hypothesis.

## Decision 1 — Repository: continue with Express

"Continue with Express. Do not switch repositories. The acceptance failure
has been adequately traced to our benchmark infrastructure, and the
repaired Express setup has passed the clean baseline gate."

The date-fns fallback scouting remains in `overnight-repair.md` as
historical evidence only. No replacement-repository work continues.

## Decision 2 — Slots: 5 → 6

"I authorize one additional Experiment 4 slot, increasing the Experiment 4
allowance from 5 to 6 total slots, solely so the preregistered requirement
of 3 measurable repetitions can still be completed. This is not permission
for any additional replacement runs beyond those three valid repetitions.
The Experiment 4 $10 spend cap remains unchanged."

Implemented: `auth-6-second-repository-rounds.maxLiveExecutions` 5 → 6 in
`packages/evals/results/paid-run-authorizations.json`, grant quoted in the
entry's note; the history pin in `harness.test.ts` updated to 6. Slot
arithmetic after this grant: 3 consumed (the r1 attempts, all
diagnostic/salvage) + 3 remaining = exactly the three confirmatory
repetitions. Zero replacement headroom — any further failure stops the
experiment and reports.

## Decision 3 — Supersession identifiers

"Preserve every previous r1 attempt exactly as historical
diagnostic/salvage records. Do not overwrite or relabel them as valid. The
next successful confirmatory execution should be recorded as r1-valid (or
an equivalently explicit immutable supersession identifier), and it is
repetition 1 of the confirmatory dataset. Subsequent valid repetitions are
r2-valid and r3-valid. Only those three may enter the preregistered
Experiment 4 analysis/H-map."

Implemented with the owner's literal naming:

| New frozen record (2026-08-14, agent 2.1.232) | Confirmatory role | Supersedes |
| --- | --- | --- |
| `express--express-utils-test-expansion--r1-valid` | repetition 1 of 3 | all prior r1 attempts (2 diagnostic transcripts + 1 salvage execution attached to the old r1 record) — preserved unchanged, never analysis-eligible |
| `express--express-utils-test-expansion--r2-valid` | repetition 2 of 3 | old r2 freeze — retired UNEXECUTED (never run, never consumed quota), preserved unchanged |
| `express--express-utils-test-expansion--r3-valid` | repetition 3 of 3 | old r3 freeze — retired UNEXECUTED, preserved unchanged |

Mechanics: the freeze script gained `--run-id=` (uses `buildRunManifest`'s
existing runId override) and `--note=` (the supersession statement is
inside each frozen record, not only here). Repetition indices remain a
truthful 1/2/3 against `plannedRepetitions: 3` — the record contract
rejects a repetition index above the planned count, which is why the ids
carry the supersession, not the indices. All three new freezes reproduce
the identical forecast (inputsDigest `a3cd6bd0e56424c1ac312233c75275df`;
expected 2,334,151.68 tokens / $4.969464 / 4 agent-hours), and are frozen
at agent version 2.1.232 — the CLI auto-updated from 2.1.229 since the
original freezes, so re-freezing at the real version was required for the
config to match reality regardless of naming.

## Launch conditions restated (owner, same message)

1. Push the repair commits and record the exact commit used for the live
   benchmark — done in this commit chain; hash recorded in the launch log
   and final report.
2. Re-run the launch-time free baseline (Express has no lockfile). If it
   does not pass cleanly, DO NOT SPEND.
3. Then the 3 preregistered repetitions run sequentially under the
   existing frozen task, acceptance criteria, caps, and stop rules.
4. No self-authorized replacements. Any new infrastructure defect,
   ambiguous validity condition, frozen-artifact change, or unexpected
   paid-run failure: stop immediately and report rather than consuming
   another slot.
