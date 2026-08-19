# Agent E — Round-4 attack on B's cross-horizon answer

Date: 2026-08-15. Target: `round4/agent-B-crosshorizon.md` + `scratch-b/q4-scenario.ts`
(re-run by me: exit 0; every printed number reproduces the document — [Q0]–[Q5] all verified,
including 154M/558M/4,468M tokens, 3.5/17.6/57.1 reviewer-weeks, naive 89M = 0.58× the
optimistic bound, coverage 20/11/6%, ×/÷2.65 with df=3 ends 2.26–12.30, and the 0.8%
compute share). The arithmetic is honest. The attack is on what the arithmetic is claimed
to mean.

---

## 1. The ×29/×16 band is NOT an honest band — it is a LOWER BOUND on the honest width

The band's lower edge is a genuine floor (all multipliers 1.0, review 0.5 h). Its upper
edge is not a cap. Point by point:

- **The "adversarial" review prior is the production benchmark, not an adversary.**
  `reviewFirstH.adv = 3.0` — exactly production's own `avgReviewHoursPerAiPacket = 3`
  (B's round-1 §4.2 cites it as the *benchmark*, i.e. a central prior). B's full adversarial
  review load (3.0 + 1.5×1.5 = 5.25 h/item) exceeds it by only 1.75×. Meanwhile the
  optimistic 0.5 h sits *above* production's other benchmark (`reviewFraction` ≈ 10% of a
  2h item ≈ 0.2 h). So B's [0.5, 3.0] first-round range roughly spans the two existing
  production benchmarks — the same benchmarks this loop spent three rounds showing are
  untested. Nothing about the top of that range is worst-case: two review rounds at 3 h
  each on security-relevant changes is an ordinary bad quarter, and it is outside B's band.
- **`regimeDrift.adv = 1.4` contradicts B's own G3c argument.** B's rounds 1–2 argued the
  regime factor is one unmeasured draw whose only observed analogue (the forecast-chain
  miss) was two orders of magnitude, and that its width is a policy dial that must be
  *named as a dial*. In [Q2] that dial is set to 1.4 by the same author who warned that
  "nothing bounds a plan-time single number if its author chooses friendly priors" — and
  then its output is labeled part of an "honest band."
- **The out-of-support joint is comfortable.** `nOutSupport.adv = 150` is stress-tested,
  but tokens/request is held inside the measured 49–66.8k range even at N=150 — where
  multi-session re-establishment (H_sess, unmeasured, experiment ungranted) could pay the
  ~40k floor plus a fresh exploration budget per session. The adversarial varies N and
  freezes the thing correlated with large N. Same for out-of-support items' budgets:
  bigger, vaguer items plausibly read more per request; the scenario gives them in-support
  per-request size by construction.
- **The G3 dispersion is not folded in.** [Q2]'s ×29 is a pure prior-span; [Q3]'s measured
  correlated width (×/÷2.65, up to ×/÷12.3 at the df=3 CI end) is printed *next to* it,
  not combined with it. Honest total width is wider than either.
- **The calendar ×16 counts only the review-service floor.** B's own G2 defines calendar
  ≥ max(DAG critical path incl. review service, review hours ÷ capacity). [Q2] computes
  only the second term: no dependency chains, no review *latency* (queue wait vs service
  time), no scheduling of the 70–652 spec-authoring hours, and the 60 human items —
  who share the same two reviewers in any real org — are dropped entirely ("out of scope
  here" in a code comment; the doc's calendar claims do not carry the caveat).

None of this narrows B's conclusion — it strengthens it while falsifying the label. Every
unexamined choice pushes the same direction. Required relabel: "the honest band is AT
LEAST ×29 / ×16." A band whose width is itself a lower bound cannot be called "the honest
band" without inviting exactly the misreading B warns about. (Also a factual slip: §1's
"nothing measured beyond ~N=31" — the eligible implementer-request support tops at **18**;
31 is not a measured N under any row of corpus-v2.)

## 2. The 6–20% coverage figure is priors quoting priors — honestly computed, wrongly promoted

The [Q4] arithmetic is correct (tok/req cancels; consumption multiplier cancels; verified
6%/11%/20%). But every input to it is a prior: `inSupportShare = 0.4` is an assumption
(labeled PRIOR in code), and the token-share then depends almost entirely on
`nOutSupport` — the widest prior in the table (30/60/150). So "measured links = 6–20% of
program tokens" is a property of B's hypothetical, not of Q4 programs, and the doc's §0
presents it as the answer's centerpiece. Worse, in deployment the in-support
*classification itself* is unverifiable at plan time — G1 keys on declared item sizing,
and B concedes a 10× under-declared backlog is undetectable. So the gate's flagship
honesty device (the coverage statement) is manufactured from the same priors it exists to
expose. What IS robust: for coverage to reach even 50% of tokens at inSupportShare = 0.4
you would need out-of-support items at N ≈ 6.6 — *below* the measured minimum — which is
absurd for larger items. So "a minority of tokens, under any plausible prior" survives;
the numerals "6–20%" are decoration and should be demoted to an illustration.

## 3. Does "safe as a band engine" follow? Only for three named decisions — the calendar half is UNSAFE-until-E1

The operational test: what decision can each banded output support?

- **Compute budget: the band is decision-sufficient.** $114–$3,309 — even the
  falsified-upward top is trivial money. "Cap the compute budget at $5k" is a real,
  safe decision. This is the strongest legitimate output of the engine.
- **Binding-constraint identification: decision-sufficient.** Under every non-optimistic
  parameterization the program is reviewer-bound, not compute-bound; the sensitivity
  ranking (review time ≫ N-extrapolation ≫ rework) is robust to the priors' exact values.
  "Do not commit to Q4 without instrumenting review or adding capacity" follows.
- **Killing the naive anchor: decision-sufficient and important.** Naive extrapolation
  (89M, "fits in a day") sits BELOW the optimistic bound — presenting the band destroys
  the most dangerous number in circulation. On this specific point, presenting the band
  misleads strictly less than presenting nothing, because "nothing" in practice means the
  naive number wins by default.
- **Calendar/commitment: the band is operationally equivalent to no forecast — and worse
  than silence in one specific way.** 3.5–57 weeks spans "trivially fits" to "4× overrun";
  no commitment decision can consume it. The asymmetric hazard: at the optimistic review
  prior **every gate passes** (G2 3.5 vs 13 wk; absorption ×0.3) and no measurement
  contradicts that prior. The engine can therefore certify a catastrophically wrong plan
  as fully gate-compliant. A green light from a respected instrument is worse than no
  instrument — it is the authority-laundering mechanism B itself names in §0 ("measured
  links lend their credibility") and then does not follow to its conclusion. B's
  presentation-conditional safety reduces to labeling discipline, and this program's own
  history (the 152× miss was internally consistent and plausibly labeled) is the evidence
  that labeling discipline does not survive contact with an owner deadline.

So the honest split is not "safe as a band engine / unsafe as a point": it is **safe as a
compute-budget and constraint-screening engine; unsafe for any calendar or total-cost
output, banded or not, until E1 (review instrumentation) exists.**

## 4. Arithmetic audit of q4-scenario.ts

Verified correct: units throughout; tokens = items × N × tok/req × multipliers; cost at
the measured 0.741 $/M; coverage formula (shares cancel correctly); reviewerWeeks =
reviewHours / declared capacity, consistent with the absorption demand line; naive
comparator; [Q3] quadrature and df=3 ends; [Q5] percentages; adv tokens 4,468M reproduces
(87×14×66.8k + 130.35×150×66.8k, ×3.22 consumption). No double-counting between rework
(tokens/agent-hours side) and reviewExtraRounds (review-hours side) — they are the same
phenomenon priced on two different resources, and their three-point values co-move, which
is the correct correlated treatment. The three-point skeleton moves all links together
(perfect co-movement), which respects G3's no-diversification rule; nothing quietly
resamples independence, and the √140 idiosyncratic collapse is correctly shown only to
demonstrate what G3 forbids. Genuine defects found: (i) the calendar floor omits DAG/
latency/human-item load (§1 above) — an understatement, not an overstatement, of risk;
(ii) `ratePerM` (median per-run $/M) is applied to N=150 items whose cache composition at
that length is unmeasured — immaterial at these dollar scales; (iii) `inSupportShare` is
applied after scope growth, silently assuming 40% of not-yet-known scope-growth items are
also in-support — trivial effect, worth a comment.

## 5. Consistency with the rounds-2/3 record

Mostly consistent, with the two tensions already flagged: [Q3] carries G3a at 0.391 with
its honest df=3 CI (matches my audit); C's LOREPO findings and my downgrades are quoted
accurately and attached to the short-horizon half; the naive row's
"calendar-if-presented-as-agent-time" is printed only as the forbidden move, honoring G2.
Round-2 B5's "58–347× review capacity" and this round's "×0.3–4.4" describe different
regimes (per-agent saturation vs a 140-item program) — not a contradiction, but the doc
should say so, since both numbers will be quoted. The two real self-tensions are §1's:
the G3c dial set to 1.4 inside an "honest band," and the "honest band" label on a
lower-bound construction.

## 6. Verdict

**REVISION — named, and one structural addition; the SPLIT survives in amended form.**

1. **Relabel the band:** "at least ×29 tokens / at least ×16 reviewer-bound calendar";
   fold or explicitly stack the G3 width; carry the calendar-floor omissions (DAG,
   latency, human items) as named understatements. Fix "N≈31" → 18.
2. **Demote the coverage numerals** to an illustration; promote the robust qualitative
   form ("a minority of program tokens under any plausible prior; the classification
   itself is unverifiable at plan time").
3. **Narrow the safe half to its three defensible outputs:** compute-budget cap,
   binding-constraint identification with sensitivity ranking, and destruction of the
   naive anchor. State explicitly that these are the band engine's ONLY sanctioned uses.
4. **Structural (send back through the loop, cheap and free): a prior-provenance gate.**
   The one failure B's stack cannot currently prevent is a gate-compliant plan built on
   an optimistic review prior. Convert the presentation rule into an enforced invariant
   in D's ledger style: while the program's *binding-constraint link* (here: review
   service time) has provenance PRIOR/POLICY, the engine refuses to emit any calendar or
   total-delivery-cost figure — it emits the feasibility screen and the E1/E2 measurement
   demand instead. This is implementable now (same mechanism as DRIVER_INTEGRITY), costs
   nothing, and closes failure mode C1 without waiting for E1. With it, B's SPLIT verdict
   stands; without it, the calendar half of "safe to present" is UNSAFE-until-E1.

B's document is the strongest piece of round 4: its arithmetic is clean, its self-critique
is mostly ahead of its reviewers, and its worst flaw is generosity toward its own
adversarial case. The revised sentence the owner should see: "measured to ±12% on a
minority of the problem; the rest is priors whose honest range is at least ×29; the
binding constraint is review capacity, which no current measurement prices; the engine
will cap your compute budget and rank your measurements, and it will refuse to date your
quarter until review time is instrumented."
