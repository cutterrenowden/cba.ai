# Agent D — overnight execution: third-repository selection (item 8) + regime sentinel (item 11)

Owner offline; free work only. Candidate repositories were cloned READ-ONLY
under `%TEMP%\agentd-repos\` (nothing entered this repo's tree); no benchmark
run was launched; no API spend. All derived numbers reproduce from:

- `packages/evals/scripts/scratch-d/agent-d-loc-count.mjs` (LOC, calibrated)
- `packages/evals/scripts/scratch-d/agent-d-third-repo-divergence.mjs` (predicted divergences)
- `packages/evals/src/calibration/prototype/regime-sentinel.test.ts` (sentinel, 14 tests)

---

## Item 8 — third-repository selection

### 8.1 What the third repo must do

The consolidated report's E3: break the C2d/C6 tie (tokens LOGO 0.193 vs
0.195 — statistically tied) and C6's repo-blindness (LOREPO 0.511 ≈ null).
The corpus spans exactly two repo cells: express (21,478 LOC, single-package
JS/mocha) and cba-ai-layer1 (112,738 LOC at pin, 12-package TS monorepo /
vitest). The models disagree MOST where the mapping's context level departs
from the measured harness floor + budget:

- C2d inherits the production mapping LEVEL (context rises with log LOC from
  a 50k anchor);
- C6 floor+budget says context ≈ C0 (39,484, repo-invariant, geoSD 1.008x)
  + task budget B (15.5–32.9k), repo enters only through B's increment.

Harness reach check (`packages/evals/src/benchmark/auto/acceptance.ts`):
plans are hand-authored command lists (pnpm+vitest for cba, npm+mocha for
express — lines ~148/383) — any npm-ecosystem runner works if the reporter
output is count-parseable. Non-node ecosystems are out of reach; this bounds
the survey to JS/TS.

### 8.2 Candidates surveyed (6 measured, 1 rejected on metadata)

LOC counter calibrated against the express checkout: 21,659 counted vs
21,478 corpus (+0.8%).

| candidate | LOC (counted) | lockfile | install (cold) | suite determinism (run twice+) | scoped-run wall | axis cell |
| --- | --- | --- | --- | --- | --- | --- |
| **semver @ 6e05b76** (7.8.5) | **6,917** | none (mitigable, see below) | npm install ~1 min | full tap suite 3/3 identical, 10,471 ok-asserts, 100% coverage ENFORCED by the repo itself | full ~14 s; scoped subset.js ~4 s | **small / floor-crossing — unfilled** |
| iconv-lite | 11,657 | none | not run | not run (measured LOC only; redundant with semver's cell, weaker divergence) | — | small |
| dayjs | 19,844 | package-lock ✓ | 74 s | 771 pass / 2 fail — the SAME 2 both runs (`localizedFormat`, `dayOfYear` plugin tests; machine-TZ-sensitive, not flaky) | 23 s warm / 110 s cold | duplicate of express (21.5k) |
| date-fns @ a0a3922 | 108,997 | pnpm-lock ✓ (frozen ok, 27 s) | 27 s | pkgs/core: 3,166 pass / 46 fail, IDENTICAL both runs (TZ-sensitive on this box; prior scout recorded clean — env-pinning needed, e.g. `TZ=UTC`) | 8–17 s | cba-matched LOC, single package |
| vue-core (HEAD) | 159,235 | pnpm-lock ✓ (frozen ok, ~2 min) | ~2 min | scoped `packages/shared`: run1 COLD FLAKE (vitest worker start timeout, 2 files), runs 2–3 clean 60/60 in 1.7 s — the express-hbs cold-flake class; harness warmup step is the existing mitigation | 1.7 s warm | large monorepo (13+ pkgs) |
| eslint (HEAD) | 539,997 | **none** | ~3 min | scoped `tests/lib/rules/no-unused-vars.js`: 467/467 twice, identical | 3 s warm / 18 s cold | max-LOC single package |
| microsoft/TypeScript | ~1.5M+ | — | — | REJECTED on metadata: hereby/baseline test workflow runs tens of minutes and task authoring is baseline-update-shaped, unlike anything the harness parses | — | (extreme) |

Notes recorded, not hidden: express itself has no lockfile (overnight-repair
precedent: "install determinism holds TODAY only — re-verify at launch"), so
no-lockfile is a managed, precedented risk — the freeze can generate and pin
a lockfile (`npm install --package-lock-only` at pin) and setup can `npm ci`
against it. Repos WITH committed lockfiles still score higher on this gate.

### 8.3 Predicted divergence per candidate (the information-gain axis)

Standardized probe: 2h human-equivalent, 1 item, test-expansion, N_req = 11.
C2d = frozen-production forecast ÷ 5.16 (32 loops, division-verified);
C6 = 11 × (39,484 + B + 900) with B = 16,952 (express test-expansion median);
C6i = C6 with the mapping demoted to the increment (slope 0–11k/decade).
Full table: `agent-d-third-repo-divergence.mjs`. Key rows:

Power figures CORRECTED per E's overnight code review (see §8.6): the honest
3-run power includes the task-level exploration-budget variance (sd_ln 0.14 on
the plateau, effective n=1 across reps of one task) alongside the replicate
term (0.113/√3): power = signal/√(0.14² + 0.113²/3). The replicate-only
figures — the round-1 overstatement — are kept in parentheses for the record.

| candidate | mappedCtx | C2d tokens | C6 tokens | tokens \|ln div\| | ctx level (map/plateau) | first-request (map/floor) | 3-run power (honest / repl-only) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **semver 6,917** | **31,235** | 383,997 | 630,696 | **0.50** | **0.55x** | **0.79x** | **3.8σ** (9.1σ) |
| iconv-lite 11,657 | 35,769 | 415,485 | 630,696 | 0.42 | 0.63x | 0.91x | 3.0σ (7.0σ) |
| dayjs 19,844 | 40,390 | 447,580 | 630,696 | 0.34 | 0.72x | 1.02x | 2.2σ (5.1σ) |
| date-fns 108,997 | 55,185 | 550,347 | 630,696 | 0.14 | 0.98x | 1.40x | 0.1σ (0.3σ) |
| vue-core 159,235 | 70,995 | 660,157 | 630,696 | 0.05 | 1.26x | 1.80x | 1.5σ (C2d-vs-C6i 0.11) |
| eslint 539,997 | 69,085 | 646,890 | 630,696 | 0.03 | 1.22x | 1.75x | 1.3σ (C2d-vs-C6i 0.21) |

Three structural readings, all decided by the same run:

1. **semver is the floor-crossing cell.** The mapping predicts 31.2k
   context/request — BELOW the measured repo-invariant harness floor
   (39,243–40,064 in all 14 corpus runs). Under floor+budget that value is
   physically impossible. The DISCRIMINATING readout is median context per
   request against the plateau (0.55x predicted; **3.8σ at 3 repetitions**
   once the budget term is carried — see §8.6). First-request context (0.79x
   vs 1.00x) is a mechanical confirmation of the harness floor, NOT an
   independent test of C2d, whose mapping predicts a mid-session average
   rather than an opening context. Tokens add ~2σ per run (0.50/0.235
   replicate σ) with the same budget caveat.
2. **The large end is NOT where the tie breaks** — an under-appreciated
   result of computing instead of guessing: at eslint's 540k LOC, C2d and C6
   agree on TOTALS almost exactly (|ln| 0.03) because the mapping's log-slope
   times 1.12 nearly equals the budget model's flat prediction there. Large
   repos instead measure the INCREMENT SLOPE (C6-vs-C6i-max spans 0.11–0.21)
   — the second experiment, not the tie-breaker.
3. **The task-type ambiguity in B (1.15x between express- and cba-derived
   budgets) is smaller than every sub-12k-LOC divergence** — the small-cell
   verdict survives the model's own weakest assumption.

### 8.4 Adversarial review of my own selection

- **My initial "small" pick was wrong, and measurement caught it.** dayjs
  was slated as the ~7k-LOC probe; the calibrated counter puts it at 19,844
  — the SAME cell as express (first-request divergence 1.02x ≈ none). It was
  demoted for exactly the redundancy an adversary would have flagged. The
  slate was then re-derived from the divergence table, not from familiarity.
- **Selection bias that remains and cannot be fixed by this experiment:**
  every candidate is top-tier, well-tested OSS — the same cleanliness class
  as the whole corpus. A third clean repo cannot measure the messy-enterprise
  axis; that is E2's job (real backlog items), and pretending a third OSS
  repo covers it would be the round-1 mistake again.
- **semver-specific risks, stated:** (i) no committed lockfile — mitigation
  precedented (express) plus freeze-generated lockfile; (ii) a tiny repo may
  pull N_req below the measured support floor (N ∈ [7,18]) — the task below
  is scoped (multi-function surface, ≥6 acceptance criteria) to keep N
  in-support, and an out-of-support N is itself a domain-gate datum;
  (iii) plain CJS JavaScript — adds no new language axis (harness constraint
  caps this anyway); (iv) tap reporter — `parseTestCount` needs a TAP-format
  branch ("# pass NNN"), a small, testable harness addition, and tap's
  enforced 100%-coverage gate arrives free as a deterministic acceptance
  criterion.
- **Why not date-fns, the previously scouted fallback?** It remains the best
  MID-scale practicality candidate (frozen lockfile, fast suite), but it
  sits 0.3σ on the C2d/C6 axis — it discriminates the structural-multiplier
  question (cba-matched LOC without monorepo structure), not the tie. Worth
  keeping third in line behind vue-core.

### 8.5 Ranking and winner

1. **semver @ 6e05b7637396ac66522cff8731f07cfe0ef49a29 — WINNER** (3.8σ at
   3 runs, budget term included; floor-crossing cell; 14s deterministic
   suite). SCOPE (per E, binding): semver's 6,917 LOC sits BELOW C2d's
   validated 21k–113k range, so a C2d miss there impeaches the mapping's
   DOWNWARD EXTRAPOLATION regime — it does not demote C2d inside the range
   where round 3 recommended it. This probe rules on the small-end
   mechanism, not on a global model ranking.
2. vue-core — second probe (increment slope, monorepo cell, frozen lockfile;
   needs the warmup step for the cold flake).
3. date-fns @ a0a3922 — structural-multiplier probe (needs TZ pinning).
4. eslint — increment slope at max LOC; no lockfile, scoped-only acceptance.
5. iconv-lite — semver's cell, weaker; skip.
6. dayjs — axis duplicate; skip.

Frozen-task candidate for the winner (drafted, NOT run, NOT added to
tasks.ts): `./task-proposal-semver-subset.md`.

### 8.6 FIX (E code review, accepted): the 9.1σ headline over-counted

E's objection, verified: σ3 = (0.59/0.113)·√3 treats within-task replicate
noise as the ONLY uncertainty. The C6-side plateau prediction depends on the
task-level exploration budget B, and B's between-task spread — quantified by
this survey's own bracket check (express vs cba test-expansion budgets:
ln(64,883/56,436) = 0.140 on the plateau) — has effective n=1 across
repetitions of ONE task: rerunning the same frozen task three times does not
re-draw its budget. Variance decomposition at k = 3:

- replicate (median-context, within task): 0.113²/3 = 0.00426
- budget (task-level, systematic across reps): 0.14² = 0.01960 — 82% of the
  total variance; the term the round-1 figure omitted
- power = 0.59 / √0.02386 = **3.8σ** (round-1 figure: 9.1σ, replicate-only —
  retained in the table in parentheses as the record of the error)

Same correction applied to every row (iconv-lite 7.0→3.0σ, dayjs 5.1→2.2σ,
vue 3.5→1.5σ, eslint 3.1→1.3σ). The ranking is unchanged and semver still
wins the slate decisively; the margin over iconv-lite survives, and
iconv-lite remains rejected on redundancy and non-verification besides.
The scope correction in §8.5 (below-validated-range extrapolation test, not
a global C2d ranking) and the first-request demotion in §8.3 are part of the
same fix. Script updated: `agent-d-third-repo-divergence.mjs` now prints
both figures.

---

## Item 11 — regime sentinel prototype

`packages/evals/src/calibration/prototype/regime-sentinel.ts` (isolated
prototype dir; nothing imports it from production), tested by
`regime-sentinel.test.ts` — **14/14 passing, deterministic, ~10 ms**
(`npx vitest run src/calibration/prototype/regime-sentinel.test.ts`).

Design, in one paragraph: given one or more new measured observations plus
the corpus, it keys a reference by regime family (modelId exact + agent
major.minor: 2.1.226/2.1.232 pool as one family, as the phase did), prefers
a TASK-scoped reference when ≥3 corpus runs of the same frozen task exist
(the E5 rerun shape), computes per-metric log-ratio z-scores with the
reference log-sd FLOORED at 0.08 (within-group replicate spreads reach ~0.01;
unfloored they would flag noise), and rules `consistent | shifted |
insufficient` with actions `widen-uncertainty | reset-partial-pooling |
demand-new-calibration`. Metrics: N, tokens/request, median context/request,
output/turn, api-s/request, cache-read share (logit/odds), tool calls per
request, bash share, turns/request — plus acceptance success handled by
COUNTS (rule-of-three at n=14 = 0.214), never z-scores. Thresholds: hard
|z| ≥ 3, soft ≥ 2; one soft among ~9 metrics is family-wise noise (reported +
widen, not shifted); ≥2 soft or any hard = shifted; hard on a pooled-anchor
metric = reset-partial-pooling; cold start or ≥3 hard = demand-new-calibration.

Simulated regime changes (all deterministic, all passing):

| simulation | verdict | detail |
| --- | --- | --- |
| faithful rerun of changesurface (task-scoped) | consistent, no actions | every metric at reference median |
| 2x N drift (constant tokens/request, latency/request) | **shifted** | requests hard (z≈8 on floored task-scoped sd); widen + reset-partial-pooling; unmoved links stay quiet |
| composition flip (cache-read share 0.95→0.45, constant totals) | **shifted** | logit-odds hard; tokens/request quiet; reset-partial-pooling |
| latency 2x, ONE observation, regime scope | **consistent** | z≈1.7 < 2 — one run honestly cannot distinguish a doubled-latency regime from a slow task |
| latency 2x, FOUR concordant observations | **shifted** | z≈3.5 hard; widen + reset |
| agent 3.x or opus cold start | **insufficient** | coldStart=true; widen + demand-new-calibration; no silent borrowing |
| N-drift + latency + composition together | **shifted** | ≥3 hard → demand-new-calibration (broad break) |
| single acceptance failure | consistent | inside rule-of-three; bands widen anyway |
| 2 failures in batch of 3 | consistent + widen | soft signal, never a hard regime alarm alone |
| <3 in-regime reference rows / empty batch | insufficient | refuses to guess; mixed-regime batches throw |

Known limits (stated in-module): per-metric z against a 9-metric family has
~0.35 expected soft flags under the null (why one soft never shifts);
acceptance failure has non-regime causes (task authoring, environment) so it
is capped at soft; the sentinel consumes corpus-shaped rows and does not yet
read the benchmark store directly (wiring is a follow-up, deliberately out of
prototype scope).

## Spend and safety accounting

API spend: $0 (no benchmark run, no model call). Network: 6 public GitHub
clones + npm/pnpm installs, all under `%TEMP%\agentd-repos\`. This repo's
tree received only: the sentinel prototype + tests, three scratch-d scripts,
and these two docs. Production code untouched; tasks.ts untouched; no push.
