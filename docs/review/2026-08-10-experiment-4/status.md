# Experiment 4 status: stopped after two unmeasurable r1 attempts; harness repaired free

## What happened (both attempts, same endogenous defect)

Attempt 1 (2026-08-11 ~20:35Z-equivalent local) and the owner-granted
replacement attempt (same day, 20:43 local) died identically: the agent,
partway into the task, ran the repository's own `npm test` through its
Bash tool; mocha ran the suite and NEVER EXITED (express's acceptance
tests spin HTTP servers; a leaked handle keeps the event loop alive - the
same family as the mvc.js timeout flake seen once in free verification);
the CLI session died with no further transcript growth; mocha survived
ORPHANED, holding the inherited stdout pipe; and the pipeline blocked
forever awaiting a pipe EOF that could never come (attempt 2 sat blocked
~19 hours). The "external kill" reading of attempt 1 was wrong - the
failure is systematic to this task + harness on Windows, exactly what a
third attempt would have hit. No evaluator ran and no acceptance ran in
either attempt; both were terminated before any further paid call.

Free reproduction in the preserved attempt-2 checkout confirmed the shape:
`npm test` there reports 1211 passing / 56 failing (the agent's partial
edits) and then wedges - mocha stays alive after the tests complete.

## Spend and quota (reconciled, all settled)

| Item | Outcome | Settled |
|---|---|---|
| Smoke (auth-6-smoke) | PASSED on CLI 2.1.227, zero denials | $0.0632 |
| r1 attempt 1 | 8 messages, 382,459 tokens row-sum, unmeasurable | $0.50 (conservative; ~$0.41 estimated) |
| r1 attempt 2 (replacement) | 6 messages, 272,910 tokens row-sum, last act the fatal `npm test`, unmeasurable | $0.35 (conservative; ~$0.29 estimated) |

Experiment 4 aggregate: **$0.9132 of the $10 cap**. Global ledger $12.77
of $50, every entry settled, no dangling reservations. Quota: **2 of 4
round slots consumed, zero measurable repetitions**; the smoke slot is
consumed. Stopped per the owner's stop-rather-than-reduce rule; no
self-granted replacement. Both partial transcripts (63f5d346 attempt 1,
00ee256e attempt 2) and the attempt-2 checkout are preserved,
exploratory/diagnostic only - neither may enter a confirmatory analysis.

## The repair (free, verified)

`node-host.ts` had two defects, both fixed and pinned by tests that
reproduce the incident shapes:

1. **Completion keyed on `close`** - which fires only when stdio streams
   end, and an orphaned grandchild holds them open indefinitely. Now:
   completion keys on process EXIT with a 2s stream-flush grace.
   Regression test: a child exits while its grandchild holds the pipes
   for 15s; the host resolves in under 10s with the child's exit code
   (pre-fix: blocks the full 15s; in production: blocked 19 hours).
2. **Timeout kill hit only the direct child** - grandchildren survived
   SIGKILL on Windows. Now: `taskkill /pid <pid> /T /F` kills the tree.
   Regression test: a timed-out child's grandchild heartbeat provably
   stops.

Verified against the real artifact: `npm test` through the fixed host in
the preserved wedging checkout resolves at its timeout with the buffered
output captured (timedOut=true, 242s, "1211 passing / 56 failing" read
back) instead of blocking forever.

**Known residual, documented:** `taskkill /T` walks live parent links; an
intermediate wrapper that already exited orphans its child out of the
walk (observed once: one mocha survived the tree-kill). The critical
defects - infinite blocking and evidence loss - are fixed regardless: the
host resolves whether or not a stray process survives. A surviving
process is a resource leak, not a measurement defect.

**Residual risk for any future round, named honestly:** the repair fixes
OUR harness; the wedge that killed both attempts happened INSIDE the
agent's own Bash tool (the CLI never returned the tool result). Whether a
rerun completes depends on the CLI's handling of a non-exiting child -
untestable without a paid session. The cheap mitigation is a task
statement steering the agent to the scoped suite (`npx mocha
test/utils.js` rather than full `npm test`) - a task revision requiring
re-freeze and review under a new grant.

## State

Nothing further will run without a new explicit grant. The frozen r1-r3
records, the design, addenda, and the H-map pre-registration remain
intact and unconsumed by results.
