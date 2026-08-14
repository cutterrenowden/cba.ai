# Overnight free repair (2026-08-14): root cause, fixes, gate evidence

ROOT CAUSE (proven): the 55-failure "storm" was the harness's own
checkout root - `.benchmark-checkouts` is a dot-segment path and
express's `send` dotfiles policy 404s every absolute-path sendFile
beneath it (DEBUG=send trace; send/index.js path split + containsDotFile;
junction A/B - junction insufficient, __dirname realpaths). The failing
tests leak supertest servers and the frozen script has no --exit, so
mocha wedged; the wedge depends on WHICH tests fail (the earlier "any
failure = permanent hang" phrasing was overbroad - the gate proof's
1-test mvc failure exited cleanly). Dependency drift REFUTED
(byte-identical trees); the agent's edit INNOCENT (its 8 tests pass);
cold flake = hbs engine require 2712ms vs mocha's 2s (measured), ~50%
cold failure rate, 9/9 warm green. Addendum-1's steering rationale is
partially reattributed: under the dot root the wedge was guaranteed;
dotless, a green suite exits in ~16s - the steering stays (protective
mid-work) but the diagnosis is corrected here. Experiments 1-3 VERIFIED
unaffected (no send dependency; vitest mechanics; 11/11 passed).

FIXES (adversarial review: all WITHIN-PLAN; frozen artifacts diff-empty):
a1a05a8 warmup (never-fatal setup step; REQUIRED in live template:
--warmup-command="npm test"); 542c023 run-detached.ps1 (WMI-parented,
file stdout, byte-identical logs, -SetEnv REQUIRED for live env);
7cf211a dotless root benchmark-checkouts (restores the environment the
acceptance was frozen against).

GATE (all 8 items evidenced): real setup path into the dotless root -
warmup itself absorbed the cold flake (exit 1, 1259 passing; recorded,
never fatal), first COUNTED npm test 1260/1260 exit 0 in 12s, lint 0,
git status clean vs empty setup baseline cd1203cb, pin verified; HEAD
dry-run via the detached recipe shows the dotless plan; orphan sweep 0.
Install determinism holds TODAY only (no lockfile) - re-verify at launch,
plus fresh orphan sweep and node --version logging.

FALLBACK (scouted, evidence on file): date-fns @ a0a3922 - pnpm
frozen-lockfile, 3167 deterministic tests in ~6s cold and warm, oxlint
clean, ~98k LOC size point, `isMatch` 2h-task sketch (3 tests vs 247 doc
lines). zod/dayjs/lodash/debug/fastify fail the requirements.

BLOCKING (owner): slots 2 remaining of 5 vs 3 pre-registered reps (zero
measurable); and whether r1 reruns under its id (salvage execution would
be superseded in the working record; preserved in git at dbee890).
