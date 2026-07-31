# Cost model: accounting basis and assumptions

How `@cba/core`'s plan cost engine (`packages/core/src/plan/cost.ts`)
prices an execution plan, and the assumptions behind the numbers the
product shows. Every scenario — engineer-led, AI-heavy, hybrid, intern,
contractor — is priced by the **same function over the same buckets**, so
comparisons are apples-to-apples by construction.

## Buckets (identical for every scenario)

| Bucket | Formula | Applies to |
|---|---|---|
| `labor` | consumed effort hours × the resource's fully-loaded hourly rate triplet (interns ×1.5 ramp), **plus AI orchestration: 0.15 human hours per AI-executed effort-hour priced at the plan's average human rate** | Every human assignment, and the human steering cost of every `ai_generation` assignment |
| `ai` | effort hours × token throughput (30k in / 15k out per effort-hour) × model $/1M × retry factor (1 / model reliability) | Every `ai_generation` assignment |
| `reviewer` / `qa` / `securityReview` | review-chain hours × the reviewing resource's rate | Every packet's review chain — the same chain rules regardless of who executed |
| `mentor` | mentorship hours/week × plan duration (weeks triplet) × mentor rate | Plans that staff interns |
| `coordination` | k·n(n−1)/2 × avg human rate × duration weeks (k = 0.05, n = Σ human quantities; AI agents excluded) | All humans on the plan |
| `rework` | rework probability × 30% × (the packet's human labor cost **including its orchestration share** + AI-share hours repriced at the human fix rate) | Every packet |

**Average human rate** (used for orchestration and coordination) is the
unweighted mean of the *expected* hourly rates across the plan's distinct
rated human resources — not quantity-weighted — applied as one scalar to
all three triplet components. If no human on the plan has a rate, the
orchestration average falls back to $90/h, while the coordination average
falls back to zero (unrated-labor plans get $0 coordination alongside their
"unpriced labor" warnings).

**Review floor for AI work.** The planner floors every AI-executed
packet's human review chain component-wise at {1, 2, 4} hours
(optimistic/expected/pessimistic), priced at the reviewing resource's own
rate. The cost engine carries a second, normally dormant backstop for
plans built outside the planner: if an AI-work packet still arrives with
under 2 expected review hours, the shortfall is added at the $90/h
fallback rate with a warning.

**Deferred work costs nothing.** Scope-cut plans name the packets they
defer (`deferredPacketIds`); deferred packets contribute no labor, AI,
review, or rework cost, and totals cover only in-scope work.

## The accounting principles

1. **Human time is priced at fully-loaded hourly rates whether or not the
   people are already on payroll** (opportunity-cost basis). An
   engineer-led plan is not "free because we already pay them"; the hours
   it consumes are hours unavailable to everything else. This applies
   identically to the human hours inside AI-heavy plans: orchestration,
   review, and rework.
2. **Review is priced by the same rules everywhere.** Review chains are
   attached per packet under one rule set, not tuned per scenario. Dollar
   amounts still differ between plans — AI-executed packets carry the
   review floor, so AI-heavy plans typically pay *more* review than
   engineer-led plans, never less.
3. **Rework is performed by humans, priced at human rates.** The
   AI-generated share of a packet is repriced at the packet's reviewer
   rate (fallback $90/h) when computing rework — never at token rates.
   The packet's orchestration cost sits inside its labor cost and is
   therefore part of the rework base too: redoing agent work includes
   re-steering the agent. Without this rule, AI-heavy plans would show
   near-zero rework cost while human plans pay full price.
4. **AI compute is token-metered.** Model reliability below 1.0 (default
   0.9 when unspecified) adds a retry factor to token spend — retries
   always *increase* AI cost. The human cost of unreliability is captured
   by rework and review, not tokens. When model pricing is unavailable,
   AI work is priced at a $4/effort-hour blended fallback and the
   analysis warns. Cached-token discounts are not modeled: at observed
   usage, token spend is under 1% of plan totals, so a cache discount
   moves totals by well under 1% — the simplification is disclosed on
   every AI-priced analysis.
5. **Rework probability** defaults to 0.15, can be set per work category
   (`reworkProbabilityByCategory`), and is overridden by
   `history.reworkRate` when provided. Logged outcomes feed the *effort
   correction* (and report cost bias) — they do not feed the rework
   probability. Every analysis labels which source applied.
6. **Effort corrections are approval-gated company parameters.** Logged
   outcomes produce *observed* bias statistics (median of ratios against
   the raw pre-correction baseline, deduped to the latest outcome per
   analysis). A correction becomes *proposable* only at ≥5 distinct
   comparable outcomes with directionally consistent ratios, and is
   *applied* to future analyses only after human approval — versioned,
   audited, and rollback-capable. Analyses stamp the parameter id +
   version they used; historical analyses are never re-corrected.

## Rounding

Each bucket triplet is rounded to cents component-wise; the stored total
is the sum of the already-rounded buckets. Customer-facing export tables
round rows to whole dollars and redistribute at most $1 per row so the
printed rows always sum exactly to the printed total.

## Audited example (synthetic pilot workspace, reconciled 2026-07-30)

Independently recomputed from documented formulas (reference
implementation, no engine code) and reconciled to within $0.01 per
bucket. `payments-platform` workspace, expected values:

| Bucket | engineer_only @0.7 (recommended) | ai_heavy @1.0 |
|---|---:|---:|
| labor | $84,656 | $32,479 (of which orchestration $18,751) |
| ai (tokens) | $0 | $297 |
| reviewer | $11,544 | $16,440 |
| coordination | $1,788 | $553 |
| rework | $3,556 | $7,422 |
| **total** | **$101,543** | **$57,192** |

The AI-heavy plan is cheaper but pays ~40% more review and ~2× the
rework, and carries $18.7k of human orchestration that token pricing
alone would hide. Those are the costs that make the comparison honest.
(Rows above are independently rounded to whole dollars for readability, so
they may drift $1 from the printed totals; the exact-sum guarantee applies
to the product's export tables, which redistribute rounding.)

## Known simplifications (documented, deliberate)

- **AI seat/subscription costs are not modeled** — only metered tokens.
  Orgs paying per-seat agent licenses should fold that into an
  `ai_agent` resource `hourlyCostUsd` (supported by the schema).
- **Token throughput per effort-hour (30k/15k) is an asserted constant**,
  reported as an assumption string on every analysis; it is not yet
  calibrated from usage data. Economically it is equivalent to the token
  price, so the `ai_model_price` sensitivity probe bounds it.
- **AI orchestration (0.15 human h per AI effort-hour) is an asserted
  constant** — configurable, labeled "not yet calibrated" on every
  AI-priced analysis, and probed 0.5×–2× by the `ai_orchestration`
  sensitivity driver so each analysis reports whether its recommendation
  survives the assumption being wrong by half or double.
- **Coordination k = 0.05 is an asserted constant** (Brooks'-law-shaped
  pairwise term), also reported as an assumption.
- **Triplet arithmetic is component-wise** (no correlation model); ranges
  are conservative. The `Triplet` interface reserves the slot for a
  Monte Carlo estimator.
