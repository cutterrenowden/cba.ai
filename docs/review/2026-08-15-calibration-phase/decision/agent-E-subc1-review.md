# Agent E — sub-c1 fix review and retry ruling

Date: 2026-08-17. Inputs: commit cd7691e (suite re-run by me: **912/912**), the persisted
sub-c1 runner log and evaluator stream, the r2-valid-b/r3-valid baseline evaluator
streams, the installed CLI's flag surface. All numbers below recomputed from the raw
artifacts, not taken from the commit message.

## 1. Per-role billing — verified; both constructed violations fail

- **Implementer-only strip:** `buildAgentInvocation` strips `SUBSCRIPTION_STRIPPED_ENV_VARS`
  (key + bearer/bedrock/vertex family) only for the implementer; `buildEvaluatorInvocation`
  has an explicit NO-omitEnv comment whatever the mode. The guard now REFUSES
  `claude_subscription` when no API key is present (the evaluator needs it) — the
  legacy `subscription` mode's opposite assertion is kept distinct.
- **Can the evaluator silently ride the login?** No — three independent walls. If the key
  is absent: launch refused at $0. If the key is invalid and the CLI falls back to the
  login: the evaluator's init reports `apiKeySource: "none"` ≠ required
  `"ANTHROPIC_API_KEY"` → violation (fail-closed: a NULL source is also a violation) →
  `envelopeBlockers` refuses measurement AND the settle path books the FULL rate-card
  actual as invoiced (conservative direction). A not-run evaluator (capture null) raises
  no violation but made no billable call — correct.
- **Can implementer notional leak into invoiced?** No — the clean-path settle books
  `evaluatorInvoiced` (the evaluator session's own reportedCostUsd) and nothing else;
  the reservation books the EVALUATOR ceiling (real invoice worst case), not $0 and not
  impl+eval; an unaccountable evaluator leaves the worst case booked (conservative);
  `notionalCostUsd` and the new `evaluatorInvoicedUsd` are separate envelope fields.
  The only path that books more is a route violation, which deliberately over-charges.

## 2. Chain-aware ledger — verified byte-level against the persisted stream

Recomputed from `sub-c1-evaluator-stdout.jsonl`: 33 main-chain rows sum EXACTLY to
`result.usage` (66 / 35,319 / 1,650,214) — the implementer-side identity discipline held;
the 22 sidechain rows (`parent_tool_use_id` set, from the subagent) are exactly the
published discrepancy (44 / 62,956 / 553,565); and `result.modelUsage` minus all surfaced
rows leaves an input-side residual of 2,267 + 407 + 34,860 = **37,534** — the
unsurfaced-background-token refusal is a stated attribution gap, not a silent absorption.
Baselines r2-valid-b and r3-valid have **zero** sidechain rows, so the chain-aware change
reinterprets no prior record.

## 3. Retry protocol ruling — option (c), and it removes the owner cap ask

**Root cause confirmed: a tool-grant leak, not a turn-ceiling problem.** The evaluator's
allowlist was Read/Grep/Glob/Bash(scoped) — the subagent tool was never granted, yet the
transcript shows one `Agent` tool_use spawning the sidechains (the CLI's permission model
evidently auto-permits subagents whose nested tools are allowed; genuinely disallowed
tools show as the 31 permission denials). The installed CLI supports
`--disallowedTools`; the transcript's live tool name is `Agent` while the init tool list
carries `Task` — **disallow both spellings**.

- **(c) is verifier-constant in the strongest sense:** the baseline judges NEVER used
  subagents (0 sidechains in both persisted baseline streams), so removing the tool
  removes only the behavior that made sub-c1's judge different from the baseline judges.
- **(c) is cheap:** sub-c1's main-chain-only rate-card cost is $0.847 (recomputed);
  baseline evaluator-60 settles were $0.51–0.72. The $1.00 ceiling stands with ~1.2×
  headroom over the worst observed no-subagent cost. Honest residual: denial churn kept
  sub-c1's main chain at 33 responses; if a retry breaches $1.00 WITHOUT sidechains,
  fall back to option (a) with the owner ($1.75 ceiling, cap $3→$5.50) — pre-committed
  here, not improvised later.
- **(b) rejected:** evaluator-30 differs from 2 of 3 baseline runs (r2-valid-b/r3-valid
  ran evaluator-60); it would trade a fixed defect for a permanent comparability asterisk.
- **(a) unnecessary today:** worst-case invoice under (c) is 3 reps × $1.00 = $3.00 ≤ the
  auth-8 $3.00 cap (sub-c1's invoiced settle was ~$0 — both its sessions rode the login
  under the pre-fix code, which is precisely FINDING 1).

**Required implementation detail:** add `--disallowedTools Agent,Task` inside
`buildEvaluatorInvocation` with a pinned test (like the existing allowlist test), not as
an operator flag — so sub-c2/c3 cannot forget it.

## 4. Exact retry package

- Code: cd7691e as landed + the evaluator `--disallowedTools Agent,Task` change (+ test).
- Run ids: **sub-c1-b** (supersession precedent: sub-c1 preserved as a diagnostic failed
  attempt, never pooled), then sub-c2, sub-c3.
- Config per rep: `--billing=claude_subscription --max-implementation-cost-usd=2.5
  --max-evaluator-cost-usd=1.00 --max-combined-cost-usd=4 --forecast-admission-usd=10
  --max-live-runs=1 --evaluator-max-turns=60` (admission covers the $8.52 express
  pessimistic; booking = evaluator ceiling $1.00 per rep).
- **Slot arithmetic: +1 slot (auth-8 3→4) is the ONLY owner ask.** sub-c1 consumed 1 of 3
  as a measurement-defective attempt (evaluator ceiling breach → record refused); 2
  remain; 3 measured reps are required. No cap change, no ceiling change, no protocol
  change — the comparability baselines, bands, and §6 pooling rule are untouched.

**Verdict: fixes VERIFIED (912/912, both adversarial constructions defeated, ledger
identity proven from the stream); retry APPROVED under option (c) with the evaluator
subagent-disallow implemented in code; the single owner ask is the +1 slot.**

---

# FINAL-VERDICT — n=3 adversarial pooling ruling (owner-required)

Date: 2026-08-17. Basis: `subscription-comparability-results.md` FINAL section (3474de2),
the three subscription records (sub-c1-b/c2/c3) and the three api baselines, every number
recomputed by me from the committed records.

## Independent recomputation — all preregistered bands verified

- Records verified: sub-c1-b/c2/c3 = 286,230/294,605/239,271 tokens, N 6/6/5,
  apiS/req 11.21/6.78/10.12, agent 2.1.233, zero violations/sidechains. Baselines
  391,917/352,985/533,380, N 8/7/10, apiS/req 10.13/10.27/10.12.
- **Tokens: |ln(0.7303)| = 0.3143 vs band 2·0.20·√(2/3) = 0.3266 → INSIDE (0.96×).**
- **N: |ln(0.75)| = 0.2877 vs 2·0.18·√(2/3) = 0.2939 → INSIDE (0.98×).**
- ctx/request 0.922, tokens/request 0.949, output/turn 1.096, cache-read ln-odds Δ0.657
  (band 1.110), latency ratio 0.999 vs X = 1.22, first-request context floor-consistent —
  all inside, all reproduced. ("Tokens per request" is an ADDED dimension, not in the
  preregistered §4 table — favorable but harmless: extra dimensions can only add
  out-of-band chances under the §6 count.)

## The interim→final flip is data mechanics, NOT band manipulation — verified

The n=2 interim band (2σ√(1/2+1/3) = 0.365) was WIDER than the final preregistered
3-vs-3 band (0.327): the bands NARROWED between analyses. The flip came from median-of-3
arithmetic: c1-b (286,230) became the sub median, and the tokens flip threshold for any
third rep was 391,917·e^(−0.3266) = **282,718** — c1-b cleared it by 1.2%. One finding
against the interim doc: its §6.2 forecast ("one more low rep, N ≤ 6 / ≤ ~300k, confirms
PARTIAL POOL") was arithmetically WRONG — N=6 yields median 6 → inside, and any tokens
≥ 282.7k yields inside — so the final verdict contradicts the interim's prediction
because the prediction was miscomputed, not because anything moved. The N integer band
was TIGHTENED [6,11] → [6,10] (my earlier objection, applied); the change touched the
upper edge only and is immaterial to N=6, which sits honestly inside at the lower edge
under the continuous preregistered statistic (0.98× band).

## The directional evidence, weighed against the rule

Three straight low draws on the correlated tokens/N signal: exact one-sided p = 1/C(6,3)
= 0.05; known-σ p ≈ 0.015; honest t(2) p ≈ 0.08. The factor CIs (×0.730 [0.52, 1.03];
×0.750 [0.56, 1.00]) both reach 1.0. This is precisely the sub-band shift the protocol
§2/§8 PRE-DECLARED it cannot reject at this power. Overriding the pre-committed §6 rule
on a post-hoc directional test would be the same post-hoc behavior the protocol's
no-peeking clause forbids in the other direction. The letter returns POOL; the spirit
(catch regime-CLASS differences — accounting, physics, composition, latency) found every
mechanism dimension indistinguishable, with the entire deficit in the N link,
inseparable from the 2.1.232→233 patch by construction.

**Consequence stated, not smoothed: pooling moves the express token anchor from 391,917
to 323,795 (−17%).** If the low draws are billing/version artifacts, that is
contamination; if within-spread, it is honest extra n. The rule accepts this risk by
design; the riders below make it reversible.

## VERDICT: **RATIFY-POOL** — with three BINDING riders (concrete, mechanical)

1. **Unpooling triggers, preregistered now:** re-run the §6 rule immediately when ANY of:
   (a) the running exact directional test across future baseline-matched subscription
   reps reaches p ≤ 0.02 (i.e. the next 2 consecutive sub reps also land below the
   api-only median); (b) the regime sentinel raises a soft flag (|z| ≥ 2) on N or tokens
   for subscription rows against the POOLED reference on 2 consecutive observations, or
   any hard flag; (c) any api_credits rep at 2.1.233 lands inside the api-only baseline
   band while contemporaneous subscription reps sit below it — the observation that
   separates the version axis from the billing axis. Trigger (c) is also the cheapest
   discriminating measurement if anyone ever wants the mixture resolved.
2. **Mixture label travels with the anchors:** the express task group is now a two-axis
   mixture (billing × one version patch); the corpus notes for any v5+ that includes
   these rows must carry that label, and any consumer reading express-group anchors
   inherits it.
3. **Anchor-shift disclosure:** the first corpus version that pools these rows must state
   the −17% express-median movement on its face, so the shift is a recorded decision,
   never a silent drift.

POOL at this power is a non-rejection, not a finding of equality — the rule's own §8
words. With the riders binding, the verdict is reversible by mechanical trigger rather
than by argument, which is what an adversarial ratification can honestly sign.
