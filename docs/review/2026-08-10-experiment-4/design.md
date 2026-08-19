# Experiment 4: second repository — pre-registered design (grant auth-6)

Written BEFORE repository wiring, task authoring, freeze, or any paid
call. Owner grant (2026-08-10, recorded as auth-6 + auth-6-smoke in
`paid-run-authorizations.json`): second independent repository, ~2h task,
3 full repetitions + 1 smoke, HARD aggregate spend cap $10, existing
per-run ceilings ($10 implementation / $6 evaluator / $20 combined) and
quota guard; measurement-only — no production calibration or behavior
change from results. No other paid run is authorized.

## 1. The $10 aggregate cap, mechanically (pre-registered stop rule)

Cumulative SETTLED spend of this grant's four executions is capped at $10.
Before each paid call: refuse if settled-so-far ≥ $10. After each settle:
if (remaining planned executions × the LARGEST settled cost among this
grant's executions so far) > ($10 − settled-so-far), STOP the experiment
with "cannot complete within cap" and report — the pre-registered run
count is never reduced and no ceiling is quietly changed to squeeze runs
in. (Reference actuals: prior 2h rounds settled $0.87–1.28; smoke $0.04;
expected total ~$3–5.) The global ledger continues to book per-run worst
case ($16) against the $50 cap as always.

## 2. Repository selection rationale (owner item 1)

Requirements: genuinely independent codebase (not this monorepo), locally
cloneable and pinnable, toolchain the harness can run offline
(install + test + typecheck commands), a documented pure-function surface
supporting a ~2h task with COMMAND-CHECKABLE acceptance, and a size/class
that tests the context mapping at a DIFFERENT point (the mapping's slope
is unmeasured; cba-ai-layer1 is 112,738 LOC "medium" → mapped 66,983
tokens/loop context). Preferred: a small-class repository (≤25k LOC), so
the mapping predicts materially LESS context per request (~15–50k) — a
falsifiable difference. Candidate (to be confirmed by scan + free
verification before freeze): `expressjs/express` (small JS library, npm +
mocha, catalogued in repositories.ts, well-documented behaviours). The
authored task will be test-expansion-shaped (documented behaviours →
direct tests, mirroring experiment 1's task class) to hold task type
comparable with the largest existing group.

## 3. Metrics and acceptance (owner item 2)

Same measurement definitions as experiments 1–3 (audited COMPARISON
VALID): task tokens (four provider categories, implementer only), active
agent-hours (session wall-clock), runtime-reported cost
(internal_compute_rate), requests, tokens/request, output/request,
composition. Acceptance: deterministic command checks (suite passes;
test count ≥ pinned baseline + N behaviours; exactly the named file(s)
changed; clean lint/build where the repo provides it) + one
evaluator-only behaviours criterion — same rigor shape as experiments
1–3. The 21-check validity gate and transcript cross-verification apply
unchanged. The mocha reporter's count line must be parseable by
parseTestCount BEFORE freeze (free verification), or a pattern added with
a regression test.

## 4. Context-mapping hypothesis (owner item 3) — CONFIRMATORY

H-map: per-request input-side context (cachedRead + uncachedInput + tool
per request) tracks the repository mapping's prediction for the new
repository's measured LOC. Pre-registered bands on
R_ctx = measured-median-context-per-request / mapping-prediction:
- R_ctx in [0.5, 2]: mapping SUPPORTED at a second size point.
- R_ctx < 0.5 or > 2: mapping FALSIFIED at this point (direction
  recorded); the context-calibration inversion path
  (repo-signals.ts:402–474) becomes the priority wiring.
Bands partition (0, ∞); boundaries belong to the middle band; n=3 median;
no gray zones.

## 5. Confirmatory vs exploratory (owner item 4)

CONFIRMATORY: H-map above; plus repository-holdout execution — with a
second repository group, the calibration corpus's REPOSITORY holdout
axis still refuses (needs ≥3 distinct repositories); what CAN run: the
task holdout gains a fourth group, and cross-repository generalization is
assessed by fitting hours/burn corrections on cba-ai-layer1 groups and
scoring on the new repository's group (reported as holdout evidence
supports/undermines generalization; pre-registered reading: calibrated
median log error < uncalibrated = supports).
EXPLORATORY (labeled): C2-survival check (does composition stay
cache-dominant with ~flat uncached input on a different repo/toolchain);
W3-relevant readings (requests per session, tokens/request vs mapped
context, per-session volume); hours-anchor ratio on a second repository.
The exploratory scope may also use exp3 r2/r3 per the eligibility
machinery; confirmatory analyses may not.

## 6. Safety gates preserved (owner item 5)

The large-plan invariants, the sandbox, and all experiment-1–3 gates are
untouched by this experiment. No production constant, formula, or
validator changes. Repository wiring (clone/setup/test commands, scan
row, task, acceptance plan) is benchmark-harness code only, built free
and verified by dry run + unit tests before any spend, and pre-spend
review precedes the first paid call, as in experiments 2–3.

## 7. Execution order

(1) Wire + scan repository (free); (2) author task + acceptance + tests
(free); (3) update auth-6 scopeTaskIds to the real task id (commit); (4)
freeze 3 repetitions (free, commit); (5) independent pre-spend review
(free; REVISE-FIRST blocking items resolved before spend); (6) smoke run
(auth-6-smoke, ~$0.04); (7) rounds 1–3 sequential, gate + transcript
cross-check each; (8) analysis per §4–5, adversarial review, report,
STOP and return. Any deviation is recorded before analysis.
