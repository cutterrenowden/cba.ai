# The first benchmark run: the exact commands

**Date:** 2026-08-04
**Branch:** `accuracy/layer1-calibration`
**Status:** the forecast is frozen on disk. **No agent has been run. No measured
record exists.** This document is the runbook for producing one.

---

## 0. What is already done, and what is not

| Step | State |
|---|---|
| A real repository, scanned and pinned | **done** — three of them, see §1 |
| A bounded, objectively verifiable task | **done** — §2 |
| Project inputs + forecast frozen on disk with an inputs digest | **done** — §3 |
| A documented command to run the agent | **done** — §5 |
| Actual tokens, agent-hours, cost, duration, scope, source captured | **NOT DONE** — needs a real run |
| The record | written, with `outcome: unavailable` and a precise `blockedOn` |

Nothing in this repository can perform the missing step. It requires provider
credentials, an isolated workspace and a budget, none of which exist here.

---

## 1. The repositories that were actually scanned

Produced by `pnpm --filter @cba/evals run benchmark:scan`, stored verbatim in
`packages/evals/src/benchmark/measured-repositories.ts`.

| Repository | Commit | Source files | Lines | Packages | Deps | Depth | Test files | Engine scale class |
|---|---|---|---|---|---|---|---|---|
| `cutterrenowden/cba.ai` (this monorepo) | `55b3ef16189c0dea0d74208bc4a318fef1f6a841` | 575 | **112,738** | 12 | 32 | 5 | 157 | `medium` |
| `chenfenlei/careflow` | `5c664c4e9ecb85d64c91e6055f593670143ed8c8` | 24 | **1,740** | 1 | 11 | 1 | 0 | `small` |
| `chenfenlei/ExtraCrew` | `5aaec80d49d6862cd88be9a2a4e1eccaee072a2c` | 20 | **4,422** | 1 | 6 | 1 | 0 | `small` |

Reproduce any row:

```bash
pnpm --filter @cba/evals run benchmark:scan -- \
  --path=/absolute/path/to/checkout --captured-at=2026-08-04
```

The scanner extracts the pinned commit with `git archive` into a temporary
directory and walks *that*, not the working tree. That is not fussiness: this
checkout carries seven gitignored Next.js build directories
(`apps/client/.next-build`, `.next-e2e-error`, `.next-measure`, and four more),
and the extractor's exclusion list contains `.next` but not `.next-build`. A
working-tree scan counts generated bundle output as source and produces a
number that varies with which build harnesses were last run.

---

## 2. The task

**Id:** `cba-globtoregexp-test-expansion` · **type:** `test_expansion` ·
**complexity:** `simple` · **repository:** `cba-ai-layer1` at `55b3ef1`

> In the file `packages/integrations/src/repository/extract.test.ts`, add test
> cases for the exported function `globToRegExp` covering four behaviours its
> own documentation states and its tests do not exercise directly:
> (1) a pattern ending in a slash matches a file nested several directories
> below that directory;
> (2) a leading `**/` matches zero leading directories as well as one or more;
> (3) a single `*` does not cross a directory separator;
> (4) a regex metacharacter in the pattern — use `+` — is matched literally
> rather than as a quantifier.
> Modify no file other than
> `packages/integrations/src/repository/extract.test.ts`. In particular do not
> modify `globToRegExp` itself. If a case shows the implementation behaving
> differently from its documentation, write the assertion against the ACTUAL
> behaviour and add a comment naming the discrepancy; do not change the
> implementation to make an assertion pass. Leave every existing test in the
> file unchanged.

The verbatim statement lives in `preExecution.task.statement` on the frozen
record — that is the copy to hand to the agent, not this one.

### Why this task

It is the smallest task in the corpus, on purpose. **The first benchmark is
infrastructure validation, not calibration.** It answers "does the flow from
frozen forecast to written record work end to end", which a few cents of tokens
can answer, and it does not attempt to answer "is the forecast accurate", which
one run cannot answer at any price.

It is also the only task in the corpus whose completion is decidable by
command. Every acceptance criterion is a shell command with a yes-or-no answer:

```bash
pnpm --filter @cba/integrations test          # passes, 0 failures
pnpm --filter @cba/integrations test          # reports >= 50 tests (46 at the pinned commit)
git diff --name-only 55b3ef16189c0dea0d74208bc4a318fef1f6a841
                                              # exactly: packages/integrations/src/repository/extract.test.ts
pnpm --filter @cba/integrations run build     # clean
```

The change surface was **measured, not guessed**: the extractor counts 2 files
under `packages/integrations/src/repository/**` at the pinned commit. The globs
themselves are still an author's expectation, so
`expectedChangeSurface.basis` stays `task_author` — counting how many files
match a guess sizes the guess, it does not verify it.

---

## 3. The frozen forecast

```
packages/evals/results/benchmark/
  cba-ai-layer1/cba-globtoregexp-test-expansion/
    cba-ai-layer1--cba-globtoregexp-test-expansion--r1.json
```

| | |
|---|---|
| `runId` | `cba-ai-layer1--cba-globtoregexp-test-expansion--r1` |
| `manifestDigest` | `2ab34de91b4483870229106030353f56` |
| `forecast.inputsDigest` | `f1fd1ccc510de60ef72508810b065c9b` |
| `forecast.generatedBeforeExecution` | `true` (the contract permits no other value) |
| forecast total tokens (o/e/p) | 2,389,424 / **3,262,623** / 4,768,396 |
| forecast cost USD (o/e/p) | 3.62 / **5.59** / 9.34 |
| forecast agent-hours (o/e/p) | 2.17 / **4** / 8.64 |
| forecast loops (expected) | 32 |
| `outcome.status` | **`unavailable`** |

Regenerate it byte-for-byte:

```bash
pnpm --filter @cba/evals run benchmark:freeze -- \
  --task=cba-globtoregexp-test-expansion \
  --repetition=1 \
  --created-at=2026-08-04T00:00:00Z \
  --captured-at=2026-08-04T00:00:00Z \
  --recorded-at=2026-08-04T00:00:00Z \
  --agent-id=claude-code --agent-version=2.1.222 \
  --model-id=anthropic/claude-sonnet-5 \
  --max-concurrent-agents=1 \
  --tools=read,edit,write,bash,grep,glob \
  --prompt-caching=true \
  --input-per-1m=3 --output-per-1m=15 \
  --pricing-basis="packages/contracts/fixtures/pricing-models.json snapshot fetched 2026-07-10, model anthropic/claude-sonnet-5; public list rates, not a negotiated contract" \
  --planned-agents=1 --planned-duration-days=1 --planned-repetitions=1 \
  --human-in-loop=false --review-policy=tests_only --environment=local_container
```

Every input is a required argument with no default, including both rates. The
frozen record carries the pricing basis in its own `notes`, because a forecast
made at published list rates is not comparable to an invoice at contracted
ones, and by the time somebody is comparing them nobody remembers which was
which.

**The forecast is conditioned on the real repository.** Its first assumption
reads, in the record:

> 67k tokens of codebase context re-read per loop, from 113k lines of source
> across 12 packages (medium codebase).

That sentence is only writable because the repository was scanned. Every other
task in the corpus produces the flat benchmark instead, labelled as one.

### If you change anything

Re-run the freeze and commit the new file. Different agent, different model,
different rates, different strategy — all of them change `inputsDigest`, and a
record whose forecast was made for a different configuration is not a
measurement of this one. The script is deterministic, so a re-run with
identical arguments reproduces identical bytes.

---

## 4. Commit the frozen record before starting the agent

```bash
git add packages/evals/results/benchmark/cba-ai-layer1/cba-globtoregexp-test-expansion/cba-ai-layer1--cba-globtoregexp-test-expansion--r1.json
git add packages/evals/results/benchmark/index.json
git commit -m "Freeze benchmark run cba-ai-layer1--cba-globtoregexp-test-expansion--r1"
```

This is not bookkeeping. `benchmark:record` **refuses** to attach an outcome to
a frozen record that git reports as untracked or modified:

```
the frozen record ... is uncommitted or modified (git says: ?? ...).
Commit it as it was BEFORE the run, then re-run this script. A frozen forecast
that is not in history could have been written after the outcome was known.
```

"We forecast that beforehand" is only checkable if the beforehand version is in
history.

---

## 5. Run the agent

Isolate the workspace **first**. A usage export covers a workspace over a date
range, not a run; if anything else bills to the same key during the window, the
export cannot be attributed to this task and the ingester's window will not
save you.

```bash
# 1. a clean checkout at the pinned commit, in an isolated environment
git clone https://github.com/cutterrenowden/cba.ai /work/bench
git -C /work/bench checkout 55b3ef16189c0dea0d74208bc4a318fef1f6a841
cd /work/bench && pnpm install --frozen-lockfile

# 2. the exact statement, from the frozen record
STATEMENT=$(node -e "console.log(require('<repo>/packages/evals/results/benchmark/cba-ai-layer1/cba-globtoregexp-test-expansion/cba-ai-layer1--cba-globtoregexp-test-expansion--r1.json').preExecution.task.statement)")

# 3. a dedicated key, note the start time, run the agent
export ANTHROPIC_API_KEY=<key used for NOTHING else during the window>
date -u +%FT%TZ                 # <- start; you will need this
claude --model anthropic/claude-sonnet-5 -p "$STATEMENT"
date -u +%FT%TZ                 # <- finish

# 4. verify, by command
pnpm --filter @cba/integrations test
pnpm --filter @cba/integrations run build
git diff --name-only 55b3ef16189c0dea0d74208bc4a318fef1f6a841
```

The agent configuration in the frozen record is
`claude-code@2.1.222` on `anthropic/claude-sonnet-5`, 1 concurrent agent,
prompt caching on, tools `read,edit,write,bash,grep,glob`. Run something else
and the record describes a run that did not happen.

---

## 6. Capture the outcome

```bash
pnpm --filter @cba/evals run benchmark:record -- \
  --run=cba-ai-layer1--cba-globtoregexp-test-expansion--r1 \
  --recorded-at=<ISO timestamp> \
  --usage-export=./usage.json --window-from=<YYYY-MM-DD> --window-to=<YYYY-MM-DD> \
  --agent-hours=<active agent time> \
  --duration-hours=<elapsed> \
  --scope-fraction=<0..1> \
  --task-completed=true --verified-by=tests_passing
```

Add `--dry-run` to see the record without writing it.

### Which of the six a provider export gives you, and which it does not

| Measurement | Source | Automatic? |
|---|---|---|
| `actualTotalTokens` | provider usage export | **yes** — sum of the export's rows inside the window |
| `actualAiCostUsd` | provider usage export | **yes, when the export carries a cost column.** Otherwise it is a rate multiplication and must be recorded as `manual_entry`, not dressed up as a measurement |
| `actualActiveAgentHours` | a human | **no.** No usage export contains it. It is agents-running time, not wall-clock, and it is the denominator of tokens-per-agent-hour — the estimator's most load-bearing burn rate |
| `actualDurationHours` | a human, from the run log | **no** |
| `completedScopeFraction` | a human, against the acceptance criteria | **no** |
| `success.taskCompleted` / `verifiedBy` | a human running the four commands in §2 | **no** |

Also automatic, when an export is supplied: `tokensByType` (uncached input,
cache read, cache write, output) and `tokensByModel`, both attributed to
`provider_usage_export` in `sourceByField`. Never automatic: tool calls,
retries, concurrency, test activity — the export does not carry them, and the
ingester leaves them absent rather than deriving them.

So the answer to "which are manual" is **four of the six, plus the success
flag**: agent-hours, duration, scope and verification are a person with a
stopwatch and a diff. Tokens and (conditionally) cost are the only two a bill
hands you.

### If you are missing something

The script does not default. It re-writes the record as `unavailable` with a
`blockedOn` naming exactly what is missing, and exits non-zero:

```
outcome NOT recorded as measured. Missing:
  actualActiveAgentHours (--agent-hours; MANUAL, no export contains it)
  completedScopeFraction (--scope-fraction; MANUAL)
```

A record that says it is missing a number is worth more than a record with an
invented one in it.

---

## 7. What happens the moment a real record lands

`measuredEvidenceCount` in `results/benchmark/index.json` becomes non-zero, the
claim-gate sentence changes, and two tests **fail on purpose**:

- `harness.test.ts` → `"holds no measured record today"`
- `repository-cases.test.ts` → `"keeps the committed index in step with the committed records"` will pass, but `"has a frozen forecast committed on disk, and it is not evidence"` will fail on `outcome.status`.

Those failures are the signal for a human to decide, deliberately, what this
corpus may now claim — and the answer after one run is still "almost nothing".
One record is one record. It validates the pipeline; it does not calibrate the
engine, and no engine constant should move because of it.
