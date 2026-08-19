# Agent B — round 4: the cross-horizon challenge, answered quantitatively

Round 4, 2026-08-14. Inputs: `round3/agent-C-empirical.md` (C6/C7 collapse,
head-to-head, forecast-mode 0.195), `round3/agent-E-audit.md` (downgrades:
OOG hours one-fold-driven p≈0.31; corpus-level C6 cannot test the trajectory
mechanism; M and N–B covariance untested; G3a sd on df=3 with CI [0.22,
1.46]), rounds 1–2, corpus-v2. Every number below reproduces from
`packages/evals/scripts/scratch-b/q4-scenario.ts`
(`pnpm exec tsx scripts/scratch-b/q4-scenario.ts` from packages/evals;
deterministic, read-only, no RNG — it is the three-point skeleton of the
round-1 MC: optimistic/central/adversarial values for every unmeasured
link, printed with their labels) plus `verify-b.ts` from round 2. Sections
[Q0]–[Q5] cite the script. FREE-only; nothing changes production.

## 0. The owner's question, answered first

> "Could this model look excellent on the small measured tasks while
> becoming catastrophically wrong for a 3-month / Q4-sized engineering
> project?"

**Yes. Demonstrably, and by construction — unless it is presented with its
decomposition.** The stack's small-task excellence is real (LORO tokens
0.111 median |ln err| ≈ ±12% typical) and it is excellence on the part of a
Q4 program that is economically smallest and structurally simplest. In the
central scenario below, agent compute is **$413 against ≈$49,000 of human
review and specification time — 0.8% of the human line [Q5]** — and the
measured support covers **40% of items but only 6–20% of program tokens
[Q4]**. A Q4 forecast built from this stack is, by token volume and by
dollars, mostly priors; the measured part is the garnish. The catastrophe
is not that the model's measured links fail — it is that the excellent
measured links can lend their credibility to the unmeasured ones. The
question is therefore not "is the model good" but "does the presentation
make the priors impossible to mistake for measurements." Quantified below.

## 1. The Q4 program, link by link

Program [Q1]: 200 backlog items, 70% AI-suitable (140 AI items, 60 human),
3 parallel agents, 2 reviewers totalling 20 declared review h/week,
13-week deadline. 40% of AI items assumed inside the measured support
(≤4h-equivalent, pre-scoped, deterministic acceptance) — generous for a
real backlog.

Measured anchors (eligible-12, corpus-v2 [Q0]): median attempt 0.632M
tokens / 0.0346 h / N=11 requests; tokens/request 49.0–66.8k (median
56.4k); cost 0.741 $/M; N support [7,18]; within-group sd(ln tok) 0.206;
between-group sd(ln) 0.391 (df=3, own CI [0.22, 1.46] — E).

The links, sorted by evidential status:

| Link | Status | Q4 role | Injectable error before any gate reacts |
|---|---|---|---|
| tokens/request (floor+budget) | MEASURED (both repos, geoSD ~1.10) | per-attempt size | ~1.4x inside range; the strongest link |
| N per item, in-support | MEASURED, support [7,18] only | 40% of items | ~1.3x inside support |
| latency→hours | MEASURED in-group; OOG **one-fold p≈0.31** (E); per-req constant swings 0.87–2.70s | agent-hours | x2–3 OOG; bands cover 1/12 |
| price identity | MEASURED exact | cost | ~nil |
| P(pipeline failure) | BOUNDED (0/12 → ≤0.221) | redo consumption | ≤1.25x |
| **N per item, out-of-support** | **PRIOR** (linear-in-N untested beyond support — E; corpus max N=18) | 60% of items, 80–94% of tokens | **3–14x on the out-of-support share** |
| rework loop (q, f, M) | PRIOR (all-success corpus; D's M∈[1,1.27] is a label) | attempts multiplier | 1.6x tokens, ~2x review hours |
| review service time/item | PRIOR (no run was human-reviewed) | THE calendar driver | **16x on calendar** [Q2] |
| spec authoring /item | PRIOR (corpus tasks arrived pre-specified) | human cost | 70→652 h unpriced |
| integration/merge | PRIOR (single-writer corpus) | items +0–15% | 1.15x |
| scope growth | PRIOR | items x1.0–1.35 | 1.35x |
| multi-agent interference | PRIOR (single-agent corpus) | consumption | 1.15x |
| regime drift over 13 weeks | POLICY (G3c; one frozen regime measured; agent CLIs auto-update) | everything | 1.4x mid-program |

Two structural observations. First, the unmeasured links are
*multiplicative and top-of-chain*: they scale the measured links rather
than adding to them, so measured precision passes through them undiluted —
x0.111 accuracy times an unmeasured x3 is an unmeasured x3. Second, the
worst links (review time, N-out-of-support) are exactly the ones the
corpus **cannot** contain by its construction (harness has no reviewers;
frozen 2h statements have no vague scope), so more repetitions of the
current experiment design cannot shrink them. That is the precise sense in
which small-task excellence is misleading: it improves the links that were
never the risk.

## 2. How small-task excellence misleads — the specific mechanisms

1. **Pre-scoped, frozen, deterministically-accepted tasks.** All 14 runs
   execute a human-authored specification with runnable acceptance
   commands. A real backlog item is an intention, not a specification; the
   work of making it executable (the corpus's invisible precondition) is
   60–650 human hours across the program [Q2] and appears in no measured
   column. The measured N≈11 and scope 0.8–1.0 are *conditional on that
   precondition*.
2. **N≈11 from 2h tasks vs N≈100+ items.** Tokens ≈ linear in N has
   elasticity 0.998 *inside* [7,18] (E-verified); nothing is measured
   beyond ~N=31 (E), and the saturating-trajectory mechanism (floor +
   early budget) is corpus-level indistinguishable from "group-median
   tok/req" (E §2: C6 cannot test the mechanism). Whether a 100-request
   item pays one exploration budget or ten (multi-session H_sess —
   unmeasured, the >4h experiment is still ungranted) moves out-of-support
   items by roughly the ratio in dispute (~1.3–3x), and 80–94% of program
   tokens sit there [Q4].
3. **All-success, single-shot, review-free.** The rework family
   (q, f, M) is invisible by construction — an all-success corpus has zero
   information about the loop that dominates real delivery. D's M∈[1,1.27]
   is honest labeling, not measurement; my adversarial 1.6 is not refutable
   by any current observation.
4. **Selection.** The corpus conditions on harness AND evaluator success
   (E §7.1); field failure modes (agent wedged, environment broken,
   human abandons) are outside the 0.221 bound's scope.
5. **The historical warning is in this corpus.** The production forecast
   this loop started from looked *internally* fine and was 72–213x wrong
   on hours — a systematic, correlated miss (152x shared offset). The
   current stack fixed the links that measurement could see. The unmeasured
   links today have exactly the epistemic status the hours anchor had
   before Experiment 1: plausible, internally consistent, and untested.
6. **Compute-share illusion.** Even if every compute link were perfect,
   compute is 0.8% of the central scenario's cost of delivery [Q5].
   "Excellent on measured tasks" optimizes the 0.8%.

## 3. Does the guardrail stack actually bound the damage? The arithmetic

Three-point program forecast [Q2] (every prior printed in the script):

| | tokens | cost | agent-hours | reviewer-bound calendar | spec hours |
|---|---|---|---|---|---|
| naive (small-task medians x140) | 89M | $66 | 4.8h (~0.2 agent-days) | "fits trivially" | 0 |
| optimistic priors | 154M | $114 | 10h | 3.5 wk | 70 |
| central priors | 558M | $413 | 31h | **17.6 wk — misses the quarter** | 261 |
| adversarial priors | 4,468M | $3,309 | 210h | **57.1 wk** | 652 |

- **Honest Q4 band width: tokens x29 (154M–4.5B), calendar x16 (3.5–57
  reviewer-bound weeks), cost $114–$3,309** — plus the correlated
  uncertainty on the in-support compute alone: shared sd
  √(0.391² + 0.18² + ln1.5²) = 0.59 → 90% band **x/÷2.7**, and with G3a's
  df=3 meta-uncertainty honestly carried, between x/÷2.3 and **x/÷12.3**
  [Q3]. Idiosyncratic noise after √140 is 0.017 — G3's no-diversification
  rule is doing all the work; without it the band would collapse to
  nonsense (±3%).
- **The naive number is not even in the band** (0.58x the optimistic
  bound [Q2]): extrapolating measured medians is not the optimistic
  scenario, it is *outside the possible range*, because it prices zero
  rework, zero review, zero scope motion, zero out-of-support N.
- **What the gates catch, and what they don't [Q4]:** G1 correctly reports
  measured coverage collapsing from 40% of items to 6–20% of tokens — it
  cannot *fix* the number, but it makes "this forecast is mostly priors"
  unmissable. G2/absorption FIRE at central and adversarial priors (17.6
  and 57.1 wk vs 13; demand 27–88 review h/wk vs 20 declared) — but at
  the optimistic prior (0.5 review h/item) they PASS, and **no current
  measurement contradicts an optimistic review prior**. The calendar gate
  is only as honest as its least-measured input. Same for G1: it keys on
  *declared* item sizing, and the corpus's own pinned result is that a
  10x under-declared backlog is undetectable without measured actuals.
  So: the gates bound the *presentation* (they force the band and the
  coverage statement into view) and the per-link ledger bounds the
  *duration* of an in-flight error (N and tok/req are observable from the
  first real items; review time from the first PRs) — but nothing bounds
  a plan-time single number if its author chooses friendly priors.
- **Failure-mode ranking (worst first):** (C1) calendar/human blow-up via
  review priors — 16x injectable, gate passes under optimistic priors,
  only instrumentation closes it; (C2) N-extrapolation — 3–14x on 80–94%
  of tokens, G1's guard depends on unverifiable declared sizing, but the
  deployment ledger catches it within the first handful of real items;
  (C3) rework compounding — up to ~2x on both tokens and review hours,
  invisible to an all-success corpus; (C4) regime drift mid-program —
  1.4x, currently a pure dial; (C5) silent scope shortfall — measured
  precedent (5/5 runs at 0.8), bounded only if delivered-scope is a
  first-class output.

## 4. Verdict

**SPLIT, and conditional on presentation:**

- **SAFE TO PRESENT** for owner approval: (a) the short-horizon stack
  (C6/C7 + ledger + gate, C2d for new repos within 21k–113k LOC) for
  in-support, in-regime work, with C's round-3 caveats and E's downgrades
  attached verbatim (hours OOG claim softened to suggestive; no cross-repo
  C6/C7); (b) the program-level machinery **as a scenario/band engine** —
  seeded MC or the three-point skeleton — provided every output leads
  with: measured-coverage share (6–20% of tokens here), the reviewer-bound
  calendar floor, the full band (x29 tokens / x16 calendar for this
  program), and each policy dial named with its value. That presentation
  answers the owner's question honestly: the model does not *become*
  catastrophically wrong at Q4 scale; it becomes **explicitly mostly
  unmeasured**, and says so.
- **STRUCTURALLY UNSAFE** and blocked until measurements exist: any
  single-number (or narrow-band) Q4 forecast; any program materials citing
  the 0.111/0.195 small-task accuracy without the coverage statement; any
  calendar commitment whose review-service-time prior is not instrumented;
  any cross-repo C6/C7 number; any aggregation that diversifies shared
  factors (√n) — that switch alone turns the honest x/÷2.7–12 into a
  fraudulent ±3%.

**Minimum experiments to convert the dominant priors into measurements**
(first two blocking for any "measured" program-level claim):

1. **E1 — review-loop instrumentation** on a real assisted repo (~30 PRs,
   ≥3 projects): review service time, latency, rounds (q), rework tokens
   (f). Converts the calendar floor and the rework multiplier from policy
   to measurement. Free of agent spend; needs telemetry access.
2. **E2 — instrumented mini-program** (5–10 REAL backlog items end-to-end
   on our repo: spec authoring, agent execution, human review, merge, with
   the ledger on): measures N for unfrozen items, spec-authoring time,
   integration, interference at small scale, and H_sess in one experiment.
   Needs an owner grant (slots 8/8 consumed; expansion currently
   forbidden — this is the ask to bring to the owner).
3. **E3 — repository #3**: unlocks the repo holdout; G3b falsifier;
   G(repo)-increment discriminator (C round-3 §5's blocking gap).
4. **E4 — N-scaling probe** (one task authored to need N≈40–80): tests
   linear-in-N and the session-budget invariant beyond support.
5. **E5 — regime sentinel**: re-run one frozen task group on each agent
   version change (~$1/run at measured costs); prices G3c and retires the
   policy dial with data.

The stack is the best-evidenced forecaster this program has produced, and
the honest statement of its Q4 competence is: **measured to ±12% on 6–20%
of the problem, priored to x29 on the rest, with the gates able to force
that sentence into view — and unable to improve it.**

---

---

# AMENDED — round 4b (E's attack accepted in full; sections above are
# preserved as history and superseded where this section says so)

Amendment date: 2026-08-15. Basis: `round4/agent-E-crosshorizon-attack.md`
(verdict REVISION + one structural addition; all amendments accepted by the
coordinator). E verified every number above reproduces; the attack landed
on the *labels*, and on one structural hole. The script
`scripts/scratch-b/q4-scenario.ts` is updated in place: a `[LEGACY]` block
still reproduces the original sections above; sections `[Q2A]`–`[Q6]` carry
the amended computation. What E endorsed is kept unchanged: the arithmetic,
the correlation floors (no diversification of shared factors), and the
destruction of the naive anchor as the band's legitimate use.

## A1. STRUCTURAL: the prior-provenance gate (new, G8)

The failure my original stack could not prevent, named by E precisely: **a
gate-compliant plan built on an optimistic review prior** — at 0.5 review
h/item, G2 and the absorption ceiling PASS (3.5 wk vs 13; x0.3 capacity)
and no measurement contradicts the prior. Presentation discipline was my
only defense, and this program's own history (the 152x miss was internally
consistent and plausibly labeled) is the evidence that labeling discipline
does not survive an owner deadline.

**G8 — prior-provenance gate (DRIVER_INTEGRITY-style, enforceable now):**
while the program's *binding-constraint link* carries provenance
PRIOR/POLICY — today that is review service time per item, until E1
exists — the engine **REFUSES to emit any calendar or total-delivery-cost
output**, banded or not. It emits instead: (a) the compute band (measured
links, with bands) — still allowed; (b) the feasibility screen (review
demand as a multiple of declared capacity, with its understatements named);
(c) the measurement demand that would flip the link to MEASURED and unlock
the refused outputs. Same enforcement mechanism as `assertDriverIntegrity`:
a structural check on provenance fields, not a convention. `[Q4A]` shows
the gate firing on the Q4 scenario: calendar REFUSED, compute band emitted
($56–$7,044), screen x0.1/x2.7/x10.0, demand = E1/E2. This closes
catastrophe path C1 without waiting for E1 — the engine can no longer
certify a calendar it has no measured basis to certify.

## A2. The band, relabeled and recomputed [Q2A][Q3A]

The original "honest band: x29 tokens / x16 calendar" is withdrawn as a
label. It was a **lower bound on honest width**, and three of its inputs
were mis-set (E §1, all accepted):

- **Review priors re-derived.** Production's `avgReviewHoursPerAiPacket=3`
  is a benchmark — a CENTRAL prior, not an adversary. Amended three-point:
  optimistic 0.2 h (production's own `reviewFraction` ≈ 10% of a 2h item),
  central 3.0 + 0.7x1.5 = 4.05 h/item, adversarial 6.0 + 2x3.0 = 12
  h/item (an ordinary bad quarter, per E — two extra rounds at 3h on
  security-relevant changes).
- **`regimeDrift` removed from band inputs.** It is my own G3c policy
  dial; setting it to 1.4 inside something labeled "honest band" was
  exactly the friendly-prior move I warned against. All band runs now
  carry it at 1.0; it is reported only as a named dial.
- **Out-of-support tokens/request unfrozen.** Holding N=150 items at
  in-support per-request size assumed away H_sess (multi-session context
  re-establishment — unmeasured, experiment ungranted) and large-item
  exploration budgets. Amended: 49k/65k/100k, with the widening labeled
  as unmeasured.
- **The G3 measured correlated width is COMBINED, not printed beside.**
  Measured components only (0.391 between-group + 0.18 cross-context;
  G3c excluded): x/÷2.03 (df=3 CI ends x/÷1.60 to x/÷11.24).

Amended results [Q2A][Q3A]: prior span on tokens 154M–4,684M (**30.5x**);
combined with the measured correlated span (x4.1 low-to-high): **76M–9,509M
= AT LEAST x126 wide, before the G3c policy dial**. Compute cost band
$56–$7,044. The naive anchor (89M, $66, 4.8 agent-hours) still sits at
0.58x the optimistic bound — below the band entirely — which remains the
band's most important single output.

**Calendar: no band is published.** Under G8 the calendar output is
REFUSED (binding link is PRIOR). What is published is the feasibility
screen: review demand x0.1 / x2.7 / x10.0 of declared capacity
(opt/central/adv) — reviewer-bound under all non-optimistic priors — with
its understatements stated: the screen contains **no DAG critical path, no
review queue latency, no human-item load on the same two reviewers, and no
scheduling of the 70–652 spec-authoring hours**, so it is itself a lower
bound on calendar need (my own G2 defines calendar as the max of the DAG
and capacity terms; the original section computed only the capacity term
and must not be quoted as "the calendar").

Scope note kept from E §5: round-2 B5's "58–347x review capacity" is
per-agent *saturation* (one agent, 8 active h/day, continuous); this
document's x2.7–10.0 is a 140-item *program* spread over 13 weeks.
Different denominators; both correct; quote them only with their regimes.

## A3. Corrections of record

- **"Nothing measured beyond ~N=31" is wrong: the measured support ends at
  N=18** (eligible implementer requests, corpus-v2 [Q0]). 31 is not a
  measured N under any row. All linear-in-N and per-request statements are
  bounded by N≤18.
- **The "6–20% of tokens" coverage figure is demoted to an illustration.**
  E is right that it is priors quoting priors: `inSupportShare=0.4` is
  assumed, and the token share is driven by `nOutSupport`, the widest
  prior in the table. The robust form, which survives any plausible
  prior [Q5A]: for measured links to cover even 50% of program tokens,
  out-of-support items would need N ≈ 7.3 — at the measured minimum and
  absurd for larger items — so **measured links cover a minority of
  program tokens under any plausible prior, and the in-support
  classification itself is unverifiable at plan time** (G1 keys on
  declared sizing; a 10x under-declared backlog is undetectable — the
  corpus's own pinned result). Illustrative numerals under these priors:
  20%/10%/4% (opt/central/adv).

## A4. Amended verdict

**SPLIT survives only in this narrowed form:**

- **SAFE TO PRESENT — three sanctioned outputs, and only these** (E §3):
  1. **Compute-budget cap**: the combined band tops at ~$7k; "cap agent
     compute at $10k for the quarter" is a safe, real decision.
  2. **Binding-constraint identification with sensitivity ranking**:
     reviewer-bound under every non-optimistic parameterization; review
     service time ≫ N-extrapolation ≫ rework. "Do not commit to Q4
     without instrumenting review or adding review capacity" follows
     robustly.
  3. **Destruction of the naive anchor**: the extrapolated small-task
     number is below the honest band's optimistic edge; presenting the
     band misleads strictly less than silence, because silence lets the
     naive number win by default.
- **REFUSED BY THE ENGINE (not merely labeled): calendar and
  total-delivery-cost outputs**, until E1 flips the review-service link to
  MEASURED (G8). This replaces the original verdict's
  "presentation-conditional" safety, which E correctly showed reduces to
  labeling discipline under deadline pressure.
- Minimum experiments unchanged (E1 review instrumentation and E2
  instrumented mini-program blocking; E3 repo #3, E4 N-scaling probe,
  E5 regime sentinel hardening), with E1 now also the gate key that
  unlocks calendar output.

The amended owner sentence (E's formulation, adopted): **"Measured to
±12% on a minority of the problem; the rest is priors whose honest range
is AT LEAST x30 on its own and at least x126 once measured correlated
uncertainty is combined; the binding constraint is review capacity, which
no current measurement prices; the engine will cap your compute budget
and rank your measurements — and it will refuse to date your quarter
until review time is instrumented."**
