# @cba/evals — planning-engine evaluation system

Versioned evaluation of the deterministic planning engine (`@cba/core`)
plus the end-to-end synthetic-Jira workflow harness (see below).
Runs with the workspace test suite: `pnpm --filter @cba/evals test`.

## What is evaluated, and how

| Suite | File | What it proves |
|---|---|---|
| Invariants | `src/invariants.test.ts` | Determinism (value-identical rerun), packet-order invariance, triplet ordering on every reported number, cost buckets summing to the total, schedule/DAG consistency, critical-path slack, policy gates re-derived from raw facts, Pareto dominance recomputed from scratch, named-pick argmins, AI-usage reconciliation/scale/cross-strategy ordering, phase partition/window/cost reconciliation, and (plan-engine-v5) AI agent-hours bounded by both the schedule's capacity and the AI-assigned effort plus phase-sequence honesty (a phase never depends on a later phase; a long multi-item plan with real completion gaps never renders as one phase), and (plan-engine-v7) capacity-wait consistency (a plan is reviewer-bound exactly when the engine's own counterfactual — the same schedule at 4x review capacity — takes a material share off it, no item averages a wait longer than the plan containing it, and per-item review attribution never contradicts the plan-level verdict) plus (plan-engine-v6) phase-parallel honesty (a phase claims to run alongside its predecessor only when it is not dependency-downstream of it and genuinely overlaps it) — over 12 hand-written dev cases and a 60-seed generated corpus. |
| Monotonicity | `src/monotonicity.test.ts` | Directional properties per surviving plan id: more effort/rates never cheaper or faster, more reviewer capacity never slower, AI price scales exactly the AI bucket, reduced scope never costs more, widening uncertainty moves no expected value, and (plan-engine-v5) a schedule stretched by halved reviewer capacity leaves a work-bound plan's AI tokens and AI cost unchanged. |
| Sensitivity | `src/sensitivity-flips.test.ts` | Every reported flip multiplier actually flips the recommendation when applied; every "no flip" is probe-complete; absorption-ceiling arithmetic (ratio + linearity in reviewer hours — the arithmetic the client's what-if clause displays). |
| Calibration (holdout) | `src/calibration-holdout.test.ts` | Estimator behavior on synthetic worlds with a train/holdout split: correction direction, clamping, abstention below the sample minimum, robustness margin, material improvement on biased worlds. |
| AI-cost accuracy | `src/ai-accuracy/` | Forecast-vs-actual error over completed-project fixtures: median error, signed bias, prediction-range coverage, and error by company / project type / execution strategy / model / provider / familiarity, each reported with its N and gated (headline at 3 recorded outcomes, coverage percentages at 20). Keeps the standard's two questions apart — arithmetic reconciliation and scale credibility are different metrics, and `unavailable` survives to the report. Includes the defect-injection regression: a 10x error in AI effort-hours must move every error metric by 10x AND leave every ratio-based scale check bit-identical. See `docs/review/2026-08-03-ai-cost-accuracy/accuracy-framework.md`. |
| Golden regression | `src/golden.test.ts` + `src/datasets/golden/` | Pinned per-case summaries; any number an engine change moves shows up as a reviewable JSON diff. Also pins the two customer-facing flags that carry no number of their own: each plan's `reviewerBound` / review-wait weeks and its per-phase `parallelWithPrevious` list. |
| Benchmark | `src/benchmark.test.ts` + `results/` | One headline-metrics JSON per run (`current.json`) gated against the committed `baseline.json`. |

## Dataset roles

- **Development cases** (`src/datasets/dev-cases.ts`) — 12 named synthetic
  scenarios, one per regime (deadline-bound, budget-bound, no-AI org,
  intern pod, security-heavy, contention, no-viable, degenerate inputs).
  Openly inspectable while developing.
- **Property corpus** (`src/generators.ts`) — seeded (seeds 1–60),
  reproducible generated inputs for coverage beyond the hand-written cases.
- **Calibration training vs holdout** (`src/calibration-holdout.test.ts`) —
  simulated outcome worlds; the calibrator sees only the training split
  and is scored on projects it never saw.
- **Completed-project fixtures** (`src/ai-accuracy/fixtures.ts`) — 10
  hand-authored synthetic completed projects (8 reference, 2 hold-out)
  over 3 fictional companies, each carrying project shape, execution
  strategy, model/provider, company, and an authored "actual" outcome.
  Hold-out fixtures use project shapes the reference set has never seen
  and never contribute evidence to any forecast.
- **Regression cases** (`src/datasets/golden/`) — current pinned outputs
  of every dev case. To update: delete the JSON, re-run, review the diff,
  commit deliberately. Never edit a golden file by hand to make a test pass.

## Honest labeling

**Every dataset in this package is synthetic.** The repository contains no
real historical delivery outcomes, so:

- The calibration evaluation validates the *estimator* (direction,
  clamping, robustness on simulated worlds). It is **not** evidence of
  real-world forecasting accuracy — that claim requires real logged
  outcomes via the product's Log-actuals flow, which do not yet exist.
- The invariant/monotonicity suites prove internal mathematical
  consistency, not that the cost model's constants match any real
  organization.
- The AI-cost accuracy framework scores forecasts against *authored*
  outcomes. It proves the metrics compute, group, gate, and move when a
  forecast is deliberately broken — and it **refuses to emit a headline
  accuracy claim at any sample size while the corpus contains no recorded
  outcome**. Its report opens with a banner saying so.
- The AI input-processing layer (`@cba/ai`) is exercised elsewhere with a
  mock provider; judging real LLM interpretation quality needs labeled
  real backlogs and is out of scope here. The architectural boundary the
  evals do protect: all decision-critical numbers are recomputed
  deterministically from structured inputs — nothing in these suites ever
  consults a model.

## Versioning

`DEV_CASES_VERSION` (datasets) and `evalVersion` (benchmark output) gate
comparability: bump them whenever a case is added or changed, and
regenerate goldens + baseline in the same commit.
`JIRA_FIXTURES_VERSION` (src/jira-workflow/authoring.ts) does the same
for the synthetic workspaces and is stamped into every run's provenance.
`AI_ACCURACY_FIXTURES_VERSION` (src/ai-accuracy/fixtures.ts) does the same
for the completed-project fixtures and is stamped into every accuracy
report.

## AI-cost accuracy report

Deterministic — no clock, no randomness, no network, no database. Two runs
on two machines produce byte-identical files, so the output is reviewable
as a diff.

```bash
pnpm --filter @cba/evals run ai:accuracy              # writes results/ai-accuracy/
pnpm --filter @cba/evals run ai:accuracy -- --stdout  # print the markdown
```

## Synthetic-Jira workflow harness

`src/jira-workflow/` holds 8 hand-authored, clearly-labeled synthetic
Jira workspaces (dev 4 / regression 2 / holdout 2 — holdout is only run
after a change is finalized, never tuned against). `scripts/` drives the
ACTUAL product pipeline (`@cba/api` against Postgres) from those
fixtures; nothing is mocked except Jira's HTTP transport (the production
client, pagination, and ADF mapping code still run) — which is also why
these runs prove nothing about live Jira Cloud authentication.

```bash
docker compose up -d postgres
export DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"

# Deterministic tracker path only (no model needed):
pnpm --filter @cba/evals run jira:run -- --sets=dev,regression --paths=jira

# Full run incl. the real-LLM backlogText path (normalizer + profiler)
# and N-times rerun consistency; REFUSES to run with the mock provider:
export ANTHROPIC_API_KEY=...   # never commit this
pnpm --filter @cba/evals run jira:run -- --sets=dev,regression --consistency=2

# Blind simulated reviews (VP Eng + EM + synthesis; real model required):
pnpm --filter @cba/evals run jira:evaluate -- --run=results/jira-workflow/<runId> --tag=cycleN

# Human-readable rollup:
pnpm --filter @cba/evals run jira:report -- --run=results/jira-workflow/<runId>
```

Each run directory carries per-workspace analyses, packets, exported
briefs, objective checks (`checks.json` vs `expectations.ts` — labels
the evaluator agents never see), service-level determinism diffs,
evaluator packets, LLM usage, and provenance (fixture/prompt/engine
versions, model id, git commit).

**Honest labeling, extended:** the simulated VP/EM reviewers are
directional product feedback, not customers or research participants;
objective expectations are stated only where fixtures make the answer
clear-cut, to avoid overfitting the fixtures to the implementation.
