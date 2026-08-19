# Experiment 4 — Final preregistered analysis (2026-08-15)

Analysis per design.md §4–§5, run by `packages/evals/scripts/exp4-analysis.ts`
(deterministic, reads committed records only). Confirmatory dataset: exactly
`r1-valid`, `r2-valid-b`, `r3-valid` — each measured, each passing all 21
deterministic validity checks. Every deviation from the original plan is
recorded in §6 below, before conclusions.

## 1. Per-repetition implementation actuals (individually, uncut)

Per the owner's measurement directive, each repetition's realized
implementation behavior counts exactly as it occurred; no trimming, no
normalizing, no averaging away.

| repetition | task tokens | AI cost | active agent-hours | turns | median ctx/request | input composition (uncached / cache-create / cache-read / output) |
| --- | --- | --- | --- | --- | --- | --- |
| r1-valid | 391,917 | $0.4201 | 0.0246 | 8 | 47,437 | 16 / 56,434 / 328,204 / 7,263 |
| r2-valid-b | 352,985 | $0.4061 | 0.0230 | 9 | 51,152 | 3,500 / 55,306 / 287,452 / 6,727 |
| r3-valid | 533,380 | $0.4023 | 0.0306 | 12 | 53,247 | 20 / 29,569 / 494,321 / 9,470 |

Run-to-run variation is visible and real: r3-valid consumed 51% more tokens
and 33% more active hours than r2-valid-b to complete the identical frozen
task, at essentially identical cost. All three succeeded; none was trimmed or
replaced.

Forecast (expected): 2,334,151.68 tokens / $4.9695 / 4 agent-hours.

| repetition | tokens HIGH by | cost HIGH by | agent-hours HIGH by |
| --- | --- | --- | --- |
| r1-valid | 5.96x | 11.83x | 162.64x |
| r2-valid-b | 6.61x | 12.24x | 173.88x |
| r3-valid | 4.38x | 12.35x | 130.74x |

Every primary metric of every repetition fell OUTSIDE its preregistered
forecast band, always in the same direction (forecast HIGH). The harness's
log-space decomposition attributes the token error chiefly to the
active-agent-hours link (58.9–61.2% of magnitude per repetition), partially
offset by tokens-per-agent-hour running 26–30x above forecast.

## 2. H-map — the confirmatory hypothesis: **SUPPORTED**

Preregistered (design §4): R_ctx = measured-median input-side context per
implementer request / repository-mapping prediction; bands [0.5, 2]
SUPPORTED, outside FALSIFIED; n=3 median; boundaries to the middle band.

- Mapping prediction for express (21,478 LOC, scanned at the frozen pin,
  `repositoryContextPerLoop`): **41,077 tokens/request**.
- Measured per-repetition medians: 47,437 | 51,152 | 53,247.
- n=3 median: **51,152**.
- **R_ctx = 1.2453 — inside [0.5, 2]. The repository context mapping is
  SUPPORTED at a second size point** (first size point: cba-ai-layer1 at
  112,738 LOC vs express at 21,478 LOC). The context-calibration
  inversion path stays non-priority.
- Operationalization, disclosed: design §4's literal formula is
  "cachedRead + uncachedInput + tool per request". There is no "tool"
  token category among the four provider categories — tool results enter
  the input side as cache-creation tokens — so the script includes
  cacheCreation as the "+ tool" term. Robustness under stricter readings:
  without cacheCreation R_ctx = 1.1737; cachedRead-only R_ctx = 1.1127.
  The verdict is SUPPORTED under every reading; no definition choice
  flips it.

## 3. Cross-repository generalization (confirmatory reading): **SUPPORTS**

Preregistered (design §5): fit hours/burn median-log corrections on the
cba-ai-layer1 groups (9 eligible records; the two auth-5 governance-ineligible
runs excluded), score on the express group; calibrated median |log error| <
uncalibrated = supports.

| driver | fitted correction (cba) | uncalibrated median \|log err\| (express) | calibrated | reading |
| --- | --- | --- | --- | --- |
| active_agent_hours | x0.0096 | 5.0915 | 0.4507 | SUPPORTS |
| tokens_per_active_agent_hour | x22.2545 | 3.3072 | 0.2046 | SUPPORTS |

The reading is double-edged and stated plainly: corrections fitted on one
repository transfer to the other because the forecast's miscalibration is
SYSTEMATIC — cba-ai-layer1 executions also ran roughly two orders of
magnitude under the hours forecast. The error is a property of the
forecasting layer's hour/burn anchors, not of either repository. (The offline
calibration corpus reaches the same conclusion through its task/time
holdouts; production calibration remains deferred and gated exactly as
before — nothing here changes a production constant.)

## 4. Exploratory readings (labeled; no confirmatory weight)

- **C2-survival**: composition stays cache-dominant on the second
  repository/toolchain — cache-read is 83.0–94.4% of input-side tokens;
  uncached input stays ~flat and negligible (0.004–1.0%).
- **W3**: 8–12 turns/session (7–10 implementer API requests); median
  context/request 47–53k tokens against a 41k mapping; output per turn
  747–908 tokens.
- **Hours-anchor**: the 4h anchor overshoots express actuals by 131–174x.

## 5. Spend and validity accounting

| item | settled |
| --- | --- |
| smoke (auth-6-smoke) | $0.0632 |
| r1 attempts x3 (diagnostic/salvage, 2026-08-11..13) | $0.50 + $0.35 + $1.3605 |
| r1-valid (confirmatory rep 1) | $0.9893 |
| r2-valid (failed attempt, evaluator ceiling; permanently unavailable) | $0.9271 |
| r2-valid-b first launch (killed pre-agent; $0) | $0.0000 |
| r2-valid-b relaunch (confirmatory rep 2) | $0.9124 |
| r3-valid (confirmatory rep 3) | $1.1176 |
| **Experiment 4 aggregate (cap $10)** | **$6.2200** |

Global experiment ledger: **$18.0796 settled of $50**, zero open
reservations. Slots: 8 of 8 consumed, 0 remaining, per the owner's final
grant ("no further slot expansion after 8").

Validity: r1-valid, r2-valid-b, r3-valid each passed the full 21-check
deterministic gate (`benchmark:assess`), including acceptance (suite ≥1264
passing — actuals 1264/1267/1268 — lint clean, change surface exactly
`test/utils.js`), model pinning, single-source-per-response accounting, and
reconciliation choosing the direct per-response measurement. (Fit-set note:
the cba side has 11 measured records on disk of which 9 are eligible here —
the two auth-5 governance-ineligible runs are excluded by this analysis, and
globtoregexp r3 is contract-refused at store read by the pre-existing
duplicate-counting backstop, loudly; the store, not this analysis, removes
it.)

## 6. Deviations from the original plan (recorded before conclusions)

1. Three r1 attempts (2026-08-11..13) failed on infrastructure (shell-kill
   pipeline wedges; dot-directory acceptance storm) — preserved as
   diagnostic/salvage, never confirmatory. Repairs: exit-keyed node-host,
   detached file-redirect launcher, dotless checkout root, setup warmup.
   Slot grants 3 → 4 (replacement, 2026-08-11) and 4 → 5 (recovery,
   2026-08-13) accompanied these attempts, each owner-issued and recorded
   verbatim in auth-6.
2. Owner-authorized task-statement steering revision (2026-08-13,
   design-addendum-1): a paragraph was appended to the frozen task
   statement steering the agent to the scoped acceptance suite (the full
   `npm test` wedged both prior attempts), and the records were re-frozen.
   ALL THREE confirmatory repetitions ran under this revised statement, so
   it is a condition of the experiment, not a difference between
   repetitions.
3. CLI auto-update 2.1.229 → 2.1.232 forced a re-freeze; the confirmatory
   records were frozen 2026-08-14 at the real version with identical
   forecast (inputsDigest a3cd6bd0...).
4. Supersession ids (owner decisions): confirmatory dataset runs under
   r1-valid / r2-valid-b / r3-valid; all prior attempts preserved unchanged.
5. r2-valid ran but is permanently unavailable: its independent evaluator
   exited at the default 30-turn ceiling. Harness amendment (adversarially
   reviewed WITHIN-SCOPE before spend): evaluator ceiling fixed at 60 for
   r2-valid-b and r3-valid; evaluator streams now persisted on every exit.
   Comparability: the ceiling bounds the VERIFIER only; r1-valid's evaluator
   finished at 20 turns and never met its 30 bound, so its verdict could not
   have differed under 60. Implementation conditions identical across all
   three repetitions.
6. r2-valid-b's first launch was killed pre-agent by a console control event
   on the launcher's visible window ($0 spent; slot consumed; not
   experimental data). Hardening: hidden-window launch (ShowWindow=0).
7. Slot allowance: 5 → 6 → 7 → 8 by explicit owner grants, each recorded
   verbatim in auth-6; the final grant forbids any further expansion.
8. The r1 salvage execution remains attached to the retired r1 record;
   old r2/r3 freezes retired unexecuted. Only the three -valid records enter
   this analysis.

## 7. Honest limits

- n=3, one task, one repository pair, one agent/model version, same-agent
  tier (`local_same_agent`). The H-map verdict is one additional size point,
  not a law.
- The elapsed-duration band (predicted 24h wall-clock) measures a scheduling
  assumption, not agent behavior; its 784–1043x deviation is dominated by
  the same hours anchor.
- The evaluator ceiling differed between r1-valid (30) and the later two
  (60) — a verifier bound with no observed effect on any verdict.
- Loops-vs-turns remains a definitional gap (forecast 32 loops vs 8–12
  runtime turns) and is excluded from the primary chain, as preregistered.
