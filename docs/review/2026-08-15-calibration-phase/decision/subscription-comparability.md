# SUBSCRIPTION COMPARABILITY GATE — protocol design (free; nothing launched)

Question this gate answers: are executions billed through `claude_subscription`
the SAME measurement regime as the corpus's `api_credits` runs — poolable into
the same anchors — or a new regime? Designed against the best-instrumented
cell we have; every band below is preregistered here, before any subscription
run exists.

## 1. Task and run identities

- **Task: `express-utils-test-expansion` at pin a3714473** — the
  best-instrumented cell: 3 measured api_credits runs (r1-valid, r2-valid-b,
  r3-valid; N = 8/7/10, ctx/request medians 47,437/51,152/53,247, full
  composition, latency, evaluator-60 on the latter two) plus the
  instrumented-but-unmeasured r2-valid (evaluator crashed; its implementation
  stream is usable for schema/mechanics reference ONLY, never pooled).
  semver r1, when it lands, contributes timestamped per-request rows to the
  latency analysis (§5) — it is not the comparison cell.
- **New freeze, closed records untouched:** the CLOSED frozen records are not
  reopened. The same task definition is re-frozen under NEW run ids —
  **`express--express-utils-test-expansion--sub-c1 .. sub-c3`** — with
  `billingMode: "claude_subscription"` in the freeze, same pin, same task
  statement, same acceptance plan. Precedent: the r1-valid supersession
  (new ids, prior records preserved verbatim).
- **Same evaluator config: YES** — evaluator-60, same evaluator model and
  prompts, so the verifier is held constant and cannot confound the
  comparison. The EVALUATOR stays billed on api_credits (known mode) so that
  exactly one thing varies between sub-c* and the reference: the
  implementation stream's billing mode. The api-billed evaluator is a REAL
  INVOICE, disclosed in §7 — this design is not zero-invoice.
  **ESCALATE-IF-NEEDED (never automatic):** if the subscription surface
  cannot host the split-billing arrangement, running BOTH streams on
  subscription is a design change — one fewer held-constant variable and a
  different quota budget — and requires owner re-approval before any run,
  with the evaluator's stream then joining the §3 schema checks.
- **Version pinning:** modelId must be claude-sonnet-5; agentVersion must be
  in the 2.1.x family. If the subscription surface forces a newer CLI, the
  runs proceed but the comparison is labeled TWO-axis (billing mode x agent
  version) and §6's pooling rule cannot return "pool" — sentinel cold-start
  discipline applies instead.

## 2. Rep count: 3, with the honest power statement

**3 reps (sub-c1..c3).** Justification: the gate has two layers with
different n requirements. The EXACT layer (§3: schema, accounting, identity,
model id, acceptance mechanics) is decided by a single run — mechanics either
reproduce or they do not. The DISTRIBUTION layer (§4) compares median-of-3
against the api_credits median-of-3, which is the smallest design that has a
median on both sides and matches the existing confirmatory precedent. Power,
honestly: with within-task spreads of this size, 3-vs-3 median log-ratio
bands detect only ~1.3–1.5x+ shifts on the tight dimensions and ~2x+ on N;
smaller real differences will pass the gate undetected and are accepted as
within-regime noise BY DESIGN — the gate exists to catch regime-class
differences, not to certify exact equality, and the sentinel keeps watching
every later run regardless of this gate's verdict.

## 3. Exact gates (any failure = the dimension FAILS; see §7 abort rules)

| gate | requirement |
| --- | --- |
| stream schema | per-response usage rows with all four provider categories (input, cache_creation, cache_read, output), messageIds present, single-source-per-response accounting, reconciliation chooses direct per-response measurement — the same 21-check deterministic gate the api runs passed, unmodified |
| request accounting | implementerApiRequests == count of implementer responses; turns >= requests; tool-call counts internally consistent — identical mechanics, not similar ones |
| token identity | per response and per session: total == uncached + cacheCreation + cacheRead + output (the corpus-v2 identity). Subscription runs carry NO usd cost line: `implementationCostUsd` must be absent/null with quota units recorded in a separate field — a fabricated $0 is a FAIL |
| model id | responses report claude-sonnet-5 exactly; any alias/silent reroute is a FAIL and triggers demand-new-calibration |
| acceptance behavior | same frozen commands, same pass/fail mechanics, suite count parse works identically (mocha "N passing" line) |

## 4. Banded distribution gates (median-of-3 vs median-of-3, log-ratio)

Band formula, preregistered: |ln(median_sub / median_api)| <= 2 x sigma_dim x
sqrt(2/3), with sigma_dim the MEASURED within-task api spread (not a chosen
number), floored at the sentinel's 0.08 where tighter:

| dimension | api reference (r1-valid/r2-valid-b/r3-valid) | sigma_dim | band (ratio) |
| --- | --- | --- | --- |
| total implementation tokens | 391,917 / 352,985 / 533,380 | 0.20 (task-group replicate) | [0.72, 1.39] |
| ctx/request (median) | 47,437 / 51,152 / 53,247 | 0.061 -> floored 0.08 | [0.88, 1.14] |
| N (implementer requests) | 8 / 7 / 10 | 0.18 | [0.75, 1.34] -> integer [6, 10] (rounded INWARD: 11 would admit a 1.375x shift, outside the intended ratio bound; 10/8 = 1.25 and 6/8 = 0.75 both sit inside it) |
| output per turn | 908 / 747 / 789 | 0.09 | [0.86, 1.16] |
| cache-read share (ln-odds) | 85.3% / 83.0% / 94.4% | 0.68 (wide: the api runs themselves vary) | ln-odds +-1.11 |

Composition note, stated: the cache-read-share band is wide because the
reference itself is noisy at n=3, so it can only catch gross changes — a
composition FLIP (cache-read below ~50% of input side) is FAR outside the
band and is treated as a §3-grade failure regardless of the band arithmetic,
because it would mean the subscription path does not cache and is a different
economic object. N's band is the weakest test (integer, n=3); an out-of-band
N flags and widens, it does not alone force "separate" (§6) — N is behavior,
not accounting.

## 5. Latency: analyzed separately, with its own regime-keying rule

Latency never gates the pooling of CONSUMPTION anchors — subscription
infrastructure (rate tiers, queuing) can plausibly change latency without
changing what a request consumes, which is exactly the case the design must
not misread as a consumption regime change.

- Reference: api seconds/request 10.13 / 10.27 / 10.12 (within-task sd_ln ~
  0.008 — extraordinarily tight, floored to 0.08); semver r1's timestamped
  per-request rows join the reference distribution when they exist.
- **Keying rule, X derived from the floored task-scoped spread:** if
  |ln(median-of-3 sub latency / api median)| > 3 x 0.08 x sqrt(2/3) = 0.196,
  i.e. the subscription latency differs by more than **~22% (X = 1.22x)**,
  then `claude_subscription` gets its OWN latency regime key (latency-law
  anchors, Path-B time derivations, duration outputs) while consumption
  anchors follow §6 independently. Below X, one latency regime.
- Stall handling: a rep whose wall-clock exceeds 3x the reference elapsed
  median due to rate-limiting is aborted for comparability purposes but its
  timestamped rows are KEPT as subscription-latency evidence (§7 rule 4).

## 6. The pooling decision rule (what E applies, verbatim)

- **POOL** (one regime): every §3 exact gate passes AND every §4 band holds
  AND agentVersion stayed in-family. sub-c* rows enter the express task group
  for all consumption anchors, carrying `billingMode` as metadata only.
  Latency pools too iff §5's X is not exceeded.
- **PARTIAL POOL with a billing-mode factor:** §3 all pass; at most two §4
  dimensions out of band, none by more than 2x its band width. Consumption
  anchors pool with a fitted median log-ratio factor keyed
  `billing:claude_subscription`, uncertainty widened by the observed
  between-mode component (never narrowed by the extra n); latency per §5.
- **SEPARATE** (new regime family): any §3 failure, or model-id mismatch, or
  three or more §4 dimensions out of band, or any dimension beyond 2x its
  band. `claude_subscription` becomes its own sentinel regime family:
  cold-start rules, own anchors, minimum 3 in-regime observations before any
  measured-anchor claim, and no borrowing from api_credits calibrations.

## 7. Quota, abort rules, and sequencing

- **Quota per rep** (from express history): implementation ~355–535k tokens
  (plan ~550k ceiling); evaluator ~865k–1.16M api-billed under the split
  design, so subscription quota is the implementation side only. Subscription
  quota budget: ~0.55M/rep x 3 = **~1.7M tokens, reserve 2.5M** with x1.5
  headroom.
- **The api-billed evaluator is a real invoice, stated:** observed express
  evaluator costs $0.506 / $0.569 / $0.715 per rep → 3 reps ≈ **~$1.8–2.1
  expected**. Proposed authorization cap entry: **$3.00**
  ("subscription-comparability evaluator, api_credits, 3 reps at ≤$1.00
  each"), inside the cost-safety policy defaults. No subscription-side USD
  line exists or is invented (§3); this cap is the design's ONLY dollar
  spend. If the ESCALATE-IF-NEEDED fallback in §1 is ever approved, this
  entry is superseded by that re-approval, not stretched to cover it.
- **Abort rules:**
  1. sub-c1 fails any §3 exact gate → STOP the batch (do not run c2/c3);
     fix the adapter/harness; re-approval required. Mechanics failures
     replicate for free — spending two more reps to observe them again is
     spend without information.
  2. Model-id mismatch at any point → STOP immediately (§3), verdict cannot
     be "pool".
  3. Infrastructure-invalid rep (harness fault, checkout failure) → does not
     count, no auto-respend, stop-and-report (Experiment-4 precedent).
  4. Rate-limit stall beyond 3x reference wall time → abort the rep for
     comparability, keep its rows as latency evidence, report before any
     replacement rep is requested.
  5. Quota exhaustion mid-rep → the partial stream is INVALID for every §3/§4
     comparison (truncation biases N and totals); record it as a
     subscription-operations finding, stop-and-report.
- **Sequencing:** c1 alone first (exact gates + a first look at bands), then
  c2+c3 only if c1's §3 is fully green. The §4/§6 verdict is computed once,
  after c3, by E — not incrementally, so the bands cannot be peeked into a
  favorable stopping point.

## 8. What this gate does not claim

It compares one task, one repository, one model family, n=3 vs n=3. A "pool"
verdict means "no regime-class difference detected at the stated power on
this cell", not "billing modes are identical everywhere". The sentinel keeps
running on every subsequent subscription observation, and any later hard
signal reopens the question with the §6 rule unchanged. Cost modeling is out
of scope by construction: subscription runs carry no USD line, the
api-derived price identity stays authoritative for api_credits, and
subscription economics enter as quota consumption only.
