# Provider-neutral benchmarking, split cost ceilings, and a chart with nothing in it

Branch `accuracy/layer1-calibration`, continuing from `e3dc4bf`. Local only.
Nothing pushed, merged or deployed; no marketing or outreach file touched.

**No paid API call was made, to any provider.** The only processes spawned were
local `git` commands. **No forecasting constant or customer-facing range
changed** — `git diff` against `packages/core` and `packages/pricing` is empty.

---

## 1. Free preflight and dry run

Both commands ran clean.

| Check | Result |
|---|---|
| `ANTHROPIC_API_KEY` detected | **yes**, reported as `[set]`; the value was never read, printed or stored |
| `.env.benchmark.local` ignored by git | **yes** — `git check-ignore` exits 0; `git status` does not list it |
| Frozen record tracked and unmodified | **yes** — committed in `a84d4d5`, `git status --porcelain` empty for it |
| Paid processes spawned | **none**. Three `git` calls verified the record; nothing else ran |
| Preflight exit code | **0** |

### Exact implementation-agent argv

```
claude -p <task statement from the frozen record> \
  --output-format stream-json --verbose \
  --model anthropic/claude-sonnet-5 \
  --allowedTools read,edit,write,bash,grep,glob \
  --max-turns 60
```

Environment (not argv): `CBA_BENCHMARK_RUN_ID`, `CBA_BENCHMARK_ROLE=implementer`.

### Exact evaluator argv

```
claude -p <prompt elided> \
  --output-format stream-json --verbose \
  --model anthropic/claude-sonnet-5 \
  --allowedTools Read,Grep,Glob,\
Bash(pnpm --filter @cba/integrations test),\
Bash(pnpm --filter @cba/integrations run build),\
Bash(git diff --name-only 55b3ef16189c0dea0d74208bc4a318fef1f6a841) \
  --max-turns 30
```

Environment: `CBA_BENCHMARK_RUN_ID`, `CBA_BENCHMARK_ROLE=evaluator`. The
`--max-turns 30` is new this pass — the evaluator previously had no turn
ceiling, which meant the second paid session of every run had no worst case at
all.

### Costs and ceilings

| Figure | Value | Where it comes from |
|---|---|---|
| Pessimistic implementation cost | **$9.34** | frozen forecast (`optimistic $3.62`, `expected $5.59`) |
| Planned implementation ceiling | **$10** | `--max-implementation-cost-usd` |
| Planned evaluator ceiling | **$6** | `--max-evaluator-cost-usd`; no forecast exists for it |
| Planned combined ceiling | **$20** | `--max-combined-cost-usd` |
| Planned live-run limit | **1** | `--max-live-runs` |
| Headroom | **$4.66** | $20 − $9.34 − $6 reserved |

### The exact confirmation value a live run needs

```
--confirm=cba-ai-layer1--cba-globtoregexp-test-expansion--r1
```

The run id typed back verbatim. There is no `--yes`.

### Every reason a live run could still be refused

Before anything is spawned:

1. `RUN_PAID_BENCHMARKS` is not exactly `true`.
2. Any of the four ceilings is absent — each is refused by name, and the
   message states the recommended value rather than applying it.
3. The per-session ceilings do not fit inside the combined one
   (`$10 + $6 > combined`).
4. `--max-live-runs` already reached by earlier runs in the batch.
5. No confirmation, or one that does not equal the run id exactly.
6. Pessimistic implementation cost exceeds the implementation ceiling.
7. `implementation worst case + reserved evaluator ceiling + already spent`
   exceeds the combined ceiling.
8. No billing mode declared.
9. `--billing=subscription` while an API key is present, or `api_credits` while
   none is — the guard refuses both directions rather than switching budgets.
10. The frozen record is untracked, modified, or already carries a measurement.
11. `agentConfig.promptCachingEnabled` is false — unenforceable from the CLI.
12. `agentConfig.toolsEnabled` is empty.
13. The isolated checkout fails to clone, detach at the pinned sha, or install.

After the implementation session, before the evaluator:

14. The implementation's **actual** cost exceeded its ceiling — the batch is
    marked exhausted and **the evaluator is not started**.
15. The evaluator's ceiling no longer fits in the remaining combined budget.

After both, blocking a measured record:

16. The per-response ledger is incomplete or contaminated.
17. The session stopped at its turn ceiling (a truncation, not a cost).
18. The evaluator produced no parseable verdict.
19. Either session's actual cost breached its ceiling.

No `--live` command was executed. Refusals 1–9 and 14–19 are covered by unit
tests rather than by running the live path.

---

## 2. Separate, enforceable ceilings

The previous shape was one per-run figure and one batch figure. That cannot
distinguish the two paid sessions each run starts, so a runaway implementation
would consume the evaluator's budget and the batch's at once.

```
implementationUsd   one implementation session
evaluatorUsd        one evaluator session
combinedUsd         every session of every run
maxLiveRuns         how many runs may execute at all
```

**What "enforceable" honestly means here**, written into `cost-guard.ts` rather
than implied: this runner spawns a CLI that bills as it goes and accepts no cost
flag, so it cannot stop a session mid-flight. Claiming a hard mid-session cap
would be a lie that reads as a safety feature. Three real mechanisms exist:

- **Preventive** — a session does not start unless its own ceiling and the
  remaining combined budget cover its worst case. The evaluator's ceiling is
  *reserved* out of the combined budget before the implementation starts, so the
  implementation cannot spend the money its own evaluation will need.
- **Bounding** — both sessions now carry a turn ceiling, so both have a finite
  worst case.
- **Terminal** — each session's **actual** cost is checked when it finishes. A
  breach cannot un-spend the overrun; it refuses the record, marks the batch
  exhausted, and stops the next paid session. For the implementation that next
  session is its own evaluator, which is the case where a post-hoc check still
  prevents real spending.

`maxLiveRuns` is the only fully preventive ceiling, and it is what stops a
mis-written batch loop.

---

## 3. Provider-neutral records

`packages/contracts/src/provider-usage.ts`. The same frozen task — same
repository, commit, statement, acceptance criteria, clean-checkout policy,
timeout policy, completion verification and scope scoring — can now be executed
by Claude Code or by an OpenAI agent and land in one comparable shape.

### The arithmetic that had to be got right

The two providers do not decompose usage the same way, and the difference is not
cosmetic:

| | Anthropic | OpenAI |
|---|---|---|
| Composition | **disjoint** | **nested details** |
| Total | `input + cache_creation + cache_read + output` | `input + output` |
| Cached tokens | separate category | **subset of** `input_tokens` |
| Reasoning tokens | none published (billed inside output) | **subset of** `output_tokens` |
| Cache write | billed separately | no such concept |

Flattening OpenAI's block the way Anthropic's works inflates its total by its
cache hits *and* its reasoning tokens — a 100k/12k response with 80k cached and
9k reasoning becomes 201,000 tokens instead of 112,000. Silently, plausibly, and
in the direction that makes one provider look more expensive.

So `composition` is a required field, the schema branches on it, and a record
that does not close under its own declared rule fails validation. A test asserts
the exact number the naive flattening would have produced.

### What every measured execution preserves

provider · requested model id · resolved model id · model version · agent
framework · framework version · run id · repository · starting commit · task id
· repetition index · uncached input · cached input read · cache write (Anthropic
only) · output · reasoning (OpenAI only) · normalized total · actual cost with
its basis and rate-snapshot id · elapsed duration · active agent hours ·
acceptance result · completed-scope fraction · independent-evaluator verdict ·
measured request count · measurement source.

Raw provider categories are kept **verbatim** under the provider's own key
names, each flagged as an addend or a subset. Categories that exist on one side
only are **absent** on the other, never zero-filled — a zero is a measurement,
and nobody measured it. `comparabilityNotes` states each asymmetry on every
record, and a record carrying none fails validation, because silence there is an
equivalence claim nobody checked.

`configurationDifferences` carries what could not be made identical. For OpenAI
that is the tool surface, the turn-accounting unit, and the fact that prompt
caching is provider-controlled on both sides and enforced by neither.

---

## 4. OpenAI adapter

`packages/evals/src/benchmark/auto/openai-usage.ts`. Parses input, cached input,
output, reasoning and total tokens; model id; response and request ids.

- **Association**: `metadata.cba_benchmark_run_id` goes out on every controlled
  request and is echoed back on the response. Metadata rather than the prompt,
  because a prompt is something a model can ignore or rewrite. A response
  echoing a different run id, or none, is excluded from the ledger **and** named
  in a refusal — the same rule as a foreign session id on the Anthropic side.
- **Dependency injection**: the transport is a function parameter. The adapter
  cannot open a socket; a test asserts no exported function's source contains a
  fetch call. The real transport is one function in `node-host.ts`.
- **Pricing**: computed from a versioned snapshot that travels onto the record
  as `snapshotId` + `capturedAt`. A model the snapshot does not cover is
  `unpriced` with a **null** amount, never a neighbouring model's rate. The
  shipped default snapshot is **empty**: putting plausible prices in it would
  have written invented numbers onto measured records. When a snapshot has no
  cached-input rate, cache reads are priced at the full input rate and the note
  says **UPPER BOUND**.
- **Credential**: `OPENAI_API_KEY`, added to `.env.benchmark.example` as an
  empty placeholder and to the gitignored-file allowlist. No real key was
  created, printed, logged or committed. **Nothing calls OpenAI** — no code path
  invokes the transport in this pass.

Credentials now carry a provider axis: a run targets one provider, so a missing
OpenAI key blocks nothing about an Anthropic run. `benchmark:preflight
--provider=openai` scopes the check accordingly.

---

## 5. The comparison chart

`pnpm --filter @cba/evals run benchmark:chart` → a self-contained HTML file (no
script tag, no external asset, no network).

Title: **ARCHITECT Forecast vs. Measured Agent Usage** — not "our model vs
Claude vs ChatGPT", because ARCHITECT forecasts and the agents execute, and
those cannot win against each other.

- Primary grouped bars per task: ARCHITECT predicted, Claude measured, OpenAI
  measured.
- A compact second view: `|predicted − actual| ÷ actual`, using the median
  actual per pair.
- A table below, so the bars stay readable: actual cost, duration, completion
  rate, model id, run count, median usage, min–max spread.

**Current output is the empty state**, because there are zero measured
executions:

> No measured benchmark executions yet. Run identical tasks through each
> provider to compare forecast accuracy.

No `<svg>` is emitted at all when empty — an axis with nothing on it reads as
"we ran this and got nothing", which is a more flattering claim than the truth.
A test feeds the repository's real corpus (one frozen record whose
`evidenceClass` is `measured` and whose outcome is `unavailable` — exactly the
shape a careless filter lets through) and asserts the view stays empty.

---

## 6. Evaluation design

- Aggregation is over repetitions: median, min, max, spread ratio, completion
  rate, median cost, median duration.
- Forecast error uses the **median** actual.
- One run is labelled **`Preliminary — one measured execution`** on the row, in
  the caveats, and in the rendered HTML.
- Fewer than three runs is flagged `belowRepetitionTarget`.
- Executions of one task from different commits are marked incomparable —
  "a token difference between two commits is not a provider difference".

**Train/test separation across providers**: `groupId` is `repository:task` and
deliberately carries no provider, so a Claude run and an OpenAI run of the same
task move together through every split. A new test asserts no group lands on
both sides under either split strategy — fitting on one provider's run and
testing on the other's would be testing on a task the correction had seen.

**Nothing was calibrated from these records.** There are none.

---

## 7. A live-run bug this pass found and fixed

`--repo-root` defaulted to `process.cwd()`, which under `pnpm --filter` is
`packages/evals`. The isolated checkout would have run
`git clone packages/evals`, which is not a repository — so the **first live run
would have failed at the clone step, after the cost guard had authorised it**.
It now walks up to the workspace marker, the same rule the credential loader
uses. Visible in the dry run: the clone source is the repository root.

---

## 8. Tests and builds

`@cba/evals` **660 passed**, `@cba/contracts` **56 passed**, `@cba/core`
**503 passed**. All nine packages typecheck.

New: `auto/provider-neutral.test.ts` (32) and `benchmark/comparison.test.ts`
(15). Extended: the cost-guard suite for split ceilings and the batch ledger,
`guarantees.test.ts` for the new source-level invariants, and the calibration
suite for cross-provider grouping.

One guarantee genuinely changed rather than being weakened. It used to be "no
POST anywhere in `auto/`". Running an OpenAI agent requires POSTing to the
Responses endpoint, so the assertion is now the narrower true one: exactly one
file may POST, it is `node-host.ts`, its URL comes from the adapter's pinned
constant, and no file may POST to anything matching `organizations|settings|
billing|top-up`. The host interface every module holds is still GET-only.

## 9. Still true

`measuredEvidenceCount` is **0**. This pass built the structure for comparing
two providers and executed neither.
