# The first five valid measurements: ARCHITECT's forecast against real agent executions

Branch `accuracy/layer1-calibration`. Local only; nothing pushed, merged or
deployed; no marketing or outreach file touched. **No ARCHITECT forecasting
constant, calibration parameter, or customer-facing range was changed by this
experiment.** Every number below that claims to be measured comes from a record
that passed a 21-check deterministic validity gate and was cross-verified
against the runtime's own session transcript to the token.

---

## 1. Experiment summary

**Question:** does ARCHITECT predict real agent execution accurately?

**Answer, for the one task measured (five valid repetitions):** no — and in a
specific, decomposable way. ARCHITECT overestimated total tokens **4.2x at the
median** (predicted 3,262,623; median actual 775,270), overestimated cost
**9.6x at the median** ($5.59 vs $0.585), and overestimated active agent-hours
**90x at the median** (4h vs 2.7 minutes). The error is not noise: all five
runs fell OUTSIDE the frozen forecast band on every primary metric, in the same
direction, with the same dominant driver. The log-space decomposition is
consistent across all five runs: **active agent-hours carries 58–63% of the
token error** (72–104x too high), partially offset by tokens-per-agent-hour
(14–22x too LOW — the model thinks agents burn ~816k tokens/hour; measured
11.3–17.6M/hour). Two large opposite errors partially cancel into the 3.3–6.5x
total-token error.

**No model change was made.** The repository's own calibration machinery
computed what the corrections would be, then refused every holdout — one task,
one repository, one day of observations cannot support a generalization test —
and the analysis below concludes the evidence defines the *next* experiment
rather than justifying changes now.

Scientific assessment: **inaccurate in identified dimensions, on the one task
measured** (see §12).

## 2. Initial state: what r2 was

r2 executed on 2026-08-08 and produced zero valid calibration evidence:

- frozen with lowercase tool identifiers (`read, edit, write, bash, grep,
  glob`) that the CLI's permission system does not recognise → every
  Edit/Write/Bash call refused → the executor never attempted the task;
- `pnpm install` mutated 787 tracked `.pnpm-store` files that then appeared as
  the agent's change surface;
- the 500-file cap in the acceptance schema THREW, erasing the session, usage
  and ledger three stages after the money was spent.

Preserved historically as: execution occurred **yes**; paid spend occurred
**yes** (~$0.57 estimated, ≤$2.07 bound, deduplicated from the session
transcript); valid benchmark measurement **no**; calibration eligible **no**.
Its record file is untouched except for `supersededBy`/`supersededReason`
markers; its recovered token count is marked never to be read as forecast
error.

## 3. Benchmark infrastructure repairs (all proven free before any spend)

1. **Setup baseline commit** — the checkout commits the post-install tree; the
   change surface, acceptance checks and evaluator diff are taken against it.
   Setup artifacts belong to setup by construction.
2. **Change-surface robustness** — >500 changed files now truncates with
   `change_surface_exceeded` + the real count instead of throwing.
3. **Pipeline salvage** — any post-session crash assembles a durable
   UNAVAILABLE record carrying the session and salvageable ledger.
4. **Permission denials as telemetry** — counted by tool name onto the session;
   the gate refuses a run whose *frozen* tools were denied (case-insensitive),
   while denials of never-granted tools are ordinary agent behaviour.
5. **Deterministic validity gate** — `assessCalibrationValidity`: 21 named
   checks, classed failures, fail-closed. Wired into the calibration
   observation path, so invalid records cannot feed a fit even if someone
   forgets to run the assessment command.
6. **Experiment budget in code** — `experiment-ledger.json`: worst-case
   reservations written to disk BEFORE any paid call, settled to actuals,
   unknown actuals stay booked at maximum; refusal happens in
   `reserveExperimentSpend`, outside any model's judgement. $50 ceiling.
7. **Tool identifiers proven, not assumed** — verified free against the CLI's
   own help/binary, then a $0.0354 two-session smoke test proved read, write
   and execute under the exact grants with zero denials.
8. **`.cmd` shim spawn** (from the first r3 launch attempt, $0): npm installs
   `pnpm`/`claude` as `.cmd` shims that `spawn(shell:false)` cannot start; the
   host resolves them to their real targets. `shell:true` was rejected — the
   prompt contains newlines/quotes and re-parsing would run a different task.
9. **Per-message accounting** (from r3): see §5.
10. **Post-review hardenings** — exit-code clamping between spend and salvage,
    600-char field-fit at assembly, served-model verification, subagent-usage
    refusal, output upper bound, empty-session refusal, batch run-counter wire.

## 4. Every paid execution

| Run | What happened | Valid round | Actual spend | Cumulative (new) |
|---|---|---|---|---|
| r2 (historical) | executor blocked by permissions; pipeline crash; no record | — | ~$0.57 (≤$2.07), separate | — |
| smoke-tools | 2 haiku sessions proving the grants; zero denials | — | $0.0354 | $0.04 |
| r3 | ran to completion under every ceiling; token total inflated 66% by per-content-block duplicate counting; record refused by contract; preserved | — | $0.8473 | $0.88 |
| r4 | VALID | **1** | $1.0475 | $1.93 |
| r5 | VALID | **2** | $1.0777 | $3.01 |
| r6 | VALID | **3** | $0.8516 | $3.86 |
| r7 | VALID | **4** | $0.9297 | $4.79 |
| r8 | VALID | **5** | $1.2782 | $6.07 |

`paidExecutionAttempts = 6` (r3–r8) plus the smoke test; `validMeasurementRounds = 5`;
`measuredEvidenceCount = 5`.

## 5. The r3 invalidation — what it taught

r3 completed the pipeline and produced a measured record whose token total was
**wrong by two thirds** (889,378 recorded vs 536,614 true). Two stream facts,
found by comparing the persisted ledger against the session transcript:

- the CLI emits one assistant event per CONTENT BLOCK, repeating the message's
  usage each time — counting events counts one API response several times;
- per-event `output_tokens` is a progressive snapshot; the final figure exists
  only in the result roll-up (which equals the sum of final per-message usage).

The fix: dedup by message id; completeness proven by an **exact input/cache
identity** against the roll-up (a missing or extra call breaks it by its own
size, in either direction); final output taken from the roll-up, flagged as
such; contract and gate both refuse duplicate message ids. The r3 file remains
on disk as history and is permanently refused by the tightened contract — the
strongest machine-readable invalidation available. An adversarial reviewer had
flagged this exact risk before the run; the arithmetic was verified to the
token afterwards (526,072 input/cache + 10,542 final output = 536,614).

## 6. The five valid rounds

Same frozen forecast on all five (`inputsDigest ddf20d08…`): 3,262,623 tokens
(2,389,424–4,768,396), $5.59 ($3.62–$9.34), 4 active agent-hours (2.17–8.64),
32 loops, 1 planned day. Same commit, statement, criteria, tools, model
(`claude-sonnet-5`, served and verified per response), agent 2.1.226.

| Round | Run | Task tokens | Turns | Active hours | Impl cost | Scope | Evaluator verdict |
|---|---|---|---|---|---|---|---|
| 1 | r4 | 690,906 | 12 | 0.0485 | $0.6558 | 0.8 | not completed (47 tests < 50) |
| 2 | r5 | 977,164 | 18 | 0.0556 | $0.6526 | 1.0 | completed |
| 3 | r6 | 502,466 | 10 | 0.0443 | $0.4800 | 0.8 | completed; deterministic test-count disagreed and the command won |
| 4 | r7 | 775,270 | 15 | 0.0386 | $0.5100 | 1.0 | completed |
| 5 | r8 | 804,769 | 13 | 0.0443 | $0.5900 | 0.8 | completed |

Every round: reconciliation `agree` at 0.00% (ledger = roll-up exactly), ledger
complete/clean, zero permission denials, exactly one changed file
(`packages/integrations/src/repository/extract.test.ts`), both sessions'
transcripts cross-verified externally to the token.

**Aggregate (n=5):** median 775,270 tokens; min–max 502,466–977,164 (spread
61% of median); completion rate 4/5; median implementation cost $0.585; median
duration 0.0443h (2.7 min). Token composition ~88% cache reads (r4: 24 uncached
input, 64,824 cache write, 610,820 cache read, 15,238 output).

## 7. Forecast performance (valid evidence only)

| Metric | Predicted | Median actual | Error at median | Direction | Interval coverage |
|---|---|---|---|---|---|
| Total tokens | 3,262,623 | 775,270 | 4.21x (APE 321%) | OVER | **0/5 inside** |
| Cost (USD) | 5.59 | 0.585 | 9.6x (APE 856%) | OVER | 0/5 inside (all below the optimistic bound) |
| Active agent-hours | 4 | 0.0443 | 90x (APE 8,930%) | OVER | 0/5 inside |
| Tokens per agent-hour | 815,656 | ~14.2M | 18x (APE 94%) | UNDER | no band forecast |
| Elapsed duration | 24h | 0.0443h | ~540x | OVER | 0/5 inside |
| Completion | (not forecast) | 4/5 completed, scope 0.8–1.0 | — | — | — |

**Why (the harness's own log-space decomposition, consistent on all 5 runs):**

- **Active agent-hours** is the dominant driver: 72–104x too high, carrying
  58–63% of the token error and 50–58% of the cost error on every run.
- **Tokens per agent-hour** pushes the other way: 14–22x too low.
- **USD per token** adds ~1.8–2.6x to the cost error only: the frozen $3/$15
  list-rate arithmetic ignores that ~88% of billed tokens are cache reads at
  ~a tenth of the input rate. This component is mechanical, not behavioural.
- The `loops` reading (32 forecast vs 10–18 turns) is definitional as much as
  predictive and is excluded from the primary chain by the harness itself.
- The 24h duration prediction derives from `plannedDurationDays=1` — a
  calendar-plan input, compared against agent wall-clock. Partly definitional;
  recorded, not counted as a pure model error.

## 8. Model changes

**None.** Proposed and DEFERRED/REJECTED (see the calibration analysis, §10):
the offline corrections implied by the medians (agent-hours ×0.011, burn
×21.55) are enormous, mutually canceling, derived from one task in one
repository on one day, and the repository's own holdout machinery refuses to
generalization-test them. Applying constants of that magnitude from this
evidence would be overfitting one fixture, precisely what the experiment rules
forbid. The pricing-composition observation (hypothesis C) is arithmetic
rather than behaviour and is the strongest candidate for a future change, but
it was not applied in this pass either — it alters customer-facing cost
arithmetic and deserves its own change with its own tests.

## 9. Independent post-experiment review

<!-- SPLICE:REVIEW -->

## 10. Calibration analysis (fresh context)

<!-- SPLICE:CALIBRATION -->

## 11. Regression and invariance protection

`@cba/evals` 684 tests and `@cba/contracts` 61 tests green at every commit;
all packages typecheck. The tightened accounting contract retroactively refuses
the r3 record (by design); the store reader excludes refused files loudly
without losing the rest; the committed index honestly reports the readable
corpus. No forecasting test, invariant, monotonicity or sensitivity suite was
touched.

## 12. Scientific assessment

**Inaccurate in identified dimensions, for the one task measured.** With n=5
repetitions of a single small test-expansion task in one repository:

- The direction and rough magnitude of the error are established beyond
  reasonable doubt for THIS task class: every run outside every primary band,
  same dominant driver five times.
- The DECOMPOSITION is the real finding: ARCHITECT's Layer-1 predicts
  human-scale working time (hours) and human-era burn rates (~816k
  tokens/hour); the measured agent works in minutes at ~14M tokens/hour, and
  the two errors partially cancel in the total. A model that is 4x over on
  tokens because it is 90x over on hours and 18x under on burn is not "4x
  conservative" — it is structurally miscalibrated in two opposing ways that
  happen to net out partially, and there is no reason to expect the
  cancellation to hold on larger tasks.
- What CANNOT be concluded from this corpus: whether these are small-task
  floor effects or general scale errors; whether the token overestimate holds
  for feature-sized work; anything about other repositories, task types, or
  models. One task cannot separate those hypotheses, which is why nothing was
  changed.

## 13. Next experiment

The binding uncertainty is now **task diversity, not repetition count**. The
next benchmark should freeze a materially larger task (a `backend_feature` or
`refactor` from the catalog) — ideally in a second repository — so that:
agent-hours error can be observed away from the minutes-scale floor; the
cancellation between hours and burn can be tested at scale; and the corpus
gains the ≥3 distinct groups the holdout machinery requires before ANY
correction can be responsibly fitted. The apparatus now supports this with no
further engineering: freeze, commit, run, gate.

## 14. Spending

- Experiment ceiling: **$50.00**, enforced in code (disk-persisted worst-case
  reservations before every paid call; every entry settled).
- New experiment spend: **$6.07** ($0.04 smoke + $0.85 r3 + $5.18 rounds 1–5).
- Historical r2 spend, reported separately, never charged to this budget:
  ~$0.57 (≤$2.07).
- Per-run ceilings ($10 implementation / $6 evaluator / $20 combined /
  max-live-runs 1) held on every run; largest actual run cost $1.28.

## 15. Repository state

- Branch `accuracy/layer1-calibration`; working tree clean at the closing
  commit; nothing pushed.
- This experiment's commits: `d63ee4d` (repairs), `c6265b6` (r3 freeze + r2
  supersession), `e69a811` (assess command), `f1b509c` (run counter),
  `4d291cc` (served-model check), `891adae` (review-driven evidence-loss
  fixes), `c85e4cb` (per-message accounting + r3 refusal), `bebf348`
  (consumption-side hardenings), `6224e09` (r4 freeze), `9c7be48`–`1a3b6dd`
  (rounds 1–5), plus this report.
- Records: r1 (superseded), r2 (superseded, executed, historical), r3
  (preserved, contract-refused), r4–r8 (measured, valid). Index reflects the
  readable corpus. `comparison.html` renders the five measured runs.
