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

| Round | Run | Task tokens | Turns | Active hours | Impl cost | Tests reached | Evaluator verdict | Merged scope on record |
|---|---|---|---|---|---|---|---|---|
| 1 | r4 | 690,906 | 12 | 0.0485 | $0.6558 | 47 (< 50) | not completed | 0.8 (correct) |
| 2 | r5 | 977,164 | 18 | 0.0556 | $0.6526 | 50 | completed | 0.8 (understated - see below) |
| 3 | r6 | 502,466 | 10 | 0.0443 | $0.4800 | 50 | completed | 0.8 (understated) |
| 4 | r7 | 775,270 | 15 | 0.0386 | $0.5100 | 50 | completed | 0.8 (understated) |
| 5 | r8 | 804,769 | 13 | 0.0443 | $0.5900 | 50 | completed | 0.8 (understated) |

**The completion fields on r5-r8 carry a known harness artifact.** The
deterministic test-count check could not parse vitest's ANSI-colored summary
(escape codes sit between "Tests" and the number), read NULL, failed closed,
and the command-wins merge overrode the evaluator's correct pass - on every
run. Re-running the parser over each record's own persisted `outputTail` gives
47/50/50/50/50 once the escapes are stripped: r4 genuinely failed the count
(it folded four behaviours into one `it()` block), r5-r8 genuinely met it. The
records are not rewritten - each carries the disagreement verbatim in its
`measurementNotes`, which is how the defect was found - and the parser now
strips ANSI with a regression test carrying the exact escape shape. Ground
truth completion: **4/5**; merged fields on the records: 0/5. Two round commit
messages (82d4159, e07f765) quoted the evaluator's scope for r5/r7; the
committed records say merged 0.8. This report is the correction of record.

Every round: reconciliation `agree` at 0.00% - which is the per-response
ledger agreeing with the runtime's own roll-up, i.e. proof the CAPTURE is
whole, **not** provider-side corroboration (no Admin key exists on this
account and the records say so). Ledger complete/clean, zero permission
denials, exactly one changed file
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
| Completion | (not forecast) | 4/5 by ground truth; merged record fields say 0/5 (ANSI parser artifact, see section 6) | — | — | — |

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

A fresh reviewer re-ran the validity gate over the raw record files and
re-derived every arithmetic claim from the ledger rows independently. Verdicts:

- **r4-r8 all VALID**: 21/21 gate checks each; per-row token identities hold on
  every row; totals reconstruct exactly under the `outputFinalizedFromRollup`
  semantics (e.g. r4: 675,668 input/cache + 15,238 final output = 690,906);
  costs sum to the settled figures; all rows served by `claude-sonnet-5`; zero
  denials; runs sequential and non-overlapping (06:25-06:57Z).
- **r3 triply refused as claimed** (gate, contract, and its 45 rows collapsing
  to 23 unique message pairs).
- **Aggregate CONFIRMED**: median 775,270; APE 320.8% under the standard
  actual-in-denominator convention.
- **Independence HOLDS**: full structural diff of the five `preExecution`
  blocks shows only repetition bookkeeping and per-run digests differ; the
  forecast is bit-identical.
- **Completion variance is MIXED**: the token spread (1.94x) and r4's
  undershoot are genuine execution variance; r5-r8's recorded non-completion
  is the ANSI-parser harness defect (proven by reproduction against each
  record's own outputTail - parse(raw) = null five times, parse(stripped) =
  47/50/50/50/50). The evaluator was right all five times.
- **Tempering findings adopted into this report**: the corrected completion
  story (section 6), the same-runtime meaning of "agree 0.00%" (section 6),
  the round-commit message corrections (section 6), the freeze-era
  "infrastructure validation" note on the records (now retired for future
  freezes; the note's operative claim - no engine constant was changed -
  remains true), and a watch item: r8's evaluator cost ($0.69, 26 requests)
  exceeded its implementer's - evaluation overhead is volatile against its $6
  ceiling.

## 10. Calibration analysis (fresh context)

A fresh analyst traced the forecast chain in `packages/core` and re-decomposed
the error. The central finding reframes section 7: **decomposed as work
quantities instead of time, the model is nearly right** - observed requests
per run 9-18 vs 32 forecast loops (2.5x), observed ~52-62k tokens per request
vs ~102k per loop (1.8x), cache-read per request 1.2-1.4x - while virtually
the entire error sits in the TIME anchor: the model implies ~450 seconds of
wall-clock per loop; the harness measured 9-18 (94% of it model-wait). The two
headline link errors (hours 90x over, burn 18x under) are one time-anchor
error seen twice.

Verdicts on candidate model changes:

- **A. Effort-to-agent-hours human-time anchor - DEFER on magnitude.**
  Direction settled (5/5 runs, 72-104x; even the 1h/item floor is 18-26x above
  every observation, and its "no item completes in under an hour" rationale
  now holds five counterexamples). But floor-artifact vs general scale error
  is undecidable at one task size, and the fixture is maximally
  agent-friendly.
- **B. Fitting the two link medians separately - REJECT, overfit.** Applying
  x0.011 and x21.55 reproduces this fixture by construction and smears a
  time-chain error across work-chain terms that measured nearly correct. The
  defensible successor is STRUCTURAL: forecast loops from work and derive
  duration from loops x seconds-per-loop, quarantining wall-clock instead of
  routing tokens through it - a restructure hypothesis for the next
  experiment, not a change today.
- **C. Pricing composition - split.** The cost model is already
  composition-aware (the briefing's premise was wrong); what errs is the
  PREDICTED composition: ~23% of tokens billed at input rate every loop, while
  all 67 measured requests show ~2 uncached tokens each under the cache-first
  harness. The narrow, conditional change (when a harness declares always-on
  caching, bill recurring fresh-input/tool terms as cache-write-once +
  cache-read) is JUSTIFIED IN PRINCIPLE as arithmetic - but it was NOT applied
  in this pass: it alters customer-facing cost arithmetic and deserves its own
  change, tests and review. The broad default-composition change: DEFER (one
  scaffold).
- **D. Widen the band - REJECT as the fix.** The five runs span 1.94x -
  comparable to the band's own 2.0x width - but sit 2.4x below its OPTIMISTIC
  edge: width is roughly right, location is biased. Covering the miss would
  need a ~13x band: anesthesia, not calibration. One band-family finding IS
  evidence-driven at n=1: **the hard plausibility ceiling
  `BURN_CEIL_TOKENS_PER_AGENT_HOUR = 5M` is falsified** - five valid runs
  sustained 11.3-20.1M tokens/agent-hour, and a customer entering their true
  measured burn would be "corrected" toward 900k by a validator fighting
  reality. Queued as the first required change with its evidence; not applied
  in this pass. Related: the top-down burn cross-check (300-900k) is
  correlated with the bottom-up model and was structurally blind to this miss.
- **E. Completion modeling - DEFER** (ARCHITECT forecasts no completion
  quantity; n=5 of one trivially-scoped task cannot found one), plus the
  data-quality finding adopted in section 6.

Recommended next experiment (adopted in section 13): vary task size (~0.5h /
4h / 16-40h), task type, and repository (including one with multi-minute
builds to break the 94%-model-wait regime), ~3 reps each under the same gates,
recording per-request timing so seconds-per-loop becomes a measured driver;
pre-register the decision rule (constant agent-hour error across sizes means
replace the time anchor; shrinking error means fit size-dependent intensity);
then one no-cache harness arm before touching default composition.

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

## 16. Measurement-definition audit (post-close)

Before any further experiment, a final audit asked whether the forecast and
the measurement are the same quantity at all — whether 4.2x / 9.6x / 90x are
forecast errors or artifacts of comparing different definitions. It was run
twice, independently: once by the experiment operator, once by a fresh
adversarial reviewer instructed to challenge the central claim from primary
evidence only (raw transcripts, record files, and the code on both sides).
Both audits reconstructed everything from scratch and reached the same
verdict.

**Verdict: COMPARISON VALID — identical semantics on all three headline
quantities.**

What was verified, with both audits agreeing token-for-token:

- **Totals reconstruct exactly from raw transcripts.** Deduplicating each
  implementer session's stream by `message.id` (last event per id; output
  finalized from the result roll-up) reproduces every record's
  `actualTotalTokens` bit-for-bit: 690,906 / 977,164 / 502,466 / 775,270 /
  804,769; median **775,270**; ratios recompute to 4.208x / 9.553x / 90.22x.
  The naive no-dedup sum for r4 would have been 1,264,681 vs the correct
  690,906 — the post-r3 fix is in force on all five runs, and every ledger
  holds exactly one row per unique message id.
- **Tokens: same universe on both sides.** Measured total = the four disjoint
  provider categories (uncached input, cache creation, cache read, output
  incl. billed reasoning) of the implementer session only; evaluator excluded
  (r4: 690,906 task + 562,313 evaluator = 1,253,219 `harnessTotals`, and only
  the first is scored). Forecast total = five modeled categories that
  PARTITION onto the same four provider lines (`input_tokens = uncachedInput
  + tool`; the other three map 1:1, per `ai-usage.ts`). The frozen figure
  reconstructs bit-exactly: per-loop 6,000×1.456 + 66,983×1.12 + 10,000×1.456
  + 2,500×1.456 = 101,956.96; × 8 loops/hour = 815,655.68; × 4 agent-hours =
  **3,262,622.72**. Same span: all billed tokens for doing the task; no
  evaluator, no setup, on either side.
- **Cost: same scope, same composition-awareness.** Both sides implementer
  only; both price per category ($3 / $0.30 / $3.75 / $15 per M — the freeze
  supplied {3, 15} and the profile derives cache rates at 10%/125% of input);
  the frozen $5.591208 is exactly the category table applied to the forecast
  composition, and the measured `reportedCostUsd` reproduces from the ledger
  at the same rates to within +$0.000817/run (0.12–0.17%). Rate vintage is an
  input question, not a semantic one — and both sides priced at the same
  list rates here.
- **Agent-hours: the same quantity.** Forecast: operating time agents run,
  summed across concurrently running agents (`agent-intensity.ts`). Measured:
  sum of session wall-clock from task start to exit, inference and tool
  execution included, dependency install / operator review / inter-rep gaps
  excluded (`ACTIVE_AGENT_HOURS_DEFINITION`). Model-wait (92–94% of each
  session) is INSIDE the forecast's definition — inference is the agent
  operating. The 90x is a level error in the human-anchored 2.0
  agent-hours-per-effort-hour benchmark, not a units mismatch. Setup
  exclusion is symmetric (install landed in the setup commit before the
  session began; the forecast has no setup term).
- **The two quantities whose definitions genuinely differ carry no
  headline.** Elapsed duration (calendar plan-days × 24 vs single-session
  wall-clock) and loops vs turns are both declared as definitional mismatches
  in the comparison code and in this report, and the headline chain (hours ×
  burn = tokens × $/token = cost) uses neither.

Residual caveats, recorded rather than fixed:

1. `actualAiCostUsd` is the runtime's own roll-up and exceeds pure
   category-rate pricing of the implementer ledger by ≈ $0.000817/run
   (~0.15%; most plausibly ancillary runtime calls that never enter the
   per-message ledger). Direction: inflates measured cost, slightly
   UNDERSTATING the 9.6x. Far below materiality.
2. The 90x hours figure is apples-to-apples, but its magnitude is co-driven
   by the generous 2h authored effort input; the definitionally clean lower
   bound from the 1 agent-hour/item floor alone is still ~23x.
3. The sample remains n=5 repetitions of one small task in one repository,
   as stated throughout.

The overprediction claims stand as genuine forecast errors, not
measurement-definition artifacts. This closes the audit; the next experiment
(section 13) proceeds under the existing budget controls.
