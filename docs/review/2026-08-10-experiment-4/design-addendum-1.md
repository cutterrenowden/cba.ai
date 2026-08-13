# Addendum 1: frozen-task revision (recovery grant, 2026-08-13)

Owner-authorized revision, applied BEFORE the re-freeze and before any
further paid call. Exact diff to the task statement (tasks.ts,
express-utils-test-expansion) - one appended paragraph, nothing else
changed:

    + While iterating, check your work with the scoped suite for the one
    + file you are editing: `npx mocha --require test/support/env
    + --reporter spec test/utils.js`. Do NOT run the full `npm test`: its
    + acceptance tests spawn servers and do not terminate reliably in
    + this environment, and the full suite is executed by the harness
    + after your session ends.

RATIONALE: both prior round-1 attempts died mid-session when the agent
ran the full `npm test` - mocha completes but never exits in this spawn
environment (leaked acceptance-server handle), wedging the agent's own
Bash tool. The revision steers the agent to the scoped suite verified to
terminate at the pin (20 passing, 47ms). It does not simplify the task,
reveal expected answers, alter the repository target, the acceptance
criteria, the four behaviours, or the forecast questions. Acceptance
still runs the full `npm test` post-hoc through the repaired host (10-min
timeout + tree-kill; a wedge there fails closed as an ordinary-failure
outcome without invalidating the measurement).

QUOTA: the owner explicitly granted one additional slot for 3 measurable
repetitions (auth-6 maxLiveExecutions 4 -> 5). Prior attempts remain
diagnostic-only. The $10 aggregate cap is INCLUSIVE of the settled
$0.9132 (headroom $9.0868), enforced in code.
