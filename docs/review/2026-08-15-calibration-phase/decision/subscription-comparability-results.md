# SUBSCRIPTION COMPARABILITY — results at n=2 (sub-c2, sub-c3) vs api_credits n=3

Analysis per the preregistered protocol (`./subscription-comparability.md`),
run by `packages/evals/scripts/scratch-d/agent-d-subscription-comparability.mjs`
(read-only on the committed records; every number below reproduces from it).
HONEST CAVEAT UP FRONT: the protocol's distribution gate was designed for
3-vs-3; this is the interim 2-vs-3 reading the coordinator requested, with
bands adjusted to the n=2 standard error (2σ√(1/2+1/3)); the FINAL §6 verdict
remains E's to compute after the third rep, exactly as the protocol's
no-peeking clause intends — this document recommends, it does not rule.

## 1. Exact gates: ALL PASS

Stream schema, request accounting, and token identity clean on both runs
(gate-VALID per e6210d7 / 2b91087; zero violations, zero sidechains); model
id `claude-sonnet-5` in every per-request row; acceptance mechanics
identical. Billing honesty holds: the implementer carries a NOTIONAL rate-card
figure ($0.277 / $0.272), never a fabricated invoice; the evaluator's real
api invoice is recorded ($0.4752 + $0.6472 = **$1.122 of the $3.00 cap**).
One in-family drift to carry: sub runs are agent **2.1.233** vs baselines'
2.1.232 — inside the 2.1.x family (protocol §1 satisfied; single-axis
comparison stands), noted as a confound for §4.

## 2. Banded distribution gates (2-vs-3, adjusted bands)

| dimension | sub median (c2/c3) | api median (r1v/r2vb/r3v) | ratio | \|ln\| | band | verdict |
| --- | --- | --- | --- | --- | --- | --- |
| total tokens | 266,938 (294,605 / 239,271) | 391,917 | 0.681 | 0.384 | 0.365 | **OUT (1.05x band)** |
| N, implementer requests | 5.5 (6 / 5) | 8 (8/7/10) | 0.688 | 0.375 | 0.329 | **OUT (1.14x band; integer band [6,10] also missed)** |
| ctx/request (median) | 48,640 (50,129 / 47,150) | 51,152 | 0.951 | 0.050 | 0.146 | INSIDE |
| tokens per request | 48,478 | 50,426 | 0.961 | 0.039 | 0.164 | INSIDE |
| output per turn | 698 (530 / 865) | 789 | 0.884 | 0.123 | 0.164 | INSIDE |
| cache-read ln-odds | 2.363 (91.96% / 90.80%) | 1.760 (85.3/83.0/94.4%) | Δ+0.603 | — | 1.242 | INSIDE |
| first-request context | 40,381 / 40,380 | 39,794–39,857 | +1.4% | — | floor band [36.7k, 42.6k] | floor-consistent (byte-near-identical across c2/c3 — a mechanical +~550-token prompt delta, plausibly the 2.1.233 harness) |

## 3. Latency — separate analysis per §5

Baselines carry NO per-request timestamps; the like-for-like statistic is
apiDurationHours×3600/requests: sub 6.78 / 10.12 (median **8.45 s/req**) vs
api 10.13/10.27/10.12 (median 10.13). |ln| = 0.181 — **below the
preregistered keying threshold X (|ln| 0.196, 1.22x), so `claude_subscription`
does NOT get its own latency regime key.** Direction worth noting: c2 ran
FASTER (0.67x), the opposite of the rate-limit-stall worry; c3 was identical
to baseline. New capability recorded: c2/c3 carry full per-request event
spans (median response window 1.67 s / 2.11 s; 6+5 rows), as does semver r1
(8 rows, median 1.42 s, apiS/req 21.0 on that task) — a reference
distribution the api express baselines simply lack; nothing to compare it
against yet, stated rather than improvised.

## 4. The direction observation: both sub runs LOW — signal or spread?

Both reps sit below every baseline on tokens (239–295k vs 353–533k) and on N
(5–6 vs 7–10). Honest probabilities under the pooled baseline distribution:

- Known-σ (sd_ln 0.215, median-of-2): z = −2.31, one-sided p ≈ **0.02**.
- Honest small-sample t (df = 2): one-sided p ≈ **0.07**.
- Exact nonparametric (both sub below all three api): one-sided p = 1/C(5,2)
  = **0.10** — and tokens/N are one correlated signal, not two.

Verdict on direction: **suggestive, not conclusive** — between 2% and 10%
tail probability depending on how much the 3-run baseline is trusted, which
is exactly the range where a third rep is the correct spend and a conclusion
is not. The MECHANISM decomposition (the ledger view) is the more informative
finding: every per-request quantity is dead-inside its band (tokens/request
0.961, ctx/request 0.951, output/turn 0.884, composition inside) — **the
entire deficit lives in the N link**: subscription reps used fewer requests
for the same per-request shape. Candidate explanations, none decidable at
n=2: (a) a real billing-mode behavioral difference; (b) agent 2.1.232→233
drift (semver r1, api-billed at 2.1.233, ran N=8 on a different task — weak
evidence against a version-wide terseness shift, not a control); (c)
within-task spread (baseline N already spans 7–10). Context, labeled
diagnostic-only and never pooled: sub-c1's aborted-but-instrumented
implementer consumed **687,945 tokens — ABOVE the api maximum — under the
same subscription mode**, which argues variance rather than a systematic
subscription-runs-low effect.

## 5. Preliminary pooling recommendation (pre-committed §6 rule, applied)

Exact gates: all pass. Banded: exactly two dimensions out (tokens at 1.05x
band, N at 1.14x band), neither beyond 2x its band. That is, verbatim from
the protocol: **PARTIAL POOL with a billing-mode factor** — consumption
anchors pool with a fitted median log-ratio factor (currently ×0.68 on
totals, ×0.69 on N, carried as sub-key `billing:claude_subscription`),
uncertainty widened by the between-mode component, never narrowed by the
extra n; latency pools with no separate key (§3). Equivalent statement in
chain terms: subscription changes no accounting and no per-request physics
observed here; it may shrink N; the N-median anchor is where any factor
belongs.

## 6. Is c1-b necessary? YES — on three grounds

1. **The protocol requires it**: §2's distribution gate is 3-vs-3 and §7's
   sequencing computes the final verdict once, after the third rep; stopping
   at n=2 would be the peeking the design forbids.
2. **The verdict is genuinely marginal**: both OUT dimensions sit at 1.05–
   1.14x their bands. One in-range rep (N ≥ 7, tokens ≥ ~350k) pulls the
   3-vs-3 medians INSIDE (tokens ratio 0.752 vs band 0.327; N ratio 0.75 vs
   band 0.294) → verdict flips to POOL. One more low rep (N ≤ 6, ≤ ~300k)
   confirms PARTIAL POOL with a ~×0.7 N-driven factor, and the exact
   nonparametric p tightens to 1/C(6,3) = 0.05.
3. **The N-mechanism question deserves the draw**: c1-b at 2.1.233 under
   subscription is the only cheap observation that adds a same-task,
   same-version data point to separate (a) from (b)/(c) in §4.

c1-b remains gated by the protocol's abort rules and existing authorization
(final auth-8 slot accounting is the coordinator's ledger, not this
document's).
