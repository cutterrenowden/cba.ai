# Cost model: accounting basis and assumptions

How `@cba/core`'s plan cost engine (`packages/core/src/plan/cost.ts`)
prices an execution plan, and the assumptions behind the numbers the
product shows. Every scenario — engineer-led, AI-heavy, hybrid, intern,
contractor — is priced by the **same function over the same buckets**, so
comparisons are apples-to-apples by construction.

## Buckets (identical for every scenario)

| Bucket | Formula | Applies to |
|---|---|---|
| `labor` | consumed effort hours × the resource's fully-loaded hourly rate triplet (interns ×1.5 ramp) | Every human assignment: employees, contractors, interns |
| `ai` | effort hours × token throughput (30k in / 15k out per effort-hour) × model $/1M × retry factor (1 / model reliability) | Every `ai_generation` assignment |
| `reviewer` / `qa` / `securityReview` | review-chain hours × the reviewing resource's rate (floored at the AI-review policy minimum) | Every packet's review chain — the same chain shape regardless of who executed |
| `mentor` | mentorship hours/week × duration × mentor rate | Plans that staff interns |
| `coordination` | k·n(n−1)/2 × avg human rate × weeks (k = 0.05, n = human heads) | All humans on the plan |
| `rework` | rework probability × 30% × (human labor cost + **AI-share hours repriced at the human fix rate**) | Every packet |

## The accounting principles

1. **Human time is priced at fully-loaded hourly rates whether or not the
   people are already on payroll** (opportunity-cost basis). An
   engineer-led plan is not "free because we already pay them"; the hours
   it consumes are hours unavailable to everything else. This applies
   identically to the human hours inside AI-heavy plans (their executor
   path and all review hours).
2. **Review is priced the same everywhere.** Review chains are attached
   per packet, not per scenario — in the seeded demo every full-scope
   scenario carries exactly the same $11,984 expected review cost.
3. **Rework is performed by humans, priced at human rates.** The
   AI-generated share of a packet is repriced at the packet's reviewer
   rate (fallback $90/h) when computing rework — never at token rates.
   Without this rule, AI-heavy plans would show near-zero rework cost
   (reworking $0.32/effort-hour output is arithmetically free) while
   human plans pay full price, which would understate AI-heavy plans.
   This rule was added in the credibility audit; it moved the demo's
   AI-heavy rework from $171 to $5,350.
4. **AI compute is token-metered.** Model reliability below 1.0 adds a
   retry factor to token spend (regeneration is cheap; the human cost of
   unreliability is captured by rework and review, not tokens).

## Seeded demo, audited (expected values, full scope)

| Bucket | Engineer-led | AI-heavy | Balanced hybrid |
|---|---:|---:|---:|
| labor | $94,160 | $3,520 | $39,776 |
| ai (tokens) | $0 | $288 | $173 |
| reviewer | $11,984 | $11,984 | $11,984 |
| coordination | $544 | $180 | $520 |
| rework | $4,237 | $5,350 | $4,905 |
| **total** | **$110,925** | **$21,322** | **$57,358** |
| duration (expected) | 29 wks | 28.75 wks | 27.75 wks |

The AI-heavy plan is ~5x cheaper, not faster: all three plans take ~28-29
weeks because the review rotation, not execution, sets the pace (see the
absorption ceiling on the capacity board). That is the demo's point.

## Known simplifications (documented, deliberate)

- **AI seat/subscription costs are not modeled** — only metered tokens.
  Orgs paying per-seat agent licenses should fold that into an
  `ai_agent` resource `hourlyCostUsd` (supported by the schema).
- **Token throughput per effort-hour (30k/15k) is an asserted constant**,
  reported as an assumption string on every analysis; it is not yet
  calibrated from usage data.
- **Coordination k = 0.05 is an asserted constant** (Brooks'-law-shaped
  pairwise term), also reported as an assumption.
- **Triplet arithmetic is component-wise** (no correlation model); ranges
  are conservative. The `Triplet` interface reserves the slot for a
  Monte Carlo estimator.
- **Rework probability** defaults to 0.15, is overridden by
  `history.reworkRate` when provided, and calibrates from logged
  outcomes (see `plan/calibration.ts`); every analysis labels which of
  these applied.
