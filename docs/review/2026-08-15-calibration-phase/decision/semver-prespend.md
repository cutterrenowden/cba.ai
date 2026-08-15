# SEMVER PRE-SPEND PACKAGE — decision document (NO LAUNCH AUTHORIZED BY THIS FILE)

Prepared by Agent D on owner acceptance of the overnight survey. This
document assembles everything needed to authorize spend; it launches
nothing, freezes nothing in `tasks.ts`, and spends $0 itself. Every gate of
the benchmark cost-safety policy (owner authorization, preregistration,
spend cap, dry run) still applies before any run.

---

## 1. Frozen pin — re-verified

- Repository: `https://github.com/npm/node-semver`
- Pin: **`6e05b7637396ac66522cff8731f07cfe0ef49a29`** (v7.8.5)
- Re-verification (2026-08-15, read-only under `%TEMP%\agentd-repos\`):
  fresh full clone + `git checkout 6e05b76…` reproduces HEAD exactly, and
  the tree hash matches the original survey clone byte-for-byte:
  `HEAD^{tree} = 9b60d2f8e9fcfb506797bcd77d703541442c11b8` in both.
- Toolchain recorded: node v24.14.1, npm 11.11.0. Log node/npm versions
  again at launch (express-gate requirement).

## 2. Frozen task text — UNCHANGED from the proposal, with two stated completions

Source: `../overnight/task-proposal-semver-subset.md`. The statement and
criteria are carried over verbatim EXCEPT two items, both completions of
placeholders the proposal explicitly deferred to freeze-time, plus one
mitigation correction. No substantive scope change:

1. **Criterion 2's BASELINE is now measured:** the scoped suite
   `npx tap test/ranges/subset.js` reports **95 assertions** at the pin
   (twice, byte-identical). Criterion 2 therefore reads "at least **107**
   assertions" (95 + 12).
2. **Acceptance commands pinned to serial, count-keyed form** (defect found
   in verification, §3): the full parallel suite's raw TAP byte-stream is
   order- and numbering-nondeterministic, so acceptance must invoke
   `npx tap -j1` for the full-suite criterion and key on counts via
   `parseTestCount` (TAP branch: count `^ *ok` lines / read the plan), never
   on byte comparison. The scoped single-file command needs no `-j1`.
3. **Lockfile mitigation corrected** (defect in the proposal's mitigation):
   semver's committed `.npmrc` sets `package-lock=false` (template-oss), so
   plain `npm install --package-lock-only` will NOT emit a lockfile. The
   freeze must override: `npm install --package-lock-only --package-lock=true`
   (or `npm shrinkwrap`), store the generated lockfile in the frozen
   artifacts, and set up with `npm ci` against it.

### Task statement (final draft for the freeze)

> In the npm/node-semver repository, expand the test coverage of the range
> subset algorithm in `test/ranges/subset.js`. Add table-driven cases
> covering at least: (1) prerelease-versioned bounds on both sides with
> `includePrerelease` on and off; (2) `*`/empty-string ANY ranges against
> bounded ranges in both directions; (3) single-version equality ranges
> (`=x.y.z`) against overlapping and disjoint compound ranges; (4) ranges
> that differ only in operator inclusivity (`>` vs `>=`, `<` vs `<=`) at
> identical bounds. Do not modify any file other than `test/ranges/subset.js`.
> Use the scoped suite `npx tap test/ranges/subset.js` while working; the
> full `npm test` also runs lint and is not required during iteration.

### Acceptance criteria (final draft)

1. `npx tap test/ranges/subset.js` exits 0 at the final tree.
2. The scoped run reports at least **107** assertions passing (baseline 95
   at the pin + 12).
3. Coverage of `ranges/subset.js` remains 100% statements/branches/
   functions/lines in the scoped run.
4. `git diff --name-only 6e05b76…` lists exactly `test/ranges/subset.js`.
5. Full `npx tap -j1` (whole suite, no lint) exits 0 with at least 10,471
   assertions passing and zero `not ok` (baseline: 10,471 / 51 files / 0
   failures at the pin).
6. (evaluator-only) All four listed behaviour families appear as assertions
   in the diff — routed to the independent evaluator, as in the express
   sibling task.

Human-equivalent effort 2h; 1 backlog item; complexity simple;
`expectedChangeSurface: ["test/ranges/subset.js"]`.

## 3. Install/test determinism baseline (express-gate style), and its caveats

Evidence produced 2026-08-15 under `%TEMP%\agentd-repos\` (logs:
`verify-a-install.log`, `verify-b-install.log`, `verify-a-tap*.log`,
`verify-a-j1-*.log`, `verify-b-tap1.log`, `scoped-*.log`):

- **Install determinism TODAY:** two INDEPENDENT `npm install` runs in two
  fresh pinned clones resolved byte-identical dependency trees
  (path-normalized `npm ls --all --parseable` diff empty; sorted
  name@version set of every installed package.json identical). NO committed
  lockfile exists and `.npmrc` disables lockfile generation, so — exactly as
  the express gate recorded — **determinism holds today only** and MUST be
  re-verified at launch, with the freeze-generated lockfile (§2 item 3) as
  the pinning mechanism from then on.
- **Test determinism, full suite:** five runs (two parallel + two `-j1` in
  clone A, one parallel in clone B) all exit 0, all report **0 `not ok`**,
  **10,471 assertions**, **51 test files**, **100% coverage on every file**.
  After canonicalization (strip timings + ANSI + assertion indices, sort)
  all five outputs are **byte-identical**, with the sole cross-clone delta
  being the checkout directory name in the coverage table header.
  CAVEAT, stated plainly: the RAW TAP byte-stream is NOT run-stable — tap
  schedules files in parallel (block order varies) and `test/bin/semver.js`
  renumbers its assertions run-to-run even under `-j1`. Acceptance therefore
  keys on counts (§2 item 2), the same posture the express task takes with
  mocha's "N passing" line.
- **Test determinism, scoped file:** `npx tap test/ranges/subset.js` twice —
  byte-identical after timing/ANSI normalization ONLY (assertion order and
  indices included), 95 assertions, subset.js at 100%. The
  decision-carrying acceptance surface is fully deterministic.
- Timing: full suite ~14 s parallel (~40 s `-j1`); scoped ~4 s; install
  ~60 s cold. Well inside every harness timeout.

## 4. Expected spend and proposed ceilings

Observed corpus economics (14 runs, claude-sonnet-5 @ 2.1.x): implementation
$0.35–0.70 per run; evaluator $0.37–0.72; fully-settled per-repetition
totals in Experiment 4: $0.91–1.12. Predicted implementation for this task:
floor+budget model ~0.63M tokens ≈ $0.45–0.70; mapping-level extrapolation
~0.38M ≈ $0.30–0.45. The gap is what the run measures, under §5's scope
statement.

| item | expected | proposed ceiling |
| --- | --- | --- |
| smoke (auth-style, pre-run) | ~$0.06–0.10 | $0.15 |
| one repetition (implementation + evaluator) | ~$1.00–1.20 | **$2.50/run** (~2x worst observed settle) |
| **run-1-only total (expected path)** | **~$1.1–1.3** | **$2.65** |
| worst case (smoke + 3 repetitions) | ~$3.2–3.7 | **$7.65 (propose cap $8.00)** |

The $8.00 cap sits inside the cost-safety policy's $10 default per-agent-run
gate. An infrastructure-invalid run does not count as a repetition and does
NOT auto-respend: it stops and reports to the owner (Experiment-4 lesson).

## 5. Sequential design — preregistered decision rule (runs 2–3 conditional)

**SCOPE (E's selection review, binding — this replaces every earlier
"tie-breaker" framing):** no outcome of this experiment touches C2d inside
its validated 21k–113k range. The experiment tests exactly two things: the
mapping's BELOW-RANGE EXTRAPOLATION, and the floor+budget MECHANISM —
including, separately, its task-keyed budget component (Readout C). Verdicts
are worded against those claims only, never as a global candidate ranking.

Three readouts per run, roles fixed in advance (E's scoping is binding:
first-request context is a mechanical floor confirmation, NOT an independent
test of the mapping, which predicts a mid-session average):

**Readout A — mechanism confirmation (first-request input-side context, C₁):**
- Floor-consistent: C₁ ∈ **[36.7k, 42.6k]** (corpus floor 39,243–40,064,
  median 39,484, ×[0.93, 1.08] regime-drift margin).
- Mapping-level-consistent: C₁ ≤ **34.4k** (31,235 × 1.10).
- Otherwise: anomalous (recorded; triggers continuation, never termination).

**Readout B — the decision-carrying level test (median context/request, M):**
Central predictions: mapping level **31,235**; floor+budget plateau
**56,436** (C0 39,484 + test-expansion B 16,952). Single-run bands:
mapping 31,235 × exp(±2×0.113) = [24.9k, 39.2k]; plateau
56,436 × exp(±2×0.180) = [39.4k, 80.9k] (0.180 = √(0.113² replicate +
0.14² budget)). Decision boundaries:
- **M ≥ 42.0k** (geometric midpoint of the central predictions):
  floor+budget side.
- **M ≤ 39.2k**: mapping side (inside the mapping band's upper edge).
- **39.2k < M < 42.0k**: ambiguous.

**Readout C — budget decomposition (preregistered; E's selection-review
requirement): B̂ = M − C₁.** The floor+budget model's plateau is C0 + B with
B TASK-KEYED: the express test-expansion band is **[15.5k, 19.4k]** (median
16,952). Preregistered acceptance band with ±15% drift margin:
**B̂ ∈ [13.2k, 22.3k]**. Verdict wording, fixed in advance:
- M ≥ 42.0k AND B̂ in band → unqualified floor+budget result: floor
  mechanism AND task-keyed budget component both supported.
- M ≥ 42.0k AND **B̂ < 13.2k** (equivalently M in roughly [42.0k, 52.7k] at
  the corpus floor) → **QUALIFIED verdict, exact wording:** "The floor
  mechanism is supported and the mapping's below-range extrapolation is
  impeached; the task-keyed budget component of the floor+budget model is
  ALSO impeached — the measured budget falls below the express task-group
  band, so B is repo- or size-dependent and the budget table must be
  re-keyed before reuse." An M in [42k, ~50k] must NOT be scored as an
  unqualified floor+budget win.
- **B̂ > 22.3k** → the mirror-image qualified verdict: floor supported,
  budget above the task-keyed band, same re-keying consequence.
Readout C qualifies the VERDICT WORDING only; it never changes the §5
termination decision or the spend.

**Termination rule:**
- **Run 1 TERMINATES the experiment** iff Readout A is floor-consistent AND
  M ≥ 42.0k: floor+budget confirmed at this cell; the mapping's
  below-validated-range extrapolation is impeached; no further spend. This
  is the expected outcome (the floor is harness-mechanical; disjoint
  central predictions).
- **Runs 2–3 are REQUIRED only if** run 1 shows M ≤ 39.2k (a mapping-side
  result — surprising, would contradict the floor mechanics, and a
  surprise must be replicated, not believed), or M ambiguous, or Readout A
  anomalous, or the run fails a validity gate (the invalid run does not
  count; stop-and-report first).
- **Run 2:** if runs 1–2 fall in the same region → terminate at 2. Else
  **run 3**, and the median-of-3 M decides by the same boundaries. A
  median in the ambiguous gap → report "unresolved at this cell", stop.
  There is no fourth run under any outcome.

**Asymmetric termination error rates, stated (E's selection-review
requirement):**
- P(run-1 TERMINATING floor+budget verdict when the mapping level is in
  fact true) = P(M ≥ 42.0k | ln M ~ N(ln 31,235, 0.113)) = Φ(−2.62) ≈
  **0.4%** — the only path that can END the experiment with a wrong verdict.
- P(a mapping-side signal when floor+budget is in fact true) =
  P(M ≤ 39.2k | ln M ~ N(ln 56,436, 0.180)) = Φ(−2.03) ≈ **2.2%** — this
  path cannot produce a wrong verdict; it spends runs 2–3 replicating a
  surprise, so its cost is money (≤ the §4 worst case), not a false
  conclusion. The asymmetry is deliberate: verdict-safety is bought at the
  cheap end, spend-risk carried at the tolerable one.

**Runs actually required:** 1 in the expected case; 2–3 only on surprise or
ambiguity. This is deliberately NOT Experiment 4's 3-for-confirmatory
symmetry: that design estimated replicate variance for a measurement; this
is a model-discrimination probe between disjoint predictions, where one
concordant run already carries the verdict and extra confirmations of an
expected result would spend money to learn nothing. (The budget-variance
term that capped the median-context power at 3.8σ is a between-TASK term —
running the same task three times does not shrink it, which is precisely why
run 1 is usually sufficient and why symmetric repetition is not the
power-optimal spend here.)

**Preregistered hypothesis (H-floor):** measured first-request input-side
context on semver falls in the corpus floor band [36.7k, 42.6k], NOT at the
mapping's extrapolated 31.2k level, AND median context/request falls at or
above 42.0k. Falsification: C₁ ≤ 34.4k or M ≤ 39.2k sustained across the
sequential rule above. The budget readout B̂ (Readout C) is preregistered
alongside it and grades the floor+budget model's task-keyed component
independently of H-floor's own verdict.

## 6. What "floor-crossing" means — for the owner, in plain language

The production forecast assumes that how much code-context an agent re-reads
on every model call scales with the size of the codebase: a bigger
repository, a bigger per-call context, on a smooth curve anchored at 50k
tokens. semver's repository is small enough (6,917 lines) that this curve
predicts about 31k tokens per call. But every one of our 14 measured runs —
on two different repositories, one 5x larger than the other — shows the
agent's very FIRST call already carries about 39.5k tokens before it has
read any repository code at all: that is the fixed cost of the agent's own
harness (system prompt, tool definitions, task statement). The curve's
prediction for semver is BELOW this fixed cost — like forecasting a
delivery van's loaded weight below the weight of the empty van. The two
stories cannot both be right at this repository size, which is exactly why
one run here is so informative: the measurement lands either near 31k
(curve right, floor story wrong) or near/above 39.5k (floor right, curve's
small-repo extrapolation broken). Our own harness data says the van's empty
weight is real and invariant, so we expect the floor to win on run 1.

What this does and does not decide: it rules on the mapping's behaviour
OUTSIDE its validated range (21k–113k lines), where the round-3 evaluation
never endorsed it. If the floor wins, small-repository forecasts must be
built as "fixed harness cost plus a task-dependent reading budget," and the
current curve must not be extrapolated downward; the curve's standing INSIDE
its validated range is untouched. If the curve wins, the floor+budget model
loses its central mechanism and the chain redesign must be revisited — a
result worth three runs to confirm, which is what the sequential rule
provides for.

## 7. Launch-day checklist (all express-gate items, restated)

1. Fresh clone, checkout pin, verify `HEAD^{tree} = 9b60d2f8…`.
2. Generate + store lockfile (`--package-lock=true` override); `npm ci`;
   re-verify the installed name@version set against §3's recorded set.
3. Log node/npm versions; record agentVersion + modelId (regime key — feed
   the run through the regime sentinel against corpus-v2 after measurement).
4. Warmup command (`npx tap -j1`, never-fatal) before the counted run.
5. Smoke, then run 1; apply §5's rule before any further spend.
6. Dotless checkout root; detached launcher; orphan sweep (Exp-4 repairs).
