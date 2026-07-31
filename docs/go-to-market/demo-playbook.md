> **HISTORICAL — PRE-PIVOT MATERIAL (July 18-19, 2026). NOT the current strategy.**
> This document targets the pre-pivot ICP (US software agencies, 10-30 engineers,
> proposal pricing). ARCHITECT has since repositioned to **capacity planning for
> hybrid human + AI engineering teams** (buyer: VP Engineering/CTO at 50-500-engineer
> product companies). The current strategy source of truth is
> [`docs/strategy/hybrid-capacity-planning.md`](../strategy/hybrid-capacity-planning.md).
> Kept for its research method (falsifiable hypotheses, kill criteria) and prospect data.

# ARCHITECT — Live Demo Playbook (10–15 minutes)

Companion to [pilot-prospects.md](./pilot-prospects.md) and
[outreach-playbook.md](./outreach-playbook.md). The demo runs on the real product
(`/planning/**` in the client app) against a seeded demo tenant — never against a
prospect's production data.

> **Prep rule:** run the full flow on the demo tenant the morning of every demo and write
> down the actual computed numbers. All figures in this document are **illustrative
> approximations** for shaping the story; on the call, only ever read numbers off the live
> screen. (See `docs/pilot-onboarding.md` for tenant provisioning; the local seed is for
> local demos only.)

---

## 1. Opening problem statement (minute 0–2)

> "Every engineering leader is being asked the same question this year: how much of the
> roadmap should go to AI agents, how much to senior engineers, and whether juniors or
> interns still make sense. Today that decision is made with a gut call and a spreadsheet —
> backlog in one tool, capacity assumptions in another, cost model in someone's head.
>
> ARCHITECT puts them in one place: it takes your backlog and your team, and returns ranked
> staffing scenarios — each with optimistic/expected/pessimistic cost and timeline ranges,
> hard policy limits, and an audit trail. The AI never does the math: every number comes from
> a deterministic engine, so you can defend it to a client, a CFO, or a board."

One sentence of boundary-setting (it builds trust and pre-empts the compliance objection):

> "And to be clear about what it is *not*: it doesn't make hiring decisions, it never touches
> protected traits, and staffing-affecting plans require human review before a report can
> even be exported."

## 2. Discovery questions (minute 2–4, before showing anything)

Ask 3–4 of these, chosen by segment; use their answers to pick what to emphasize:

1. "Walk me through the last time you had to decide staffing for a project — what did you
   use, and how long did it take?" *(baseline pain)*
2. "Where does your backlog live, and how good are your effort estimates, honestly?"
   *(tells you: Jira vs. pasted import; how hard to lean on sensitivity analysis)*
3. "Are AI coding agents in your delivery mix today? Is there work you'd never give them?"
   *(sets up policy gates)*
4. (Agencies) "When you price a fixed-bid project, how do you decide seniors vs. juniors vs.
   AI on it — and who signs off?" *(maps to scenario cards + review flow)*
5. (Agencies with programs) "How do you decide apprentice/intern cohort size against mentor
   time?" *(sets up mentor-capacity bottleneck moment)*
6. (Startups) "What does your hiring plan look like for the next two quarters, and what
   would make you change it?" *(sets up recompute what-ifs)*
7. "If a tool handed you a staffing plan, what would it need to show for you to trust it?"
   *(almost always: 'where the numbers came from' — the deterministic story)*

## 3. The demo scenario (fully populated)

**Story:** "Meridian Web Co." — a 9-person dev shop that just won a **client-portal rebuild**
with a **$250,000 budget** and a **12-week deadline**, while deciding whether to onboard
**two fall interns** and how much work to give **AI coding agents**.

### 3.1 Company context to import (team, capacity, costs)

Mirrors the shape of `packages/contracts/fixtures/context-complete.json`:

| Resource profile | Headcount | Availability | Expected hourly cost (O/E/P) | Capacity notes |
|---|---|---|---|---|
| Senior engineers | 2 | 80% | $95 / **$110** / $130 | 4 mentor h/wk + 6 review h/wk each |
| Mid-level engineers | 3 | 85% | $70 / **$82** / $95 | 3 review h/wk each |
| QA engineer | 1 | 90% | $55 / **$65** / $78 | test automation |
| Interns (planned, fall cohort) | 2 | 100% | $20 / **$25** / $35 | not yet allocated |
| AI coding agents | 4 concurrent | 100% | metered usage, not hourly | code/test generation, refactoring |

Org facts: goals ("Ship client portal v2 before the fall conference"), budget $250k, deadline
12 weeks, risk tolerance **medium**, AI usage policy (code/test/doc generation allowed **with
review**; no customer PII; **no AI on security-sensitive work**), mentor capacity
**8 h/week**, review capacity **15 h/week**, historical velocity 11 items/week, rework rate
12%, and one honest scar: "Q1 billing migration shipped 3 weeks late due to review
bottleneck." That last fact makes the room nod.

### 3.2 Backlog to enter (structured items, O/E/P hours)

Ten items — realistic, dependency-linked, with two deliberately spicy ones (high security,
high blast radius) so the policy gates fire on screen:

| Key | Title | O / E / P hours | Flags |
|---|---|---|---|
| POR-1 | Auth + session management on new identity service | 40 / 64 / 104 | security: **high**, blast radius: **high** |
| POR-2 | Tenant onboarding and roles/permissions | 32 / 48 / 80 | security: medium |
| POR-3 | Dashboard widget grid with saved layouts | 48 / 72 / 120 | frontend |
| POR-4 | Usage-report exports (CSV/PDF) | 16 / 28 / 48 | backend, reports |
| POR-5 | Billing integration with legacy SOAP service | 40 / 60 / 110 | blast radius: **high**, domain-risky |
| POR-6 | Notification center (email + in-app) | 24 / 36 / 60 | full-stack |
| POR-7 | Admin audit-log viewer | 16 / 24 / 40 | backend |
| POR-8 | Design-system component migration | 32 / 48 / 72 | frontend, AI-suitable |
| POR-9 | Test-suite hardening + e2e coverage | 24 / 40 / 64 | AI-suitable |
| POR-10 | Docs + onboarding guides | 12 / 20 / 32 | AI-suitable |

Totals: **284 / 440 / 730 hours** — big enough that staffing mix visibly moves cost and
timeline, small enough to read on one screen.

### 3.3 Expected ARCHITECT outputs (what the room should see)

*Illustrative — record the engine's real numbers in prep; never quote these on the call.*

- **Six named scenario cards** — cheapest, fastest, balanced, AI-heavy, engineer-heavy,
  intern-friendly — each with O/E/P **cost** (engineer-heavy in the rough neighborhood of
  $40–70k for this backlog; AI-heavy meaningfully cheaper on direct cost but with more
  review hours; intern-friendly cheapest per hour but longest duration) and O/E/P
  **duration** against the 12-week deadline.
- **Policy gates firing visibly**: AI assignment on POR-1 **rejected** ("security-sensitive
  work assigned to AI; company policy does not allow this"); interns on POR-1/POR-5
  **rejected** (high blast radius); a 3-intern variant rejected for **mentor capacity
  exceeded** (needs >8 h/week). Rejected scenarios stay on screen with reasons — that's a
  feature, not a failure.
- **Capacity view**: reviewer utilization near its 15 h/week limit on AI-heavy plans —
  echoing their own "review bottleneck" history fact.
- **Sensitivity drivers**: which single assumption (effort multiplier, review capacity,
  senior rate) flips the top recommendation.

## 4. Exact feature flow (minute 4–12)

| Min | Screen | What to do | What to say |
|---|---|---|---|
| 4–5 | `/planning/context` | Show completeness score, provenance chips, missing/contradictory facts | "Every fact is tagged with where it came from and when. The engine tells you what's missing instead of guessing." |
| 5–6 | `/planning/capacity` | Show utilization, mentor/reviewer bottlenecks, supported intern range | "Before we plan anything: here's how many interns this team can actually mentor. This is computed, not vibes." |
| 6–8 | `/planning/analyses/new` | Structured-items tab, pre-filled with the 10 items above; point at the backlog-text tab ("paste from anywhere — no integration needed") and the Jira tab | "Three ways in. For the pilot you can literally paste your backlog." |
| 8–10 | `/planning/analyses/[id]` | Walk the scenario cards top to bottom; open one rejected candidate and read the rejection reason aloud | "Six plans, ranked. And look — it *refuses* to put AI on the auth work, because your policy says so. It shows its work when it says no." |
| 10–12 | Recompute panel | Live what-if: deadline 12 → 8 weeks, then budget $250k → $180k; recompute | "Instant, and it never calls the AI — same inputs, same answer, every time. This is the conversation you have when a client squeezes the timeline." |
| 12–13 | Review panel + Reports | Show "requires human review" chip, approve as reviewer, export report | "Staffing-affecting plans are export-blocked until a human signs off. The audit log has every change. This is what you show a client or a compliance reviewer." |

Timing leaves 2–3 minutes of slack — spend it wherever their discovery answers pointed.

## 5. Key value points to emphasize (weave in, don't list)

1. **Deterministic math** — the LLM only normalizes text; every number is recomputable and
   traceable. (Their trust question from discovery.)
2. **Ranges, not point estimates** — O/E/P everywhere; bad estimates degrade gracefully and
   sensitivity analysis shows which estimate is worth fixing.
3. **Policy gates with reasons** — security, blast radius, mentor capacity, budget, deadline;
   rejections are explained, not hidden.
4. **Human-in-control by construction** — review gates, export blocking, audit trail; no
   automated employment decisions, ever.
5. **Zero-integration start** — paste a backlog today; Jira sync when they want it.
6. **Repeatable** — recompute a plan in seconds when the client changes the deadline. The
   spreadsheet can't do that.

## 6. Questions to ask after the demo

1. "Which of those six scenarios is closest to what you'd actually do — and what did the
   ranking get wrong?" *(their objections = your onboarding notes)*
2. "What project on your plate right now would you run through this first?"
3. "Whose sign-off would a plan like this need inside your shop?" *(finds the real reviewer)*
4. "What number on that screen would you have to trust before you'd show it to a client?"
5. "If this saved you one bad staffing call a quarter, what's that worth?" *(anchors future
   pricing without quoting one)*
6. "Anything you saw that you'd consider a dealbreaker?"

## 7. Pilot offer and next step (minute 14–15)

> "Here's the offer: a **free 4-week pilot**. We provision your workspace, we do the
> onboarding with you — one 30-minute session to load your context and a real backlog — and
> AI spend is capped by policy so there's no surprise bill. You run real analyses on real
> projects; you keep every report. At the end of week 4 we review together what it changed."

**The close (one concrete ask):** "Send me one backlog export — CSV, Jira, or literally
pasted text — and 30 minutes on your calendar this week, and you'll have your first analysis
before Friday."

Then follow the operator checklist in `docs/pilot-onboarding.md` (provision → credential
handover → optional Jira connect → first analysis walkthrough).

## 8. What success means at the end of the 4-week pilot

Agree on these *at kickoff*, in writing, with the pilot admin:

| # | Success criterion | Measured by |
|---|---|---|
| 1 | Context imported to ≥70% completeness with real team profiles and rates | Context hub completeness score |
| 2 | ≥3 analyses run on **real** backlogs (not demo data), ≥1 via each input path they care about | Analyses list / audit log |
| 3 | ≥1 recompute what-if used in an actual decision conversation (client quote, hiring plan, cohort sizing) | Named decision, admin confirms |
| 4 | ≥1 plan taken through review → approved → exported report shared internally or with a client | Reports page / audit log |
| 5 | Decision-maker can state one decision ARCHITECT **changed or confirmed with evidence** | Exit interview |
| 6 | They agree to (a) discuss paid terms and (b) a reference call or short written quote | Exit interview |

If 1–4 are met but 5–6 aren't, treat it as a product-gap interview, not a lost deal: ask
"what would the plan have needed to show?" and feed it into the roadmap. If 1–2 aren't met by
the end of week 2, intervene — pilots die from un-imported context, not from disagreement
with the math.

## 9. Demo data recommendation (summary)

The most convincing configuration, per Section 3:

- **An agency-shaped tenant** ("Meridian Web Co.") — the top segment sees itself immediately;
  startups map to it trivially ("your roadmap instead of a client project").
- **9-person team + planned interns + AI agents** with distinct hourly-cost triplets — makes
  the scenario cards visibly diverge on cost *and* duration.
- **A 10-item, ~440-expected-hour backlog with two policy tripwires** (high-security auth,
  high-blast-radius billing) — guarantees on-screen rejections with readable reasons, which
  is the single most memorable demo moment.
- **Tight-but-feasible constraints** ($250k / 12 weeks) so the recompute what-ifs (8 weeks,
  $180k) produce a dramatic, explainable shift — including a "no viable plan" empty state on
  the harshest override, which demonstrates honesty rather than failure.
- **One painful history fact** ("Q1 shipped 3 weeks late — review bottleneck") that the
  capacity screen then quantifies. Prospects trust a tool that surfaces their own scar tissue.
