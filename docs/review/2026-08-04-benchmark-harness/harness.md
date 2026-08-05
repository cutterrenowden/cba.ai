# The benchmark harness

**Date:** 2026-08-04
**Branch:** `accuracy/layer1-calibration`
**Status:** infrastructure only. **No measured record exists in this repository, and none is produced by anything in it.**

---

## 1. The problem this exists for

ARCHITECT forecasts AI token consumption. That forecast has never been
compared against a real bill.

Every fixture in the evaluation corpus is synthetic and hand-authored, and the
accuracy framework correctly refuses to emit an accuracy claim because of it
(`packages/evals/src/ai-accuracy/fixtures.ts`, and §11 of
`docs/review/2026-08-03-layer1-calibration/report.md`). That refusal is right
and must not be relaxed. What it means, though, is that no amount of further
tuning against those fixtures can produce evidence — a fixture authored near a
benchmark cannot confirm the benchmark, and ten more of them cannot either.

The only thing that closes the gap is independent ground truth from real agent
executions. This is the infrastructure to collect it.

**It collects nothing on its own.** Where a real execution is required, the
harness records `unavailable` and lists what a human must do. §7 is that list.

---

## 2. What was built

| Piece | Location |
|---|---|
| Benchmark execution record (Zod) | `packages/contracts/src/benchmark.ts` |
| Record validation suite | `packages/contracts/src/benchmark.test.ts` |
| Repository catalog (slots) | `packages/evals/src/benchmark/repositories.ts` |
| Task catalog (8 types) | `packages/evals/src/benchmark/tasks.ts` |
| Run manifest | `packages/evals/src/benchmark/manifest.ts` |
| Forecast-before-execution | `packages/evals/src/benchmark/forecast.ts` |
| Runner interface + fixture runner | `packages/evals/src/benchmark/runner.ts` |
| Provider usage-export ingestion | `packages/evals/src/benchmark/telemetry.ts` |
| Completed-run store and index | `packages/evals/src/benchmark/store.ts` |
| Canonical serialisation / digests | `packages/evals/src/benchmark/digest.ts` |
| Synthetic fixtures | `packages/evals/src/benchmark/fixtures.ts` |
| Harness suite (49 tests) | `packages/evals/src/benchmark/harness.test.ts` |
| Repository metadata extensions | `packages/integrations/src/repository/extract.ts` |

---

## 3. The record, and its three structural guarantees

### 3.1 Synthetic is a field, not a convention

`evidenceClass` is required, has no default, and is cross-checked:

- `synthetic_fixture` **must** carry a `syntheticNote`. The disclaimer lives in
  the record's own payload, so it survives being copied out of this repository.
- `measured` **must not** carry one, **must not** rest on `fixture` repository
  signals, and — when it carries an outcome — **must** be pinned to a commit.

`isBenchmarkEvidence(record)` is one field comparison plus one status check.
Nothing downstream needs to know a naming convention, read a directory name, or
trust a comment.

The mechanism is enforced upstream too: `evidenceClass` is a property of the
**runner**, not an argument to `runBenchmark`. `fixtureRunner` is fixed at
`synthetic_fixture`, so there is no parameter through which an authored outcome
could be stored as a measurement.

### 3.2 The forecast cannot be contaminated by the outcome

`forecast.generatedBeforeExecution` is `z.literal(true)`. A post-hoc forecast is
not discouraged — it is unrepresentable in the format.

`forecastForManifest(manifest, { pricing, engineVersion })` takes a manifest and
pricing. There is no parameter through which an outcome could reach it. It is
pure: same manifest, same forecast, bit for bit, and `inputsDigest` is the digest
of exactly the inputs used, so "all three repetitions used the same forecast" is
checkable rather than asserted.

It calls the same `estimateAiUsage` the product calls — Layer 1 → Layer 2 →
Layer 3, same constants, same validation. A benchmark that ran a special
estimator would measure the special estimator.

### 3.3 A record cannot claim a source it has no data for

Six sources are supported: `provider_usage_export`, `agent_telemetry`,
`customer_confirmed`, `github_derived`, `jira_derived`, `manual_entry`.

`outcome.source` covers the six required core measurements.
`outcome.sourceByField` attributes individual detail groups. A `sourceByField`
entry naming a group the record does not carry is a **validation error**:

```
claims agent_telemetry as the source of "toolCalls" but the record
carries no toolCalls; record the data or drop the claim
```

Groups with no explicit entry inherit `outcome.source`, and that inheritance is
documented on the field rather than left to be inferred.

---

## 4. The minimum useful record

Accepted with these six fields and nothing else
(`BENCHMARK_MINIMUM_MEASURED_FIELDS`):

| Field | Why it is required |
|---|---|
| `actualTotalTokens` | the quantity being forecast |
| `actualAiCostUsd` | the number a customer actually argues about |
| `actualActiveAgentHours` | the denominator of tokens-per-agent-hour, the estimator's most load-bearing burn rate |
| `actualDurationHours` | separates a slow run from an expensive one |
| `completedScopeFraction` | a cheap forecast that delivered 40% of the scope is not a cheap forecast |
| `source` | a measurement with no stated origin is an anecdote |

Everything else is optional: tokens by model and by type, concurrency, retries
and failed attempts, tool calls, test activity and test-output ingestion, cache
usage, cost detail, duration detail, review and rework, scope detail, and
whether the task completed successfully with how that was verified.

**Absent stays absent.** No optional field is defaulted; a test asserts that a
minimum record leaves every detail group `undefined`. A defaulted benchmark
reads as a measurement two files later.

### What the record rejects

| Rejected | Message fragment |
|---|---|
| any one of the six minimum fields missing | (schema required) |
| a source claim for a group the record lacks | `carries no toolCalls` |
| a source claim naming a group that doesn't exist | `is not a measurement group` |
| a synthetic record with no `syntheticNote` | `must state, in its own payload` |
| a measured record carrying a `syntheticNote` | `evidenceClass is synthetic_fixture` |
| a measured record on fixture repository signals | `cannot rest on fixture repository signals` |
| a measured outcome against an unpinned commit | `requires a pinned commitSha` |
| `generatedBeforeExecution: false` | (literal mismatch) |
| a complete token breakdown contradicting its total | `contradicts actualTotalTokens` |
| a partial breakdown **exceeding** its total | (same; a partial breakdown may fall short) |
| per-model tokens above the total (unit error) | `exceeds actualTotalTokens` |
| per-model cost above the recorded cost | `exceeds actualAiCostUsd` |
| cache figures contradicting the token breakdown | `contradicts tokensByType.cachedRead` |
| cost components summing above the recorded cost | `cost components sum to` |
| `completedScopeFraction` contradicting item counts | `contradicts scopeDetail` |
| more retries or failures than attempts | `exceeds totalAttempts` |
| `byTool` summing above `toolCalls.total` | `exceeds toolCalls.total` |
| repository counts on an `unavailable` reading | `carries a number` |
| `projectClass` ≠ `repository.sizeClass` | `contradicts repository.sizeClass` |
| `repetitionIndex` > `plannedRepetitions` | `exceeds plannedRepetitions` |
| an unavailable outcome with an empty `blockedOn` | (min length) |
| any unknown field, anywhere (`.strict()` throughout) | (unrecognized key) |

A partial breakdown **falling short** of its total is accepted — partial data is
the normal case for a first record.

---

## 5. The harness

### Repository classes

Three classes, three slots each. Every slot ships `sizeClassProvenance:
"intended"` and `commitSha: null`, and **no slot carries a line count, file
count or dependency count**, because none has been scanned. A test asserts that.

| Class | Slots |
|---|---|
| small | `express`, `flask`, `gorilla-mux` |
| medium | `prettier`, `fastapi`, `supabase` |
| large | `kubernetes`, `elasticsearch`, `gitlab` |

`buildRunManifest` **throws** on an unpinned slot. A benchmark against
"whatever `main` was that day" cannot be re-forecast or re-run.

### Task types

All eight, one task each, plus a deliberate pair:

| Type | Task | Repository (class) |
|---|---|---|
| `bug_fix` | `express-header-bugfix` | express (small) |
| `bug_fix` | `elasticsearch-mapping-bugfix` | elasticsearch (large) |
| `backend_feature` | `flask-error-handler-feature` | flask (small) |
| `test_expansion` | `gorilla-mux-test-expansion` | gorilla-mux (small) |
| `refactor` | `prettier-printer-refactor` | prettier (medium) |
| `api_integration` | `fastapi-webhook-integration` | fastapi (medium) |
| `ui_feature` | `supabase-storage-ui-feature` | supabase (medium) |
| `database_migration` | `gitlab-index-migration` | gitlab (large) |
| `multi_service_feature` | `kubernetes-multi-component-feature` | kubernetes (large) |

The `bug_fix` pair is the sharpest question the corpus can ask: **the same kind
of work at two repository sizes.** If the forecast's repository term does
anything, those two must not cost the same. Without a pair like it, the corpus
cannot ask that question at all.

Every task is a **prompt**, labelled `provenance: "authored_by_harness"`, with
`expectedChangeSurface.basis: "task_author"` — an author's guess at where the
work lands, not a measurement. It becomes `measured_from_merged_pr` when a
merged PR says what was actually touched.

### Repetition and comparability

`buildRepetitions` produces the planned number of manifests for one task,
identical but for `repetitionIndex` and `runId`. `runsAreComparable` decides
comparability on **digests** (`agentConfig.configDigest`, `digestOf(task)`), so
a configuration that grows a knob does not silently grow an unchecked one.

### The runner interface

```ts
interface BenchmarkRunner {
  id: string;
  evidenceClass: BenchmarkEvidenceClass;   // set by the runner, not the caller
  syntheticNote?: string;                  // required when synthetic
  capabilities: { executesRealAgents: boolean; automaticSources: [...] };
  execute(context): Promise<BenchmarkOutcome>;
}
```

Two ship:

- **`unavailableRunner`** — the default, and the *correct* behaviour for this
  repository. It records `status: "unavailable"` with a `blockedOn` list that
  names the actual checkout, commit, agent and model. `runBenchmark` refuses any
  runner claiming `evidenceClass: "measured"` with
  `capabilities.executesRealAgents: false`.
- **`fixtureRunner`** — returns an outcome it was handed, permanently stamped
  `synthetic_fixture`.

### Telemetry ingestion

`ingestProviderUsageExport(export, window)` parses the daily-rows export shape
already in contracts and aggregates to workspace-level totals and per-model
totals. Three behaviours, each tested:

1. **Attribution columns are dropped.** `workspace_id` and `api_key_name` are
   parsed because they exist in the file and discarded because these records
   calibrate forecasts and do not meter individuals. No returned field can carry
   one.
2. **The window is mandatory and reported.** A usage export covers a workspace,
   not a run. Rows outside the window are dropped and the count of dropped rows
   is returned. The fixture deliberately contains a 36M-token row outside the
   window: attributing a whole month to one task is the easiest way to
   manufacture a spectacular and completely false accuracy result. A window with
   zero matching rows says *"this is a mis-set window or the wrong export, not a
   zero-token run."*
3. **Nothing is derived that the export does not contain.** No agent-hours, no
   tool calls, no retries, no scope. `tool` tokens are **absent, not zero** —
   providers do not split tool traffic out of input, and a zero would read as
   "none".

### Where completed runs live

```
packages/evals/results/benchmark/
  index.json                                  <- summary + the claim gate
  <repositoryId>/<taskId>/<runId>.json        <- one record per run
```

One file per run, never an appended or averaged log: variance between
repetitions is the measurement that separates forecast error from agent
nondeterminism, and averaging at write time destroys it. Paths are derived from
the record, so a file cannot end up describing a run other than the one its name
says. Files are written with sorted keys and a trailing newline.

`index.json` carries the **claim gate** — while `measuredEvidenceCount` is zero
the file says, in its own text:

> No measured execution record exists in this corpus. No forecast-accuracy claim
> may be made from it, at any sample size, however many synthetic records it
> contains.

**Coverage counts evidence only.** A synthetic record for a large repository does
not make the large slot look covered; a test asserts it.

The store is currently **empty except for `index.json`**, and it stays that way
until a human pins a commit — see §7.

---

## 6. Repository metadata (`extract.ts`)

Three signals the `RepositorySignals` contract already declared and the
extractor did not produce. Each is a count, each stays **undefined** when the
tree cannot answer, and the policy guarantee is unchanged — the result still
carries no path, no identifier and no line of source.

| Signal | Rule |
|---|---|
| `changeSurfaceFileCount` | files matching caller-supplied globs. Same exclusion policy as the source counts; **wider extension policy**, because a migration touches `.sql` and a pipeline touches `.yaml`, and dropping them would under-count the one signal capable of bounding *total* consumption. Only computed when a caller asks — absent otherwise, exactly as before. |
| `deployableServiceCount` | distinct directories carrying `Dockerfile`, `Containerfile`, `Procfile`, `serverless.yml/yaml`, `fly.toml` or `Chart.yaml`. A directory with two markers is one service. **Undefined when no marker is found** — "no marker" and "zero services" are different claims. `docker-compose.yml` is deliberately excluded: it describes several services from one file. |
| `dependencyDepth` | longest internal package-to-package chain for `package.json` workspaces, counted in packages. Names are read to build the graph and discarded immediately; only the depth survives. **Undefined when no manifest declares a name.** Cycle-safe. |

Globs are matched against POSIX-relative paths. `*` does not cross a directory
boundary, `**` does, a trailing `/` means "this directory and everything under
it", and regex metacharacters in a path are literal. `globToRegExp` is exported
and tested directly.

`changedLinesLast90Days` remains unimplemented and undefined: it needs commit
history, which this pass did not add.

**All ten pre-existing extractor tests still pass unchanged**, including the
policy test that serialises the output and looks for paths and identifiers in it.

---

## 7. What a human must do to produce the first real measured record

Nothing in this repository can do any of this. Each step is a person.

**1. Pick a slot and pin it.**

```bash
git clone --depth 1 https://github.com/expressjs/express /work/express
cd /work/express && git rev-parse HEAD   # -> the sha to pin
```

**2. Scan the checkout** and confirm the intended size class was right:

```ts
import { extractRepositorySignals } from "@cba/integrations";
const signals = await extractRepositorySignals({
  rootPath: "/work/express",
  capturedAt: "2026-08-10",
  changeSurface: { includeGlobs: ["lib/**", "test/**"] },  // from the task
});
```

Carry the result into the manifest as `repositorySignals` with
`provenance: "scanned"`. Set `sizeClassProvenance: "scanned"` if the scan agrees
with the slot's intended class, and **change the class** if it does not.

**3. Verify the change-surface globs** against the real tree, and update
`basis` to `measured_from_merged_pr` once a merged PR shows what was actually
touched. Until then it stays `task_author` and is a guess.

**4. Build the manifest and freeze the forecast** — before any agent runs:

```ts
const manifest = buildRunManifest({
  task: "express-header-bugfix",
  commitSha: "<sha from step 1>",
  repositorySignals: signals,
  agentConfig: { /* the real agent, version, model, tools, caching */ },
  strategy: { templateId: "ai_heavy", plannedAgents: 1, plannedDurationDays: 1,
              plannedRepetitions: 3, humanInLoop: false,
              reviewPolicy: "tests_only", environment: "local_container" },
  repetitionIndex: 1,
  createdAt: "2026-08-10T09:00:00Z",
});
const { forecast } = forecastForManifest(manifest, {
  pricing: { inputPer1M: <your rate>, outputPer1M: <your rate> },
  engineVersion: "<engine version>",
});
```

Store the forecast now. `pricing` is required and has no default: a cost
forecast at list rates that nobody chose is not comparable to a bill.

**5. Isolate the workspace before the run.** Use a dedicated API key or
workspace for the run, and note the exact start and end days. This is the single
step most likely to ruin the result: a usage export covering shared traffic
cannot be attributed to one task, and the ingester's window will not save you
from a workspace that was doing other things at the same time.

**6. Run the agent** against the checkout with `manifest.task.statement`, under
`manifest.agentConfig`. Repeat for `repetitionIndex` 2 and 3 with the *same*
manifest inputs — `runsAreComparable` will confirm they are comparable.

**7. Collect what the export gives you:**

```ts
const usage = ingestProviderUsageExport(exportJson, { from: "2026-08-10", to: "2026-08-10" });
```

Check `usage.rowsOutsideWindow` and `usage.rowsUsed` before using anything.

**8. Collect what the export does not give you — by hand:**
active agent-hours, duration, completed scope. A usage export contains none of
them, and the harness will not derive them.

**9. Implement a `BenchmarkRunner` with `evidenceClass: "measured"` and
`capabilities.executesRealAgents: true`** that returns the outcome you
assembled, then `runBenchmark(...)` and `writeBenchmarkRecord(...)`. The record
validates at write time; if it contradicts itself you will find out now rather
than after it has moved a calibration median.

**10. Regenerate `index.json`.** `measuredEvidenceCount` becomes non-zero, the
claim gate sentence changes, and the harness test
`"holds no measured record today"` **fails** — deliberately. That failure is the
signal for a human to decide what the corpus may now claim.

### The minimum you can get away with

Steps 1, 4, 5, 6, 8 and 9, recording only the six required fields with
`source: "manual_entry"`. That is a valid, useful record. Detailed telemetry
improves it; its absence does not invalidate it.

---

## 8. What was NOT built, and why

| Not built | Why |
|---|---|
| Any runner that executes an agent | Out of scope by instruction, and it would require provider credentials, a sandbox and a budget. The interface and the honest `unavailable` default are what exist. |
| Any provider call | Same. `telemetry.ts` parses an export a human downloads; it opens no connection. |
| Pinned commit shas in the catalog | Inventing forty hex characters nobody verified would be fabrication. `commitSha: null` and a builder that refuses it is the honest representation. |
| Repository size measurements in the catalog | Nobody has scanned these repositories. An invented LOC figure would go straight into the largest term of the forecast. |
| `changedLinesLast90Days` | Needs commit history. Left undefined rather than estimated. |
| Change-surface globs verified against real trees | They are an author's expectation, labelled `task_author`. Verification requires a checkout. |
| Any accuracy metric over benchmark records | There are no measured records. A metric over zero evidence would be a metric over fixtures, which is what this workstream exists to stop. |
| Integration into the accuracy framework's corpus | `packages/evals/src/ai-accuracy/**` is owned by another agent this pass. The record format is deliberately compatible: `evidenceClass: "measured"` maps onto `actual.origin: "recorded_*"` / `category: "real_historical"` with no metric-code change. |

---

## 9. Test results

| Package | Before | After | Added here |
|---|---|---|---|
| `@cba/contracts` | 23 passed | **56 passed, 0 failed** | +33 |
| `@cba/integrations` | 33 passed | **46 passed, 0 failed** | +13 |
| `@cba/evals` | 282 passed | **357 passed, 0 failed** | +49 |

`tsc --noEmit` clean on all three.

`@cba/evals` grew by more than this pass's 49 because another agent is working
on `packages/evals/src/ai-accuracy/**` on the same branch concurrently. Two of
their tests were transiently failing mid-edit during this work; that was
confirmed independent of this pass (with the contracts index's
`export * from "./benchmark"` line reverted — the only change of this pass
reachable from that suite — the same two tests still failed), and they pass
again now.

All ten pre-existing `extract.test.ts` assertions pass unchanged, including the
policy test that serialises the extractor output and searches it for paths,
identifiers and source lines.

Determinism is enforced the same way the accuracy framework enforces it: a
source scan over the enumerated `src/benchmark/` directory rejects `Date.now(`,
`Math.random(` and `new Date` in every non-test module, and the scanner asserts
its own cleanliness for the two patterns that do not self-match.
