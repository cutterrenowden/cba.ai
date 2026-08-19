# Automated evidence acquisition and offline calibration

Branch `accuracy/layer1-calibration`. Local only: nothing pushed, merged or
deployed. No marketing or outreach file was touched.

**No paid Anthropic API call was made in this pass.** No benchmark agent ran,
no evaluator session ran, no Admin API request was issued, and no web search
was performed. Everything below was built and exercised in dry-run mode.

**No forecasting constant and no customer-visible range changed.** `git diff`
against `packages/core`, `packages/pricing` and `apps/` is empty, and the
golden corpus is byte-identical.

---

## 1. What exists now that did not before

| | |
|---|---|
| `pnpm --filter @cba/evals run benchmark:run` | One command: prepare, execute, measure, evaluate. Dry run by default. |
| `pnpm --filter @cba/evals run benchmark:compare` | Predicted against actual across the store, decomposed in log space. |
| `pnpm --filter @cba/evals run public-data:report` | The public-source registry, its licensing state, and what blocks each source. |
| `pnpm --filter @cba/evals run calibrate:offline` | The offline driver calibration and its holdouts. |

Test count went from 379 to **524** in `@cba/evals` — 145 new: 85 runner, 15
source-level guarantee, 17 public-data, 28 calibration. Every package builds
clean.

---

## 2. Workstream A — the automated runner

`packages/evals/src/benchmark/auto/`, thirteen modules. The pipeline runs
eleven steps in a fixed order:

1. detect credentials — booleans only, no value is read
2. verify the frozen record — tracked by git, unmodified, not already measured
3. **authorise** — the cost guard
4. isolated checkout — fresh clone, pinned commit, `--frozen-lockfile`
5. execute the agent — recorded model, tools, caching, prompt; stream-JSON out
6. collect the diff — tracked *and* untracked files
7. deterministic acceptance — commands, no model involved
8. provider usage — fetched unfiltered, partitioned locally
9. reconcile — two token sources, both recorded
10. independent evaluation — a separate session that never met step 5
11. assemble — measured only if nothing blocks it

Steps 2 and 3 precede 4 because verification is cheap and refuses while cloning
is slow. Step 11 cannot be reached without 10, structurally: `envelopeBlockers`
refuses a measured outcome with no evaluation on it.

### The cost guard

Four conditions, none inferable from another, and the estimate checked against
them is the frozen forecast's **pessimistic** cost — not the expected one,
because the check runs before execution and the only useful question is what
the worst case can bill.

- `RUN_PAID_BENCHMARKS=true`
- an explicit per-run ceiling (recommended $10, **not** applied silently)
- an explicit batch ceiling (recommended $20)
- a confirmation obtained *after* the estimate exists, equal to the run id

A missing ceiling is a refusal whose message names the recommended value. A
limit nobody typed is a limit nobody chose, so there is no default to fall into.

Two further refusals: the caller must **declare** whether the run spends
subscription usage or API credits, and a declaration that contradicts the
environment aborts — a run cannot slide from Max usage onto API credits because
a key happened to be exported. And nothing in the package reads, writes or
modifies any provider console setting; there is one HTTP method in the host
interface and it is a GET.

### Contamination

The Admin Usage query is deliberately **not** filtered server-side. Rows are
fetched grouped by key, workspace and model, then partitioned locally, so
unrelated usage in the window is *detected* rather than excluded by the query
that was supposed to detect it. A window with any foreign row is
`contaminated`; a window with no isolating identity is `unknown`; both are
refusals, and `unknown` is not treated as a softer `clean`.

### Two sources, reconciled

Both totals go on the record, with the relative difference between them and the
reason one was taken. The schema refuses a reconciliation that names a chosen
total without a reason, so the silent pick is not a discipline anyone has to
maintain. The provider figure wins when the window is clean; when it is not,
the provider figure is *recorded and not chosen*, and the record cannot be
evidence anyway.

### Honest flag mapping

Every `agentConfig` field is marked `enforced`, `declared_only` or `refused`:

- `promptCachingEnabled: false` → **refused**. Caching moves token composition
  by an order of magnitude and the CLI cannot turn it off, so the run stops
  rather than proceeding under a configuration the record misdescribes.
- `maxConcurrentAgents > 1` → **declared_only**. No flag caps concurrency; the
  record carries the plan, and `observedConcurrentAgents` is the observation.

**A caveat I cannot remove from here:** CLI flag spellings drift between
versions and this repository cannot verify them against an installed binary
without running one. The dry run prints the exact argv for that reason — check
it against your `claude --help` before authorising a live run.

### Active agent-hours

Defined once, exported as a sentence, and written onto every measured record:
*the sum, over concurrently running agent sessions, of the wall-clock hours
each spent between starting the task and exiting.* Includes tool execution and
model inference; excludes install time and operator review. For N agents it is
a sum, not a span. API-only time is recorded beside it, never instead of it —
the ratio is itself a measurement no fixture in this repository can produce.

---

## 3. Workstream B — independent evaluation

Independence is four mechanisms, not an instruction:

1. **A separate process with no resume.** `assertNoSessionReuse` throws on
   `--resume`, `--continue`, `-c` or `--session-id`, so a future "optimisation"
   that continues the first conversation fails loudly.
2. **A briefing type with nowhere to put the implementer's opinion.**
   `EvaluatorBriefing` has fields for the task, the commit, the diff and the
   criteria. It has no field for the implementing session, its summary or its
   self-assessment. A caller cannot pass one in.
3. **Read-only tools plus scoped tests.** `Read`, `Grep`, `Glob`, and
   `Bash(<specific acceptance command>)`. An unscoped Bash is a write tool with
   extra steps.
4. **The verdict is parsed, not summarised.** Output that does not produce
   valid JSON yields *no* evaluation and a stated reason. The structural fields
   — the two `false` literals, the tool policy, the evaluator's identity — are
   set by the harness from what the harness did, never read from the model's
   output. A model asserting its own independence is not evidence of it.

A commands-versus-criteria distinction runs through the whole layer:
`AcceptanceCommandResult.passed` **must** equal `exitCode === 0`, while a
criterion's status comes from a check over the command's output. On this
corpus's own first task that distinction is load-bearing — "reports at least 50
tests, up from 46" is satisfied by a suite that exits zero with 46. Collapsing
the two would score an agent that did nothing as having met the criterion.

Where the two verdicts disagree the **command wins** and the disagreement is
recorded on the record rather than resolved silently.

### The gap I flagged last time, closed

`benchmark:compare` reads benchmark records. The previous pass's attribution
module could only read the completed-project fixture corpus; I said so rather
than let you discover it mid-run, and this is the fix. The token chain is

```
tokens = activeAgentHours × (tokens / activeAgentHour)
```

so in log space `ln(tokens_pred/tokens_actual)` is exactly the sum of the two
factors' log-ratios. The suite asserts the residual is under 1e-9. Interval
coverage is reported beside point error, because "the midpoint was 1.6× high"
and "the actual landed inside the band" are different facts and both matter.

A note on `loops`: the runtime's `num_turns` is reported as a **secondary**
reading with the mismatch stated in its own `basis` string. A loop is the
estimator's unit of agent iteration; a turn is the runtime's unit of
conversation. Folding them together would convert a definitional gap into an
accuracy result.

---

## 4. Workstream C — public data

**This is the workstream your cost-safety rule and your research instruction
collide on, and I did not resolve it silently.**

Section C asks for web research. The cost-safety block forbids paid web-search
requests. Verifying a licence means fetching a document. I chose to honour the
cost rule, because a recalled licence and a read licence look identical in a
registry and the failure would be invisible — which is exactly the class of
error this whole subsystem exists to prevent.

So what exists is the registry, the gate, and the research plan:

- **Six sources registered**: SWE-bench, SWE-bench Verified, SWE-bench
  experiments, SWE-agent, OpenHands, and the Aider polyglot leaderboard.
- **Every field carries `unverified_model_knowledge`.** Not a placeholder — the
  accurate state. These entries came from recollection and none has been
  checked against the artifact it describes.
- **Nothing is importable.** `sourceIsImportable` requires a licence verified
  from the primary source; it returns false for all six. `importPublicRuns`
  refuses with the reason.
- **The adapter is written and tested anyway.** The SWE-bench-experiments
  trajectory parser handles the real decisions — skip a run with no usage
  rather than import zero tokens; skip a run with no resolution flag rather
  than infer failure from omission; leave cache categories *absent*, not zero,
  because this scaffold does not report them. A gate in front of an unwritten
  adapter is a to-do list; a gate in front of a working one is a policy.
- **`VERIFICATION_STEPS`** lists eight exact URLs and what reading each
  establishes. Lifting the gate is a short, mechanical job.

The Aider leaderboard is registered specifically as the worked example of the
aggregate rule: it publishes cost and success as a mean over a suite, and
`availabilityYieldsPerTaskValue` rejects `aggregate_only`. It is *permanently*
blocked, not blocked pending verification — dividing a suite total by a task
count produces a number for every task and a measurement of none.

**If you want the verification done, say so and I will do it — it is one short
pass.**

> **Done on 2026-08-05.** All six were read against their primary artifacts.
> Three of the recollections recorded in this section turned out to be
> materially wrong, all in the direction of overstating what the sources
> publish. See `docs/review/2026-08-05-evidence-collection/report.md` §4.

---

## 5. Workstream D — normalization and offline calibration

### Five tiers, on a second axis

`evidenceClass` answers *was it measured*. It cannot answer *measured by whom,
running which agent*, and that second question decides how much a record may
move a forecast. So `evidenceTier` is a separate, optional field:
`local_same_agent`, `customer_measured`, `public_same_agent`,
`public_different_agent`, `synthetic_invariant`. The two axes must agree, and
the contract enforces it.

Optional, deliberately: records frozen before the field existed do not carry
it, and back-filling would assert a tier nobody assigned. **Absent means
unclassified, and the calibration dataset refuses an unclassified record**
rather than defaulting it to the most heavily weighted tier.

Weights: local 1.0, customer 0.7, public-same-agent 0.25,
public-different-agent 0.1, synthetic **0 and filtered out** — both, because a
weight is a number somebody can change and a filter is not.

### Why public runs cannot be mapped into `BenchmarkExecutionRecord`

You asked for that mapping and I want to be explicit about the deviation. A
benchmark record requires `forecast.generatedBeforeExecution: z.literal(true)`.
For a published run, ARCHITECT made no forecast beforehand; the only forecast
we could attach would be computed now, with the outcome on screen. The schema
has no way to spell that, correctly, and working around it would destroy the
guarantee the whole corpus rests on.

So public runs get a sibling type, `ExternalAgentRunRecord`, which reuses the
benchmark's vocabulary everywhere the vocabulary is about the same thing —
token categories, model ids, evidence tiers — and carries **provenance** where
the benchmark carries a forecast.

### Two kinds of evidence, kept apart

- A **correction** observation has both a predicted and an actual, and can say
  "the forecast was 1.6× high on this link". Only a run with a frozen
  ARCHITECT forecast in front of it can produce one.
- A **level** observation has an actual and no prediction. Every public run is
  one. It says where a quantity sits in the world; it is not evidence that our
  forecast of it is wrong, because there was no forecast.

`fitDriverCorrection` excludes level-only rows outright rather than
down-weighting them into the fit. A published SWE-agent trajectory cannot vote
on whether our estimator is biased — it cannot know. There is a test that
throws 50 public rows at a 7-row fit and asserts the factor is unmoved.

### The model

One multiplicative factor per driver:
`k = exp(weighted median of ln(actual/predicted))`. Median, not mean — one run
that looped moves a mean by more than the correction being fitted, and the
median is what `calibrateRepositoryContext` already uses in core. Log space,
because the forecast is a product of ratios and +2× / −2× must cancel.

Four drivers: active agent-hours, tokens per active agent-hour, retry
intensity, repository-context tokens per loop.

### Holdouts, and the leak they exist to prevent

Every split is **group-aware**. Two executions of an identical task on an
identical commit differ only by agent nondeterminism; fitting on run 1 and
scoring on run 2 measures how reproducible the agent is, scores excellently,
and means nothing.

The time split is the subtle one. A naive by-date split assigns each
*observation* by its own date, and repetitions of one task recorded either side
of the cutoff land on opposite sides — the exact leak, reintroduced by the
split that looks most rigorous. So a group is assigned by its **earliest**
observation and moves whole. There is a test for precisely this case.

`splitIsClean` re-checks the result rather than trusting the splitter, and
`leaked` is carried on the evaluation result, so a report generated from a
leaking split says so on its own face.

### What it produces today

Nothing, and it says why:

```
  benchmark records read:      1
  driver observations:         0
  Active agent-hours: NOT FITTED — 0 of 5 required observations.
                      Nothing was estimated and nothing was applied.

  No driver could be calibrated. This corpus holds no measured execution with
  both a frozen forecast and an outcome, so there is no predicted/actual pair
  for any driver, and no correction factor exists to apply, report or argue
  about.
```

`CalibrationExperiment.appliedToProduct` is the literal `false` as a **type**,
not a value somebody could set. There is no code path in this repository from a
fitted factor to a forecasting constant.

---

## 6. Acceptance

| Criterion | State |
|---|---|
| One command prepares, executes, measures, evaluates | `benchmark:run`, verified end-to-end in dry-run |
| Exact usage captured automatically when credentials exist | Admin Usage client, minute-aligned window, per-type tokens |
| Contaminated attribution windows rejected | Local partition; `contaminated` and `unknown` both refuse |
| Implementation and evaluation use separate sessions | Four mechanisms; `--resume` throws |
| Repeated runs preserved separately | One frozen record, one checkout, one file per repetition |
| Public sources documented with provenance and licensing | Six sources, eight verification steps, all gated shut |
| Imported data normalized, not treated as identical across agents | Five tiers, 10× weight gap, sibling record type |
| Offline calibration experiment and untouched holdout | Both exist; both report zero observations honestly |
| No forecasting constant or customer-visible range changed | `git diff` on core/pricing/apps is empty |
| No unsupported accuracy claim | Every rollup carries its own claim sentence |

---

## 7. The honest ledger

**One pre-existing test failure.** `packages/api` →
`planning.test.ts > calibration (predicted vs actual)` times out at 5s against
the local Postgres container. I reproduced it on the **unmodified tree** by
stashing every change in this pass, so it is not a regression from this work.
It is environmental — a DB-heavy test against a 5s ceiling on a slow local
container. I did not change the timeout, because raising a timeout to make a
red test green is not a fix and the test is not mine to touch this pass.
Everything else passes: core 503, contracts 56, evals 524, api 241/242,
integrations 47, ai 24, pricing 17, db 14, marketing 79.

**The public-data workstream is incomplete by choice**, and the incomplete part
is the network verification. See §4.

**Flag spellings are unverified.** The runner's argv is built from a table this
repository cannot check against an installed CLI. A wrong flag costs an
immediate non-zero exit, not a half-configured billable session — but read the
printed argv before the first live run.

**Turn count is not loop count.** Reported as secondary throughout, with the
mismatch in the text.

**Nothing has been measured yet.** `measuredEvidenceCount` is still 0. This
pass built the machine that would produce evidence; it did not produce any,
because producing any costs money and you told me not to spend it. When you
want the first live run, the command and its four gates are ready.
