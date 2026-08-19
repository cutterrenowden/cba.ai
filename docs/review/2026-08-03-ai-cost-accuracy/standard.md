# AI-cost accuracy and usability standard (pass 4)

Authoritative spec for the three-layer AI-usage system. Implementation
agents work from this file. It supersedes nothing in
`docs/review/2026-08-02-planning-rescue-3/architecture.md` — it tightens
what Layer 1 must produce, what Layer 3 must independently check, and
what the customer is asked for.

## 0. The rule that motivates all of it

Arithmetic reconciliation is NOT forecast validation. Two separate
questions must both be answered, and answered separately:

- **A. Does the displayed price reconcile** with the token categories
  and the rates? (A multiplication check.)
- **B. Is the inferred token consumption itself defensible** for this
  project? (A scale check against an independent method.)

A system that only answers A can be confidently wrong by three orders
of magnitude — which is exactly the failure this rescue started from.
Never report A as if it settled B.

## 1. Layer 1 — structured workload inference, not a token guess

Layer 1 must NOT emit a final token total as a free estimate. It infers
measurable workload drivers, and Layer 2 derives tokens from them.

**Per project phase**, Layer 1 estimates low / expected / high for:

| Driver | Unit |
|---|---|
| AI-eligible work | effort-hours |
| Assigned agents | count |
| Concurrent agents | count |
| Active agent-hours per working day | hours |
| Project working days | days |
| Execution loops per agent-hour | loops |
| Fresh context per loop | tokens |
| Cached context per loop | tokens |
| Output tokens per loop | tokens |
| Reasoning tokens per loop | tokens (where billed) |
| Tool and test-output ingestion per loop | tokens |
| Retry / failed-attempt rate | multiplier |
| Debugging and review iterations | multiplier |
| Cache-hit rate | fraction |
| Model and provider mix | shares summing to 1 |

**Every inferred value carries provenance**, not just a number:

- `source` — what produced it
- `reason` — why this value for this project
- `range` — low / expected / high
- `origin` — one of `company_history` | `connected_telemetry` |
  `customer_input` | `benchmark`

A value with no origin is a defect. A benchmark value presented as
company history is a worse defect.

## 2. Layer 2 — deterministic calculation only

From Layer 1's structured output, compute deterministically: tokens by
category, provider or internal-compute cost, human review, supervision,
rework, per-phase cost, and total project cost. No judgment, no
estimation, no rounding that changes a total. Parts must reconcile to
totals exactly.

**Double-counting is a correctness bug.** Tool and test-output tokens
must be either (a) billed as their own category at the input rate, or
(b) already inside fresh/cached context — never both. Whichever holds,
it must be stated, tested, and visible in the reconciliation.

## 3. Layer 3 — independent validation of BOTH questions

Layer 3 validates the arithmetic AND the credibility of the scale, and
it must reach the second answer by a genuinely different route — not by
re-running Layer 1's formula.

Top-down methods to check against:

- agent-hours × historical tokens per agent-hour
- repository and backlog scale
- comparable completed projects
- execution strategy and concurrency
- duration
- retry behavior

On failure, route the correction: **Layer 1** for bad workload
assumptions, **Layer 2** for calculation errors. Bounded revision loop;
if it cannot converge, publish the widest supported range and say what
is unresolved. Never publish a number the validator rejected.

## 4. Accuracy-testing framework

Built on completed-project fixtures today, and on company telemetry
when a workspace has it. Tracks:

- median forecast error
- prediction-range coverage (how often actuals land inside low–high)
- systematic over- or under-estimation (signed bias)
- error by company
- error by project type
- error by execution strategy
- error by model / provider
- performance on unfamiliar projects

Reported honestly. Accuracy is not claimed because arithmetic
reconciles.

## 5. Adversarial tests (all must fail loudly)

million-vs-billion unit errors · missing retries · double-counted tool
tokens · wrong provider rates · unrealistic cache assumptions ·
one-call-per-task AI-heavy estimates · runaway-agent usage · tiny
projects with implausibly large estimates · large projects with
implausibly small estimates.

## 6. What the customer is asked for

Never ask a customer to estimate tokens, loops, cache rates, or
tool-call counts.

**Company level — the AI environment**: approved internal and external
tools, models and providers, pricing or billing connections, policies,
review requirements, concurrency limits, historical telemetry.

**Project level — one simple choice**:

- Use approved company AI tools
- Restrict AI further for this project
- Do not use AI for this project

Detailed workload assumptions live under an editable **advanced**
section, closed by default.

## 7. What the customer is told

Plain technical language for an engineering leader: how many agents,
operating intensity, project duration, expected token range, pricing
source, and the main factors driving uncertainty. No raw internal
vocabulary. No requirement to understand ARCHITECT's implementation.

## 8. Honesty ledger (must be maintained, not aspirational)

State explicitly, on the surface and in the docs: what is benchmark-based
today · what is calibrated from this company's history · what data is
still needed to improve accuracy. If the system cannot justify a
forecast, say so and correct the inference model — do not fabricate a
justification, and do not move a number merely because it looks small or
keep it merely because multiplication reproduces it.
