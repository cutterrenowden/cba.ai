# Campaign status — staged, NOT started (2026-08-18)

Zero campaign runs have executed. Zero campaign dollars spent. The
authorization is in place; the preparation is partial because both
preparation agents were terminated mid-task by an account usage-credit
exhaustion, not by any defect in the work.

## What is complete and committed

- **Quota governance** (H): `src/benchmark/campaign-governance.ts` +
  tests + `scripts/benchmark-campaign-batch.ts` — the pre-launch ledger
  check (45M tokens/day), batch-size limit, mandatory stop flags
  (throttle / latency anomaly / auth event / audit miss), and sequential
  gate-then-launch loop. Suite green with these included.
- **auth-9 entries**: `auth-9-campaign-subscription` (69 executions,
  $20 aggregate cap) and `auth-9-anchors` (3 executions, $8 cap), each
  quoting the owner grant verbatim. Both carry PLACEHOLDER scopeTaskIds
  by the auth-6 precedent: the placeholder matches no task, so **no run
  can consume either entry until the campaign tasks are named in a
  pre-registration commit**. This is a deliberate safety interlock, not
  an oversight.
- **Corpus v5**: 18 observations, 16 confirmatory-eligible, 15 invoiced
  + 3 subscription-notional rows (the first data to exercise the GAP-2
  notional routing), 5 regimes. Byte-identity, cost-basis routing, and
  diagnostics pins all updated and green (925/925).

## What is incomplete

- **Cell authoring** (X, interrupted): ~114 lines of task definitions
  and an acceptance branch landed; the full four-block set (σ_N cells,
  the 12 nested-scale cells, the N≈250 probe, the failure probes) is not
  finished, the freeze list is not produced, and the Block-D
  solvability verification was interrupted at "applying the D1 hand
  solution to the worktree".
- **E's authoring review** — required before any freeze — has not run.
- No freezes exist, so no campaign run is launchable even by accident.

## Raw material preserved

Two enumeration agents completed before the cutoff and their output is
in the session transcript
(`~/.claude/projects/C--Users-fenlei-Downloads-cba-cba-ai/316dee5e-*.jsonl`):
75 express behaviour families at pin `a3714473` (with lib/test file
references and two medium-confidence flags) and 120 cba-pin API
families across five packages. These are the scoping material for the
nested-scale cells and can be re-derived free if the transcript is lost.

## Blocker

Continuing requires model capacity that the account currently lacks. The
campaign's own design also bills the evaluator sessions to
`api_credits`; if that key draws on the same exhausted balance, the
campaign cannot run regardless of preparation state. Both are owner
resource decisions, not technical ones.
