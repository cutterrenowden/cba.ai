# Measuring the benchmark without an Admin API key

Branch `accuracy/layer1-calibration`. Local only. Nothing pushed, merged or
deployed.

**No paid benchmark ran and no paid API call was made.** Dry run is still the
default at every entry point. **No forecasting constant changed and no range was
widened** — `git diff` against `packages/core` and `packages/pricing` is empty.

---

## 1. The problem this pass solves

The Console account is an **Individual org**, so the Admin Keys page returns
*page not found* and `ANTHROPIC_ADMIN_KEY` cannot be provisioned at all.

Until now that was fatal to the whole exercise, not inconvenient. The only
defensible token source was the Admin Usage API, and `envelopeBlockers` refused
a measured outcome whenever the attribution window was anything but `clean`. No
Admin key → no window → no measurement, forever, on this account. A measurement
harness that can only measure on an Enterprise org would have measured nothing
here at any point.

## 2. What replaced it

`packages/evals/src/benchmark/auto/direct-usage.ts` — the harness counts its own
calls.

Every model response carries a `usage` block. The harness controls every session
that produces one, so it records **one ledger row per response**, each carrying
the run id it is charged to, the session that issued it, the role
(implementer/evaluator), the model, and the four token counts. Rows sum to
totals; totals are grouped by model; nothing is inferred from a time window.

The measurement source is labelled **`direct_api_response`** — a new value on
`BenchmarkMeasurementSourceSchema`, deliberately distinct from both existing
neighbours:

| Source | What it is | What it needs |
|---|---|---|
| `direct_api_response` | n rows, one per response, each attributable | nothing |
| `agent_telemetry` | the runtime's single end-of-session roll-up | nothing |
| `provider_usage_export` | what the org was billed in a time window | Admin key + key id + workspace id + a clean window |

`agent_telemetry` is *not* the same thing renamed. It is one number produced by
the thing being measured, with no way to check whether it covers every call. The
ledger decomposes, so it can be checked — which is the next section.

## 3. Why a self-count is not self-certification

Two questions have to be answered before a harness may believe its own
arithmetic, and both are answered mechanically.

**Did I see every call my sessions made?** The parser now keeps the per-response
rows and the runtime's roll-up **as separate numbers**, computed independently
of each other. If the roll-up is larger than the rows, calls happened that the
stream never surfaced:

> the implementer runtime's own roll-up is 1,371,000 tokens but only 971,000
> were captured across 3 response(s) — a shortfall of 400,000. Calls were made
> that this harness did not see, so it cannot claim to have measured them all.

That is a refusal, and the run produces an `unavailable` record. The opposite
direction — rows exceeding the roll-up — is *not* a refusal: the runtime nets
out calls it retried internally, a billed retry is part of what the task cost,
and the rows are taken with the discrepancy recorded as a note.

**Is every row actually mine?** Each row must name a session the harness itself
started. A row with a foreign session id, or with none, is excluded from the
totals **and** named in a refusal — never quietly counted, never quietly
dropped. The run id travels to each child through `CBA_BENCHMARK_RUN_ID` in the
environment (never argv, where the process table would show it), so association
is asserted before the calls happen rather than reconstructed afterwards.

`DirectUsageLedgerSchema` then enforces the arithmetic at the type level: rows
must sum to totals, totals to `byModel`, every row's `runId` must match the
ledger's, every row's `sessionId` must be one the ledger declares, and a ledger
that is not both complete and clean **must** carry a refusal.

## 4. The evaluator is counted too

The independent evaluator is a paid session the harness starts, so leaving it
out would have made "every controlled call is accounted for" false. It now runs
under `--output-format stream-json` for exactly that reason: the single-object
`json` form returns a roll-up with no per-response breakdown, which is the one
shape the completeness check cannot verify.

Its rows go in under the `evaluator` role and are kept **out** of `totals`:

- `totals` — the task's consumption. What the forecast is scored against.
- `harnessTotals` — every controlled call. What the batch ceiling is spent on.

The forecast predicts the cost of doing the work, not of checking it. Merging
them would have inflated every measured record by however much the checking
happened to cost.

## 5. What the Admin API is now

An optional cross-check. Concretely:

- With no Admin key, **no request is issued and no attribution window is
  written**. Recording a window with `contamination: "unknown"` for a query that
  never ran would state a finding about a check nobody performed.
- A **contaminated** window no longer blocks a run whose ledger is complete and
  clean. Somebody else's usage inside our time slice says nothing about the
  calls we made and counted. The window's verdict, its rejection reason and its
  number all stay on the record; it is simply not chosen.
- It **does** still block when it is the last source standing — a refused ledger
  *and* a refused window is nothing to measure from.

The strictness moved. It did not go.

Reconciliation is now three-way. Every figure it had goes on the record,
`relativeDifference` is the **widest pairwise** gap (an average would let one
agreeing pair conceal a disagreeing one), and the chosen source carries its
reason. Where only the ledger and the roll-up exist, the record says so
explicitly — they are the same runtime counting one session two ways, which
proves the capture has no gaps and is *not* provider-side corroboration.

## 6. Credentials, restated

| Variable | Status | Without it |
|---|---|---|
| `ANTHROPIC_API_KEY` | required **only** for `--billing=api_credits` | the run bills subscription usage, which must be declared. Measurement unaffected. |
| `ANTHROPIC_ADMIN_KEY` | optional | one usage source instead of two; record says `single_source` |
| `ANTHROPIC_BENCHMARK_API_KEY_ID` | optional | the provider-side window cannot be isolated — which now refuses the *window* |
| `ANTHROPIC_BENCHMARK_WORKSPACE_ID` | optional | same |

`benchmark:preflight` reports each as `set` or `missing` and never prints a
value. Its exit code follows the intended billing mode and nothing else:

```
pnpm --filter @cba/evals run benchmark:preflight                          # api_credits (default)
pnpm --filter @cba/evals run benchmark:preflight -- --billing=subscription # exits 0 with no credentials at all
```

## 7. Cost gates: unchanged in structure, one number lowered

Dry run remains the default everywhere. A live run still needs all four
conditions together — `RUN_PAID_BENCHMARKS=true`, an explicit per-run ceiling,
an explicit batch ceiling, and the run id typed back after the estimate exists.
There is still no `--yes`.

`DEFAULT_MAX_COST_PER_BATCH_USD` **was 20 and is now 12**, per instruction; the
per-run default stays 10. Neither is ever applied silently — a missing ceiling
is a refusal that names the recommended value.

One thing worth stating plainly: each run now starts **two** paid sessions, and
`harnessTotals` shows the batch what both cost. The $10 per-run ceiling is
checked against the frozen forecast's pessimistic figure for the *task*, so the
evaluator's session sits on top of it. On the one runnable task the pessimistic
task figure is $9.34, which leaves little headroom under $12 for a batch of one
plus its evaluation. That is a real constraint on batch size, not a defect —
raise the batch ceiling deliberately or run one task at a time.

## 8. Tests

`pnpm --filter @cba/evals test` — **602 passed**, 0 failed.
`pnpm --filter @cba/contracts test` — **56 passed**, 0 failed.
Every package typechecks.

New: `auto/direct-usage.test.ts`, 33 tests. The claim being earned is "every
model call is captured and the totals reconcile", and its two halves need
different kinds of proof:

- *Totals reconcile* is asserted directly — rows to totals, totals to `byModel`,
  the implementer's share to `actualTotalTokens` — and enforced again by the
  schema, which rejects tampered totals, a row charged to another run, a row
  naming an undeclared session, a row whose own types do not add up, and a
  ledger that dropped rows from its count.
- *Every call is captured* cannot be proven by counting rows, because the
  failure is a call that left no row. It is proven negatively: each way a call
  can go missing has a test showing the ledger **refuses** rather than reporting
  a plausible smaller number — hidden calls, a response with no usage, a foreign
  session id, no session id, a session that never identified itself, no
  implementing session, an empty capture, and a missing run id.

In the pipeline suite: a live run **with no admin credentials at all** now
produces a measured record, issues zero HTTP requests, writes no attribution
window, and labels the source `direct_api_response`; a contaminated window is
recorded and measured *past*; and a stream that hides calls is refused.

In `guarantees.test.ts`, asserted against the source itself: exactly two kinds
of model session exist and both stamp the run id and role; both ask for a
countable stream; the ledger is closed **after** the evaluator returns (so the
evaluator is in it) and before reconciliation; and `ControlledSessionCapture`
has no field a prompt, reply, or credential could reach.

## 9. Still true

`measuredEvidenceCount` is **0**. This pass removed the credential that made a
first measurement impossible on this account; it did not perform one. No
accuracy claim is supportable until a live run happens under the four gates.
