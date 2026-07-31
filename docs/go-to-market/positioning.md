> **HISTORICAL — PRE-PIVOT MATERIAL (July 18-19, 2026). NOT the current strategy.**
> This document targets the pre-pivot ICP (US software agencies, 10-30 engineers,
> proposal pricing). ARCHITECT has since repositioned to **capacity planning for
> hybrid human + AI engineering teams** (buyer: VP Engineering/CTO at 50-500-engineer
> product companies). The current strategy source of truth is
> [`docs/strategy/hybrid-capacity-planning.md`](../strategy/hybrid-capacity-planning.md).
> Kept for its research method (falsifiable hypotheses, kill criteria) and prospect data.

# ARCHITECT — Positioning (v1)

**Initial market: US software agencies and development shops with roughly 10–30 engineers.**
Built on [pilot-prospects.md](./pilot-prospects.md), [outreach-playbook.md](./outreach-playbook.md),
and [demo-playbook.md](./demo-playbook.md). Written July 18, 2026. This is a hypothesis
document — Section 12 defines the evidence that validates or kills it.

---

## 1. The single highest-priority customer problem

**An agency owner must commit to a price, a deadline, and a staffing mix before the work
starts — and a wrong guess comes straight out of margin.** With 10–30 engineers there is no
slack: one mis-staffed engagement (too many seniors, an intern on work they can't own, AI
agents on work that then drowns the reviewers) can erase the profit of a quarter. In 2026 the
guess got harder, because "how much of this can AI do?" is now part of every quote and nobody
has defensible numbers for it.

## 2. The exact moment they look for a solution

**A winnable RFP or statement of work is on the table and the quote is due this week.** The
owner opens last quarter's spreadsheet, realizes the rates, the team, and the AI question
have all changed since it was built, and asks in Slack: *"who's actually free for this, and
can we make money at the number they want?"* Secondary versions of the same moment: a client
squeezes the deadline mid-project, or the fall intern-cohort decision lands ("how many can we
actually mentor?").

## 3. What they use today

1. **A pricing spreadsheet** (per-founder, forked per proposal)
2. **Jira / their PM tool** (the backlog, sometimes with estimates)
3. **A planning meeting** (partners + leads, 60–90 minutes per proposal)
4. **ChatGPT** ("draft a staffing plan and estimate for this backlog")
5. **Intuition** (the senior partner's gut, calibrated on past projects)

## 4. Why each alternative is insufficient

| Alternative | Why it fails at this job |
|---|---|
| Spreadsheet | One point estimate, no ranges; doesn't know the team's real availability, mentor hours, or review capacity; silently goes stale; can't generate alternatives — it prices the one plan you already imagined |
| Jira / PM tool | Knows the *work*, not the *economics*: no cost model, no staffing scenarios, no capacity limits, no "can we profitably do this by October" answer |
| Planning meeting | Expensive senior time; output is opinion without an audit trail; can't be re-run when the client counters on price; the loudest estimate wins |
| ChatGPT | Fabricates plausible numbers with no connection to your rates or capacity; different answer every run; no policy enforcement, no review gate, nothing you can show a client or defend later |
| Intuition | Was calibrated on a pre-AI delivery model; can't price "AI-heavy with human review" because nobody has ten years of gut feel for it yet |

## 5. The 30-second pitch

> "You price and staff projects for a living, and the hardest question this year is how much
> of the work AI should do versus your seniors versus a junior. ARCHITECT takes your backlog —
> pasted in, no integration required — plus your team, rates, and policies, and returns six
> ranked staffing plans: cheapest, fastest, balanced, AI-heavy, engineer-heavy,
> intern-friendly. Every plan has optimistic/expected/pessimistic cost and timeline ranges,
> and the math is deterministic — the AI never invents a number. It even refuses plans that
> break your rules, like AI on security-sensitive work, and shows why. Fifteen minutes with
> one of your real projects will tell you if it's useful."

## 6. One-sentence differentiation from ChatGPT

**ChatGPT improvises a different plausible-sounding estimate every time you ask; ARCHITECT
computes every number deterministically from your actual rates, capacity, and policies — same
inputs, same answer, with an audit trail and the ability to say no.**

## 7. Measurable financial value

Reference shop for the arithmetic: 20 engineers, ~$160/hr blended rate, ~15 serious proposals
per year, ~$250k average engagement. **All figures are illustrative models to validate in
pilots (Section 12), not measured claims — do not quote them in marketing until pilots
confirm them.**

| Lever | Model | Illustrative annual value |
|---|---|---|
| Proposal time saved | Planning meeting + spreadsheet forking ≈ 6–10 senior-hours per proposal → ~1 hour of review of computed scenarios. 15 proposals × ~6 h saved × $160/h | **~$14k** direct, plus faster turnaround (quote in days, not weeks) which wins deals |
| Project-margin protection | One mis-staffed $250k engagement slipping 20% on cost ≈ $50k margin loss. If scenario ranges + policy gates prevent one such miss every 1–2 years | **~$25–50k/yr** expected value |
| Avoided over/understaffing | Overstaffing: a senior parked on AI-suitable work ≈ $78/h spread ($160 bill vs. what an agent+review costs). Understaffing: overtime, rework (their own ~12% rework rates), late-delivery penalties | **~$20–40k/yr** on 2–3 corrected allocations |
| Capacity utilization | Knowing mentor/review capacity turns "we can't take this on" into "we can, with this mix" — one additional $250k engagement accepted per year at 30% margin, or one intern cohort sized correctly instead of skipped | **~$75k** upside when it happens |

The honest summary for a prospect: *"if this prevents one bad staffing call or wins you one
extra engagement a year, it pays for itself many times over — and the pilot is free, so you
can check."*

## 8. Use cases

- **Primary — price and staff a new engagement:** backlog in, six ranked scenarios out, with
  O/E/P cost/timeline ranges and policy-checked staffing; the proposal number comes off the
  screen with its assumptions attached.
- **Secondary — mid-project re-plan:** client moves the deadline or cuts budget; recompute
  with overrides (deterministic, seconds, no LLM) and show the client the real trade-off
  curve instead of arguing.
- **Secondary — intern/apprentice cohort sizing:** mentor-hours and review-capacity math
  answers "how many juniors can we actually support this fall?" — the question every
  apprenticeship-running shop (8th Light, Atomic Object, Sparkbox) re-litigates each cohort.

## 9. Top 10 objections and responses

| # | Objection | Response |
|---|---|---|
| 1 | "AI tools make up numbers — I can't put that in front of a client." | The LLM never produces a number. Every figure is computed by a deterministic engine from your rates and estimates; recomputes don't call the model at all. Same inputs, same answer, traceable to source. |
| 2 | "How is this different from asking ChatGPT?" | ChatGPT doesn't know your team, can't enforce your policies, and gives a different answer each run. ARCHITECT computes from your actual capacity and refuses plans that break your rules — and shows why. |
| 3 | "Our estimates are garbage, so the output will be too." | That's why everything is O/E/P ranges, and sensitivity analysis shows which single estimate flips the recommendation — so you know exactly which number is worth improving. |
| 4 | "We already do this in a spreadsheet." | The spreadsheet prices the one plan you already thought of. It doesn't generate six alternatives, enforce mentor capacity or security policy, or re-run in seconds when the client counters. Bring it to the demo and compare. |
| 5 | "We don't use Jira." | Not needed. Paste the backlog or import structured items; the Jira sync is an optional upgrade. |
| 6 | "Is this making hiring/firing decisions?" | No — decision support with hard boundaries: no automated employment decisions, no protected traits, human review required on staffing-affecting plans, export blocked until review resolves. |
| 7 | "Is our client data safe? What goes to the LLM?" | Per-tenant isolation, encrypted credentials (AES-256-GCM), audit logs store hashes not issue bodies, rates excluded from prompts unless you opt in — and the Jira/structured paths use no LLM at all. |
| 8 | "We're too busy to onboard a tool this quarter." | Onboarding is ours: one backlog export and 30 minutes of your time; first analysis lands the same week. That's the whole ask. |
| 9 | "What does it cost after the free pilot?" | Pilot is free with capped AI spend. If it earns a place in your proposal process, we set pricing together as an early customer with preferred terms. |
| 10 | "Our projects are too weird/custom for a generic model." | The model runs on *your* rates, *your* team profiles, *your* policies, and *your* backlog — the engine is generic, the inputs aren't. If a scenario ranks wrong, that disagreement is exactly the calibration conversation the pilot is for. |

## 10. Demo narrative — one question

Frame the entire demo (per [demo-playbook.md](./demo-playbook.md), Meridian Web Co. scenario)
around the sentence, spoken aloud at minute 0 and answered on screen by minute 12:

> **"Can this agency profitably deliver this project by the deadline — and how should it
> staff it?"**

1. **Stakes** (context screen): $250k budget, 12-week deadline, 9-person team, two interns
   pending, AI policy on file. *"This is the bet you're pricing."*
2. **Constraint reality** (capacity screen): mentor hours and review capacity — *"here's what
   this team can actually absorb before we plan anything."*
3. **The answer** (analysis screen): six ranked plans; point at the top card — *"yes, it's
   deliverable, at this cost range, with this mix"* — then at a rejected card — *"and here's
   the plan it refused, because your policy says no AI on the auth work."*
4. **The negotiation** (recompute): deadline 12 → 8 weeks — *"here's what saying yes to that
   client ask actually costs"* — and the harshest override yields "no viable plan," which is
   the honest answer a spreadsheet never gives.
5. **The paper trail** (review + export): reviewer sign-off, gated export — *"this is the
   document you put next to the proposal."*

Every screen must be answering the one question; anything that isn't gets cut from the demo.

## 11. Recommended homepage copy (marketing site)

*Recommendation only — no app changes in this task; current hero is "The Architecture of
Efficiency" with "Analyze Stack" CTA on [apps/marketing](../../apps/marketing/).*

- **Headline:** `Price and staff every project with math you can defend.`
- **Subheadline:** `ARCHITECT turns your backlog and team into ranked staffing plans — AI
  agents, senior engineers, or interns — each with optimistic-to-pessimistic cost and
  timeline ranges, policy checks, and an audit trail. The AI never does the math.`
- **Primary CTA:** `Run a sample analysis` (keeps the existing zero-signup `/sample-analysis`
  demo as the first step)
- **Secondary CTA:** `Get a free 4-week pilot` (routes to `/request-demo`)

## 12. Evidence to collect in the first five pilots

Instrument every pilot (audit log + exit interview) to validate or reject this positioning.
Kill criteria are explicit so we can't rationalize a miss.

| # | Hypothesis from this document | Evidence to collect | Validates if | Rejects if |
|---|---|---|---|---|
| 1 | The trigger is proposal pricing (Section 2) | For each analysis run: what real decision was it for? (exit interview + goal field) | ≥3 of 5 pilots run analyses tied to a live proposal or client re-negotiation | Most usage is curiosity/cohort-only, or none ties to a priced decision |
| 2 | Proposal time actually drops (Section 7) | Before/after: hours from "RFP received" to "quote sent" on one proposal per pilot | Median ≥50% reduction reported | No pilot can name a proposal it accelerated |
| 3 | Scenario output changes decisions, not just documents them | "Did the ranking change or confirm-with-evidence your staffing mix?" per analysis | ≥2 pilots name a decision the scenarios *changed*; ≥4 name one confirmed with evidence | Users always staff exactly what they'd have done anyway and can't cite the numbers |
| 4 | Policy gates are a selling point, not friction | Count rejected-scenario views; ask "did a rejection ever save you from something?" | ≥1 concrete "it stopped us / armed us with the client" story | Users disable/ignore rejections or call them noise |
| 5 | Ranges beat point estimates for client conversations | Was an exported report (with O/E/P ranges) shown to a client or partner? | ≥2 pilots share a report externally | Reports never leave the building; users ask for single numbers |
| 6 | Pasted/structured import is enough (Jira optional) | Input-path mix per pilot (audit log) | ≥3 pilots reach value without Jira connect | Pilots stall specifically waiting on Jira/integration gaps |
| 7 | The buyer is the owner/partner (not a PM) | Who ran analyses, who reviewed, who read reports (roles in audit log) | Owner/partner personally in the loop in ≥3 pilots | Usage delegated entirely to a PM with no owner engagement |
| 8 | Willingness to pay exists at agency margins | Exit interview: "would you pay? anchor a range yourself" + reference willingness | ≥3 of 5 agree to paid-terms discussion; ≥2 give a reference | ≤1 would pay anything; value framed as "nice to have" |
| 9 | Estimate quality doesn't block value (Section 9, #3) | Do users engage sensitivity drivers after a "garbage-in" complaint? | Sensitivity view used and cited in ≥2 pilots | Pilots abandoned citing estimate quality despite ranges |
| 10 | The 10–30-engineer agency is the right beachhead | Fit friction notes per pilot vs. the two startup-segment pilots (if any) | Agency pilots hit success criteria (demo-playbook §8) at ≥ the rate of non-agency pilots | Agencies churn while startups/studios engage — re-segment |

**Review checkpoint:** after pilot #5 (or 90 days, whichever first), score this table,
rewrite Sections 1–7 with measured numbers where hypotheses held, and re-cut the prospect
tiers in [pilot-prospects.md](./pilot-prospects.md) where they didn't.
