# The benchmark harness

**Date:** 2026-08-04
**Branch:** `accuracy/layer1-calibration`
**Status:** infrastructure, plus three real repository scans and one frozen
run. **No measured execution record exists in this repository, and none is
produced by anything in it.** Three repositories have now been *scanned* — that
is a measured input, not a measured outcome, and §6a explains why the
difference is enforced rather than stated.

**Runbook for producing the first real record:**
[`first-benchmark-run.md`](./first-benchmark-run.md).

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
| Repositories actually scanned | `packages/evals/src/benchmark/measured-repositories.ts` |
| Classification / sensitivity / invariant cases | `packages/evals/src/benchmark/repository-cases.ts` |
| Repository-case suite (22 tests) | `packages/evals/src/benchmark/repository-cases.test.ts` |
| Repository scanner (script) | `packages/evals/scripts/benchmark-scan-repository.ts` |
| Freeze-a-run (script) | `packages/evals/scripts/benchmark-freeze-run.ts` |
| Attach-an-outcome (script) | `packages/evals/scripts/benchmark-record-outcome.ts` |
| Task catalog (10 tasks, 8 types) | `packages/evals/src/benchmark/tasks.ts` |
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

Two catalogs, kept apart so a reader can tell at a glance whether they are
looking at an intention or at a reading. `repositorySlot(id)` resolves across
both.

**Unscanned slots** — three classes, three slots each. Every slot ships
`sizeClassProvenance: "intended"` and `commitSha: null`, and **no slot carries
a line count, file count or dependency count**, because none has been scanned.
A test asserts that.

| Class | Slots |
|---|---|
| small | `express`, `flask`, `gorilla-mux` |
| medium | `prettier`, `fastapi`, `supabase` |
| large | `kubernetes`, `elasticsearch`, `gitlab` |

**Scanned repositories** — three real checkouts, pinned to the commit that was
walked, carrying the counts the extractor returned. Every entry ships
`sizeClassProvenance: "scanned"` and a 40-character sha, and a test asserts the
mirror image of the assertion above: these *must* carry counts.

See §6a for the numbers and for why a scanned repository still cannot become
accuracy evidence.

`buildRunManifest` **throws** on an unpinned slot. A benchmark against
"whatever `main` was that day" cannot be re-forecast or re-run. It now also
supplies the scanned counts automatically when the repository has them, so the
forecast for a scanned repository is conditioned on the real codebase and the
forecast for an unscanned slot keeps the labeled benchmark — which is the
correct behaviour for each.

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
| `test_expansion` | `cba-globtoregexp-test-expansion` | **cba-ai-layer1 (medium, SCANNED)** |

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

The store holds **one record**: the frozen pre-execution run of §6b, with
`outcome: unavailable`. `measuredEvidenceCount` is 0, every coverage counter is
0, and the claim-gate sentence is unchanged. A test recomputes the index from
the records on disk and compares it to the committed `index.json`, so a stale
index — the quietest way for a corpus to start claiming something its files do
not support — fails rather than drifts.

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

## 6a. Three repositories that were actually scanned

### The numbers

Produced by `pnpm --filter @cba/evals run benchmark:scan`, transcribed verbatim
into `measured-repositories.ts`. Nothing here was typed by hand or rounded.

| Repository | Commit | Files | Lines | Pkgs | Deps | Depth | Tests | Services | Engine scale |
|---|---|---|---|---|---|---|---|---|---|
| `cutterrenowden/cba.ai` | `55b3ef1` | 575 | **112,738** | 12 | 32 | 5 | 157 | 1 | `medium` |
| `chenfenlei/careflow` | `5c664c4e` | 24 | **1,740** | 1 | 11 | 1 | 0 | – | `small` |
| `chenfenlei/ExtraCrew` | `5aaec80d` | 20 | **4,422** | 1 | 6 | 1 | 0 | – | `small` |

A fourth checkout, `Clash-RoYALIES/iquack-2026` at `ca698273`, was scanned and
**not adopted**: it is a notebook repository, and the extractor's language table
has no `.ipynb`, so it reads as 14 files and 528 lines. That number measures the
extractor's blind spot more than it measures the repository, and a slot built on
it would be a slot built on a gap.

### What the scan is a scan OF

`git archive` of the pinned commit, extracted to a temporary directory. Not the
working tree — and this is not fastidiousness. This checkout carries seven
gitignored Next.js build directories (`apps/client/.next-build`,
`.next-e2e-error`, `.next-measure`, and four more). The extractor excludes
`.next` and does **not** exclude `.next-build`, so a working-tree scan counts
generated bundle output as source and yields a figure that varies with which
build harnesses were last run. Scanning the archive makes the measured tree
exactly the tracked content at the sha, which is the only definition another
machine can reproduce.

### What the classification actually says

The engine's scale boundaries are 25k / 250k / 1.5M lines. The largest real
tree available here is 112,738 lines and lands in `medium`.

**Nothing anywhere in this corpus has been measured into `large` or
`very_large`** — the two bands that drive the biggest per-loop context values
the estimator produces. A test asserts that absence rather than leaving it to be
noticed, so the day somebody scans a big repository it fails and a human decides
what may then be claimed about big codebases.

### What the sensitivity probe shows

One fixed 8-hour backlog, identical agent configuration and strategy, only the
repository varying (`REPOSITORY_PROBE_TASK`, never executed):

| Repository | Measured lines | Forecast tokens (expected) | Agent-hours | Loops | Cost @ $3/$15 |
|---|---|---|---|---|---|
| `careflow-mvp` | 1,740 | 4,655,401 | 16 | 96 | $13.34 |
| `extracrew` | 4,422 | 5,526,420 | 16 | 96 | $13.92 |
| `cba-ai-layer1` | 112,738 | 9,787,868 | 16 | 96 | $16.77 |

Three readings, none of them an accuracy claim:

1. **The repository term does something.** A 65x spread in lines moves the token
   forecast 2.1x. Before these scans, nothing in this codebase could check even
   that.
2. **It moves inside a size class, not just between them.** `careflow-mvp` and
   `extracrew` are both `small` and forecast 19% apart. A forecast that read a
   bucket rather than a line count would have produced the same number twice.
3. **The invariants hold.** Agent-hours (16) and loops (96) are identical across
   all three. They are properties of the work, not of the codebase — and an
   estimator that quietly scaled agent-hours with repository size would still
   produce ordered, plausible, entirely wrong numbers, which is why this is
   asserted rather than assumed.

Whether 9,787,868 is the *right* number for that backlog in that monorepo is
exactly what none of this can say.

### Why a scanned repository cannot become accuracy evidence

`isBenchmarkEvidence` is two conditions: the numbers were measured rather than
authored, **and** the record carries an outcome. A repository case satisfies the
first and cannot satisfy the second. The only runner it goes through,
`repositorySignalsOnlyRunner`, returns `status: "unavailable"` and has no
parameter through which an outcome could be supplied — there is no flag, no
option and no override. Producing a measured outcome from a repository case
means writing a different runner and executing an agent, which is the bar it
should have to clear.

That is the same mechanism the fixture path uses, reached for a sharper reason:

> a fixture is refused because its numbers were invented;
> a repository case is refused because the numbers it has are real and are not
> the numbers an accuracy claim needs.

A test pushes every scanned repository through the whole pipeline and checks the
resulting records are refused, counted as zero evidence, and fill no coverage
slot — a real medium-sized repository must not make the `medium` slot look
covered.

---

## 6b. The one run that is frozen on disk

```
packages/evals/results/benchmark/cba-ai-layer1/
  cba-globtoregexp-test-expansion/
    cba-ai-layer1--cba-globtoregexp-test-expansion--r1.json
```

Inputs, forecast, `inputsDigest` `f1fd1ccc510de60ef72508810b065c9b`,
`manifestDigest` `2ab34de91b4483870229106030353f56`, and
`outcome.status: "unavailable"` with a twelve-item `blockedOn` that names, for
each of the six required measurements, whether a provider export supplies it or
a person does.

Forecast: **3,262,623 tokens expected** (2.39M–4.77M), **$5.59** (3.62–9.34),
**4 agent-hours** (2.17–8.64), 32 loops. Its first assumption reads *"67k tokens
of codebase context re-read per loop, from 113k lines of source across 12
packages (medium codebase)"* — a sentence only writable because the repository
was scanned.

Three scripts, all real `package.json` entries:

| Command | Does |
|---|---|
| `pnpm --filter @cba/evals run benchmark:scan` | scans a checkout, prints the signals |
| `pnpm --filter @cba/evals run benchmark:freeze` | writes the inputs + forecast, outcome `unavailable` |
| `pnpm --filter @cba/evals run benchmark:record` | attaches a measured outcome, or refuses |

Every argument to `benchmark:freeze` is required and has no default, including
both token rates. `benchmark:record` copies `preExecution` verbatim — it
contains no call to the estimator, so a forecast cannot be re-derived once the
outcome is known — and **refuses to run at all if git reports the frozen record
as untracked or modified**, because "we forecast that beforehand" is only
checkable if the beforehand version is in history.

The exact invocations are in
[`first-benchmark-run.md`](./first-benchmark-run.md).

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

> **Steps 1, 2, 4, 7, 9 and 10 are now scripted** for the one runnable task, and
> the exact commands are in [`first-benchmark-run.md`](./first-benchmark-run.md).
> `benchmark:scan` does 1–2, `benchmark:freeze` does 4 and 10, and
> `benchmark:record` does 7, 9 and 10. Steps 3, 5, 6 and 8 are still a person,
> and step 8 — active agent-hours, elapsed duration, completed scope — is a
> person no matter how good the telemetry gets.

### The minimum you can get away with

Steps 1, 4, 5, 6, 8 and 9, recording only the six required fields with
`source: "manual_entry"`. That is a valid, useful record. Detailed telemetry
improves it; its absence does not invalidate it.

---

## 8. What was NOT built, and why

| Not built | Why |
|---|---|
| Any runner that executes an agent | Out of scope by instruction, and it would require provider credentials, a sandbox and a budget. The interface, the honest `unavailable` default, the frozen-run script and the outcome-capture script are what exist. |
| Any provider call | Same. `telemetry.ts` parses an export a human downloads; it opens no connection. `benchmark:record` reads a file, never a URL. |
| **A measured execution record** | Still none. One run is frozen on disk with `outcome: unavailable`; no agent was run, no bill was observed, and `measuredEvidenceCount` is 0. |
| Pinned commit shas for the nine open-source slots | Nobody cloned them, and cloning over the network was out of scope. `commitSha: null` and a builder that refuses it is the honest representation. Three *other* repositories — real checkouts on this machine — are pinned and scanned in `measured-repositories.ts`. |
| Repository size measurements for the nine open-source slots | Same reason. Where a scan happened it is recorded; where it did not, nothing was invented. |
| Any scanned repository above 112,738 lines | No large checkout exists on this machine. The engine's `large` and `very_large` bands are exercised by nothing measured, and a test asserts that absence. |
| `changedLinesLast90Days` | Needs commit history. Left undefined rather than estimated. |
| Change-surface globs *verified* against real trees | The count for `cba-globtoregexp-test-expansion` is measured (2 files at the pinned commit). The globs themselves are still an author's expectation, labelled `task_author`: counting how many files match a guess sizes the guess, it does not verify it. Verification needs a merged PR. |
| Any accuracy metric over benchmark records | There are no measured records. A metric over zero evidence would be a metric over fixtures, which is what this workstream exists to stop. |
| Any change to an engine constant | The first benchmark is infrastructure validation, not calibration. Nothing under `packages/core` was touched and the published customer-facing range is unchanged. |
| Integration into the accuracy framework's corpus | `packages/evals/src/ai-accuracy/**` is owned by another agent this pass. The record format is deliberately compatible: `evidenceClass: "measured"` maps onto `actual.origin: "recorded_*"` / `category: "real_historical"` with no metric-code change. |

---

## 9. Test results

The harness pass (2026-08-04, first half):

| Package | Before | After | Added |
|---|---|---|---|
| `@cba/contracts` | 23 passed | **56 passed, 0 failed** | +33 |
| `@cba/integrations` | 33 passed | **46 passed, 0 failed** | +13 |
| `@cba/evals` | 282 passed | **357 passed, 0 failed** | +49 |

The repository-measurement pass (2026-08-04, second half — §6a and §6b):

| Package | Before | After | Added |
|---|---|---|---|
| `@cba/evals` | 357 passed | **379 passed, 0 failed** | +22 |

`pnpm --filter @cba/evals run build` (`tsc --noEmit`) clean, and `scripts/` is
inside the typechecked project, so the three benchmark scripts are compiled by
it rather than only at runtime.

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
