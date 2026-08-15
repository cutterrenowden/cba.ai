# Agent H — harness instrumentation and corpus tooling (overnight, FREE work)

Branch `accuracy/layer1-calibration`. No paid runs, no production forecasting
changes, no edits under `packages/evals/results/benchmark/`. All work is on the
measurement apparatus (`packages/evals/src/benchmark/auto/*`), its contracts,
and the corpus pipeline. Full evals suite green (`pnpm --filter @cba/evals exec
vitest run`: 30 files); contracts suite green (61); `pnpm --filter @cba/evals
build` repaired from a pre-existing red to green. Corpus pins unchanged: 14
observations, 12 confirmatory-eligible, v2 byte-identical.

## Commits

| sha | what |
|---|---|
| `1c1ff02` | Contracts 1.14.0: optional `firstEventAt`/`lastEventAt`/`interResponseLatencyMs`/`toolUseCount`/`toolUseByName` on `DirectRequestUsage`; optional `harnessNodeVersion` on the envelope |
| `fda9219` | Harness 1.1.0: timestamp/latency/tool capture in `parseStreamJson` + `collectDirectUsage`; implementer stream persistence on every exit; node-version provenance |
| `edb38a0` | Fixture streams stamped like the real runtime; 15 instrumentation/failure-capture tests |
| `9079432` | Corpus builder as a validated library + 9 tests (byte-identity, pins, refusals, diagnostics); `corpus-v2-diagnostics.json`; scripts/ typecheck repair |

## 1. What was built

### Per-request timestamps and latency (report §3, §15 "harness work, free")

The stream stamps every event (one event per content block; verified against
the persisted r3-valid evaluator transcript, `claude_code_version` 2.1.233).
`parseStreamJson` now brackets each deduplicated response with
`firstEventAt`/`lastEventAt` — verbatim stream strings, no clock read anywhere,
so the no-clock guarantee test still holds. `collectDirectUsage` derives
`interResponseLatencyMs` = this row's first event minus the previous COUNTED
row's last event, within a session only. Excluded (foreign/unassociated) rows
never advance the baseline; missing timestamps produce absence, not zero;
non-monotonic stamps produce an omitted value plus a ledger note, never a
negative latency. This is the raw material for the N × latency hours model
(1.90 s/req + 115 tok/s) the loop fitted from only two coarse durations.

### Failure capture (report §11, §13: failures must be first-class)

- The IMPLEMENTER's raw stdout/stderr are now persisted, redacted, BEFORE any
  parsing can throw and REGARDLESS of exit code (`implementerTranscriptDir`,
  always on in `benchmark:run` beside the evaluator's r2-valid-era guarantee).
  Persistence failure is logged and never fatal.
- Verified end-to-end against the fake host: a nonzero-exit `error_during_execution`
  session still yields telemetry + complete ledger + evaluation (bad runs are
  data — measurable, with `exitStatus: "error"` on the record); a mid-stream
  TIMEOUT with no result event yields `exitStatus: "timeout"`, the partial
  usage counted, the missing roll-up as a stated refusal, and an `unavailable`
  record; an outright crash emitting garbage yields persisted transcripts, a
  ledger full of refusals, and a durable `unavailable` record — no throw on
  any path.

### Request/loop and tool/test-cycle accounting

Per-response `toolUseCount`/`toolUseByName`, deduplicated by `tool_use` block
id (every block in the real stream carries `toolu_…` ids), with the
unknown-vs-zero distinction kept: content never observed → null/absent;
content observed with no tool call → 0. Session-level totals were already
captured; this adds the per-request attribution the request-chain model needs.

### Version capture

`agentVersion`/`modelId` were already per-session (and per-row modelId in the
ledger). Added: `harnessNodeVersion` on the envelope via an optional
`RunnerHost.nodeVersion()` (real host: `process.version`); runner bumped to
1.1.0 with a changelog note. Absence stays "not captured", never a default.

### Implementer/evaluator separation under the new fields

Already enforced; now regression-tested numerically: evaluator rows carry the
new fields, implementer rows alone reproduce `totals` component-by-component,
the evaluator's tokens appear only in `harnessTotals`, and latency never
crosses sessions. Old-shape rows and every committed record still parse.

### Corpus tooling (report §13: versioned corpora)

`src/benchmark/calibration-corpus.ts`: strict zod schema for every row and for
the corpus file; duplicate `runId` = build error; evaluator-leakage asserted
as arithmetic per record (implementation columns must equal the ledger's
implementer-only totals; the recorded actual may never reach the harness
total); one shared serialization. The suite rebuilds corpus-v2 from the
committed records and requires byte-identity, so any builder drift must ship
as v3 — v2 stays v2 because the new instrumentation fields exist only on
future records. Diagnostics (`corpus-v2-diagnostics.json`): per-column
missing-value counts with explicit zeros (currently none missing anywhere),
and the regime coverage table — 3 regimes: sonnet-5/2.1.226/cba-ai-layer1
× {backend_feature 6 (4 eligible), test_expansion 5}, and
sonnet-5/2.1.232/express/test_expansion 3.

## 2. Abnormal-exit coverage

| case | covered by | evidence kept |
|---|---|---|
| nonzero exit, valid stream, `is_error` result | test: "persists the streams… exits nonzero" | transcripts, telemetry (`error`), complete ledger, evaluation, measured record |
| timeout mid-stream, no result event | test: "…TIMES OUT mid-stream" | transcripts, telemetry (`timeout`), partial rows + roll-up refusal, unavailable record |
| crash, garbage stdout, no session id | test: "survives an outright crash" | transcripts, refusal-carrying ledger, durable unavailable record |
| limit_reached (turn ceiling) | pre-existing test, unchanged | blocked from measurement as truncation |
| downstream harness defect after payment | pre-existing salvage path; now also carries `harnessNodeVersion` | salvage envelope + ledger |
| transcript persistence itself failing | test: "never lets transcript persistence take the run down" | run completes; failure logged |

## 3. What remains impossible without a live run

- **No timestamped ledger rows exist.** All 14 measured records predate this
  instrumentation; their rows carry no timestamps, so the latency model still
  has zero measured per-request observations. The next live run (E3/E5 or any
  authorized session) produces them at no extra cost.
- **The implementer-side stream shape is assumed symmetric.** Event
  timestamps were verified on a real EVALUATOR transcript; the implementer
  path uses the identical CLI and parser, but no implementer transcript with
  timestamps exists on disk yet to confirm against.
- **Failure-outcome data.** The capture path for failures is now tested, but
  P(failure) remains unfittable (14/14 successes; rule-of-three ≤ 0.21) until
  real failures occur under measurement.
- **Latency ≠ tool execution time.** The inter-response gap conflates tool
  runtime with API round-trip; separating them needs per-tool_result
  timestamps correlated per call, which is worth doing only once real rows
  show the gap's variance matters.

## 4. Notes for the merge

- `SCHEMA_VERSION` 1.13.0 → 1.14.0 (additive); all 51 contract fixtures
  updated mechanically.
- The evals suite count grew from 720; the working tree also contains another
  overnight agent's untracked `src/calibration/prototype/*` tests, which pass
  alongside these changes (30 files / 853 tests at the time of writing).
- Pre-existing `pnpm --filter @cba/evals build` failures (un-narrowed outcome
  unions in `scripts/calibration-corpus.ts`, `scripts/exp4-analysis.ts`) are
  fixed; the exp4 fix is a type guard only, no numeric change.
