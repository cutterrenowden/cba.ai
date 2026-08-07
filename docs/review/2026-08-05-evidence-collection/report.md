# Evidence collection: one refused benchmark, six verified sources

> **Superseded in part on 2026-08-06.** §2 of this report describes an Admin API
> key and a clean attribution window as prerequisites for a measurable run. They
> are no longer required: the runner now counts every model response it controls
> and labels the result `direct_api_response`. The exact command in §2 still
> works but exports three variables that are now optional. See
> `docs/review/2026-08-06-direct-measurement/report.md`. Everything else here —
> the six public-source findings, the cost-guard behaviour — stands.

Branch `accuracy/layer1-calibration`. Local only. Nothing pushed, merged or
deployed; no marketing or outreach file touched; no production or billing
setting altered.

**No paid benchmark ran.** The cost guard refused before anything was cloned or
spawned. **No forecasting constant, customer-facing range, or product output
changed** — `git diff` against `packages/core`, `packages/pricing` and `apps/`
is empty.

---

## 1. Pre-flight verification

| Check | Result |
|---|---|
| Current branch | `accuracy/layer1-calibration` |
| Working tree | clean (0 entries) at `f688d65` |
| Frozen record tracked by git | yes |
| Frozen record modified | no — `git status --porcelain` empty |
| Frozen in commit | `a84d4d5` |
| Runner default mode | `DRY_RUN` — confirmed by running with no flags |
| Production / marketing / outreach / push / merge / deploy | none attempted |

---

## 2. The paid benchmark was refused

### The nine pre-execution answers

**1. Pessimistic estimated cost: $9.34.** (optimistic $3.62, expected $5.59.)
Under the $10 ceiling — this gate would have passed.

**2. Billing mode that would be used: subscription.** No `ANTHROPIC_API_KEY` is
present, so Claude Code would bill subscription usage. The runner requires this
to be *declared* rather than discovered; a declaration of `api_credits` with no
key present is itself a refusal.

**3. Dedicated benchmark API key and usage-reporting credentials: absent.**

```
ANTHROPIC_API_KEY                = not set
ANTHROPIC_ADMIN_KEY              = not set
ANTHROPIC_ADMIN_API_KEY          = not set
ANTHROPIC_BENCHMARK_API_KEY_ID   = not set
ANTHROPIC_BENCHMARK_WORKSPACE_ID = not set
```

**4. Attribution window isolation: NOT ESTABLISHED, and cannot be.** With no
`ANTHROPIC_ADMIN_KEY` there is no provider-side token count at all, and with no
key id or workspace id there is no identity to partition the window on. Every
row in a time window would be indistinguishable from every other, so
`attributeUsage` returns `contamination: "unknown"` with:

> neither an API key id nor a workspace id was supplied, so no row in this
> window can be told from any other. A usage window covers an organisation over
> a date range, not a run; without an isolating identity the window is refused
> rather than assumed clean.

**5. Refuse if usage cannot be attributed cleanly** — this condition alone is
sufficient to stop the run, independently of the missing authorisation flags.

**6. Refuse if pessimistic cost exceeds $10** — $9.34, would have passed.

**7. Refuse if batch could exceed $12** — $9.34 for one run, would have passed.

**8. Auto-reload / billing settings** — untouched. The host interface exposes
one HTTP method and it is a GET; there is no code path that could POST a
settings change, and the suite asserts it.

**9. Subscription → API billing** — no silent switch occurred or could. The
guard refuses a mismatch between the declared mode and the environment in both
directions.

### Missing requirements

| Required | State |
|---|---|
| `RUN_PAID_BENCHMARKS=true` | **not set** |
| `MAX_COST_USD=10` | **not set** |
| `MAX_TOTAL_COST_USD=12` | **not set** |
| Confirmation (run id typed back) | **not supplied** |
| Clean attribution window | **impossible** — no admin key, no key/workspace id |

Per your instruction, I stopped after displaying the command and the missing
requirements. Three demonstrations, all free, none of which executed anything:

```
# A. default — confirms dry run is still the default
pnpm --filter @cba/evals run benchmark:run -- \
  --run=cba-ai-layer1--cba-globtoregexp-test-expansion--r1
→ MODE: DRY_RUN (nothing will be executed, called, or billed)

# B. --live with no ceilings — script-level refusal
… --live
→ a live run requires --max-cost-usd and --batch-max-cost-usd explicitly.
  The recommended values are 10 and 20; they are not applied for you,
  because a limit nobody typed is a limit nobody chose.

# C. --live with ceilings and confirmation — cost-guard refusal
… --live --max-cost-usd=10 --batch-max-cost-usd=12 \
  --billing=subscription --confirm=cba-ai-layer1--cba-globtoregexp-test-expansion--r1
→ REFUSED: 1 condition(s) for a live paid run were not met. Nothing was executed.
→ ABORTED: the cost guard refused the run; nothing was executed
```

`git status` confirms no clone happened and the frozen record is untouched.

### The exact command that would run it

```bash
export RUN_PAID_BENCHMARKS=true
export ANTHROPIC_API_KEY=…                    # dedicated benchmark key
export ANTHROPIC_ADMIN_KEY=…                  # Admin Usage API
export ANTHROPIC_BENCHMARK_API_KEY_ID=apikey_…   # the key's ID, not its secret
export ANTHROPIC_BENCHMARK_WORKSPACE_ID=wrk_…

pnpm --filter @cba/evals run benchmark:run -- \
  --run=cba-ai-layer1--cba-globtoregexp-test-expansion--r1 \
  --live \
  --max-cost-usd=10 \
  --batch-max-cost-usd=12 \
  --billing=api_credits \
  --confirm=cba-ai-layer1--cba-globtoregexp-test-expansion--r1
```

**A caution about that command.** With `ANTHROPIC_API_KEY` set, the run bills
**API credits**, not your Max subscription — that is the only configuration in
which the window can be isolated and attributed, because the Admin Usage API
reports on keys and workspaces. Running on the subscription is cheaper for you
and produces a record that cannot be measured. That trade is yours to make; the
runner will not make it silently in either direction.

---

## 3. Forecast versus actual

Nothing to compare. `benchmark:compare` over the store:

```
measured evidence: 0    not evidence: 1

Active agent-hours               comparable 0   median fold n/a   inside band 0/0
Tokens per active agent-hour     comparable 0   median fold n/a   inside band 0/0
Total tokens                     comparable 0   median fold n/a   inside band 0/0
Provider cost (USD)              comparable 0   median fold n/a   inside band 0/0
Elapsed duration (hours)         comparable 0   median fold n/a   inside band 0/0

No measured execution record exists in this corpus. No forecast-accuracy claim
may be made from it, at any sample size.
```

`measuredEvidenceCount` remains **0**. No acceptance command ran, no evaluator
session ran, no driver caused any error because no error was measured.

---

## 4. Public data: six sources verified, zero importable

Every source was read against its own licence file, dataset card, repository
listing or leaderboard page on 2026-08-05. No remembered licence information
was used.

| Source | Licence (read) | Data reuse | Per-task tokens | Trajectories | Verdict |
|---|---|---|---|---|---|
| SWE-bench | code MIT (2023 Jimenez et al.); **dataset declares none** | unestablished | absent | absent | reject |
| SWE-bench Verified | **none declared** on the card | unestablished | absent | absent | reject |
| SWE-bench experiments | **none at all** (API: `license: null`) | no | absent | **yes** | reject |
| SWE-agent | **MIT** (2024 Yang et al.) | yes | n/a | **none published** | reject |
| OpenHands | **MIT** (2025 contributors) | yes | n/a | **none published** | reject |
| Aider polyglot leaderboard | **none stated** | unestablished | **aggregate only** | absent | reject |

### Three of my six recollections were materially wrong

All three in the same direction — "there is more data here than there is". This
is what the gate existed for.

1. **SWE-bench experiments** was recorded as the highest-value source with token
   availability "unknown". It has **no licence at all** — the GitHub API returns
   `license: null` and no LICENSE file exists at the root — so nothing in it is
   redistributable. And its submission format (`all_preds.jsonl`,
   `metadata.yaml`, `README.md`, `trajs/`, `logs/`) mandates reasoning traces
   but **no per-task token, cost or timing field**. Even licensed, it would
   yield no token label.

2. **SWE-agent** was recorded as publishing per-task trajectories. Its
   `trajectories/` directory is a **placeholder**: a 291-byte README and an
   empty `demonstrations/`. The scaffold is MIT and permissively reusable; the
   repository publishes no runs.

3. **OpenHands** was recorded as possibly carrying a per-instance accumulated
   cost. Current `main` (v1.9.0) has **no `evaluation/` directory**, and the
   README describes a self-hosted agent control centre with no mention of
   SWE-bench or an evaluation harness. The verification URL now 404s — I kept
   the step with that finding attached, because a URL that stopped resolving is
   itself the answer.

### What the licence findings actually mean

The SWE-bench **code** is MIT. The SWE-bench **dataset** declares no licence —
not in the card's YAML, not in the API's `cardData`. A permissive licence on a
repository of code says nothing about data distributed separately from it, and
unestablished is not permissive. Same for SWE-bench Verified.

The Aider leaderboard is now verified as aggregate-only: one cost figure per
model across all 225 test cases (e.g. $29.08 for one entry), prompt and
completion tokens as totals, no per-task rows, no downloadable trajectories, no
licence stated. It stays **permanently** blocked on the aggregate rule.

### One code change this forced

`sourceIsImportable` was licence-only. SWE-agent and OpenHands are MIT,
verified, and permit reuse — so a licence-only predicate answered **yes** for
two sources that publish nothing, and would have sent an adapter looking for
data that does not exist. It is now defined as "no blockers", so licence *and*
per-task availability are both required and the predicate cannot drift from its
own explanation. There is a test asserting the two agree for every source.

**Zero records imported.** Public same-agent and different-agent remain
separate categories; nothing public touched any product forecast.

---

## 5. Final report

1. **Paid benchmark authorised?** No. Refused by the cost guard.
2. **Maximum authorised cost.** $0. No authorisation was granted, so no ceiling
   was ever applied. Had it been: $10 per run, $12 batch, against a $9.34
   pessimistic estimate.
3. **Actual benchmark cost.** $0.00. Nothing executed.
4. **Attribution window clean?** No — `unknown`, which the runner treats
   exactly as `contaminated`. No admin key, no key or workspace id, therefore no
   identity to partition on.
5. **One measured record produced?** No.
6. **`measuredEvidenceCount`.** 0, unchanged.
7. **Forecast versus actual.** Unavailable on every metric; nothing measured.
8. **Implementation and evaluator results.** Neither session ran.
9. **Public sources verified.** 6 of 6, against primary artifacts.
10. **Public records imported.** 0.
11. **Sources rejected and why.** All six. Two on undeclared dataset licence
    plus absent outcome fields (SWE-bench, SWE-bench Verified); one on no
    licence at all plus no per-task token field (SWE-bench experiments); two on
    content — permissively licensed, no runs published (SWE-agent, OpenHands);
    one permanently on the aggregate rule plus no stated licence (Aider).
12. **What remains manual.** Creating a dedicated Anthropic API key and
    workspace for the benchmark batch; obtaining an Admin API key; exporting
    both plus the key ID and workspace ID; deciding subscription versus API
    credits knowing that only the latter can be attributed; and typing the
    confirmation. Also: checking the printed argv against your installed
    `claude --help` before the first live run.
13. **Tests and builds.** evals 526 (up from 524), core 503, contracts 56,
    integrations 47, ai 24, pricing 17, db 14, marketing 79, api 241/242. All
    packages build clean. Typechecks clean.
14. **Files changed.** Four: `packages/contracts/src/public-agent-data.ts`,
    `packages/evals/src/public-data/sources.ts`,
    `packages/evals/src/public-data/public-data.test.ts`,
    `packages/evals/scripts/public-data-report.ts`. Plus this report. The frozen
    forecast record is byte-identical.
15. **Local commits created.** One.

### The one pre-existing failure

`packages/api` → `planning.test.ts > calibration (predicted vs actual)` times
out at 5s against the local Postgres container. Documented and reproduced on an
unmodified tree in the previous pass; unrelated to this work and untouched.

### The honest position

This pass collected **no** measurement evidence, because collecting it requires
credentials that do not exist on this machine and an authorisation you have not
given. That is the system working: it refused rather than running against a
window it could not attribute, and it refused rather than defaulting a ceiling
nobody typed.

What it did collect is **verified provenance for six public sources**, and the
finding there is worth stating plainly: half of my prior recollections about
those sources were wrong, all in the optimistic direction, and every one of
them would have entered a calibration corpus as fact if the gate had not been
there.
