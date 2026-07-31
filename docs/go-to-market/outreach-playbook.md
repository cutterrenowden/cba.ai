> **HISTORICAL — PRE-PIVOT MATERIAL (July 18-19, 2026). NOT the current strategy.**
> This document targets the pre-pivot ICP (US software agencies, 10-30 engineers,
> proposal pricing). ARCHITECT has since repositioned to **capacity planning for
> hybrid human + AI engineering teams** (buyer: VP Engineering/CTO at 50-500-engineer
> product companies). The current strategy source of truth is
> [`docs/strategy/hybrid-capacity-planning.md`](../strategy/hybrid-capacity-planning.md).
> Kept for its research method (falsifiable hypotheses, kill criteria) and prospect data.

# ARCHITECT — Outreach Playbook

Companion to [pilot-prospects.md](./pilot-prospects.md) (who to contact) and
[demo-playbook.md](./demo-playbook.md) (what to show them). Written July 18, 2026.

**The offer everywhere:** a **free 4-week pilot** — we onboard them hands-on, AI spend is
capped by our per-org usage policy (~$25/month, see `docs/pilot-onboarding.md`), Jira is
optional (pasted/structured backlog works with zero integration), and they keep the reports.

---

## 1. Channel strategy

### 1.1 Warm introductions (highest conversion — always check first)

- Before any cold touch, map 1st/2nd-degree LinkedIn connections to the prospect's named
  decision-maker; ask the mutual for a two-line forwardable intro.
- Sources of warm paths we already have: former colleagues, investors/advisors, the
  cofounder's network, and any early users. Maintain a "who knows whom" column in the CRM.
- Ask format (send the mutual something forwardable): "We built a planning tool that turns a
  backlog into ranked staffing scenarios (AI vs. seniors vs. interns) with cost ranges.
  I think {Name} would find it useful — could you forward this?"

### 1.2 LinkedIn (primary cold channel for this list)

- Most P1 decision-makers are content-active (Test Double insights, thoughtbot blog,
  Cuttlesoft founder talks, funding-announcement posts). **Comment substantively first**,
  then connect with a note, then DM. Never pitch in the connection request.
- DM structure: 1 personalized line (their words, not ours) → 1 sentence on what ARCHITECT
  does → 1 concrete ask (15-min look at their own numbers). Under 90 words.
- Cadence: comment day 0 → connect day 1–2 → DM day 3–5 → one follow-up 5 business days
  later → stop (move to email or park for 60 days).

### 1.3 Cold email (contact forms and published addresses only)

- We only email institutionally published addresses (Drexel, Northeastern, MLH) or use
  companies' own contact forms. No scraped or pattern-guessed addresses.
- Subject lines that fit this list: "staffing math for {Company}'s next cohort",
  "AI vs. hire — with actual numbers", "congrats on the raise — a planning tool for the
  hiring you announced".
- One email + one follow-up ("bumping this — 2-line summary") after 5 business days. Stop
  after two touches.

### 1.4 Founder and engineering-leader communities

- **Hacker News**: a "Show HN" for the public sample analysis on the marketing site
  (`/sample-analysis`) — deterministic planning math is HN-friendly; be explicit about the
  decision-support-only boundary.
- **Indie Hackers / agency-owner communities** (e.g., agency Slack/Discord groups, Bureau of
  Digital events): post the "how many interns can your mentor hours actually support?"
  worked example, not a product pitch.
- **r/ExperiencedDevs, r/EngineeringManagers, Rands Leadership Slack**: participate in
  AI-staffing threads with the worked example; link only when asked or in profile.

### 1.5 Accelerators and university networks

- Offer accelerators a **cohort workshop** ("Staffing your roadmap with AI in the mix",
  45 min) plus free pilots for portfolio companies — this is a program perk for them, not a
  vendor pitch. Start with Techstars Anywhere (remote logistics are trivial) and Techstars
  Workforce Development (thesis match).
- Offer co-op offices (Drexel Steinbright, Northeastern) a **capacity one-pager for their
  employer partners**: "how many co-ops can a 10-person team actually mentor?" — they send it
  to employers; employers call us.
- MLH Fellowship: propose the capacity math for their own pod planning, free, in exchange for
  a mention to partner companies.

### 1.6 In-person events (opportunistic, low-volume)

- Regional, cheap, ICP-dense: Midwest dev-shop circuit (Grand Rapids/Ann Arbor — Atomic
  Object's backyard; Dayton — Sparkbox), Philly tech (Technical.ly events — Guthrie AI's
  scene), NYC founder events (ERA, Techstars NYC demo days — attend, don't sponsor).
- Rule: demos on a laptop with the seeded demo tenant (see
  [demo-playbook.md](./demo-playbook.md)); collect a specific follow-up ("send me the
  intern-capacity example") rather than a generic "let's stay in touch."

---

## 2. Outreach templates (top three segments)

### Template A — Agencies / dev shops (LinkedIn DM or contact form)

> Hi {FirstName} — {one line referencing their specific public trigger: apprenticeship
> cohort, AI blog post, capacity constraint}.
>
> We built ARCHITECT: it takes a backlog (paste it in — no integration needed) plus your team
> and rates, and returns ranked staffing scenarios — AI-heavy, senior-led,
> apprentice-friendly — each with optimistic/expected/pessimistic cost and timeline ranges
> and the policy limits shown (e.g., security-sensitive work never assigned to AI).
>
> Agencies use it to price engagements and to size intern cohorts against real mentor hours.
>
> Would a 15-minute look at one of your actual projects be worth it? Free 4-week pilot,
> we do the onboarding, no strings.

### Template B — Seed-stage startups / studios (LinkedIn DM, timed to a raise)

> Congrats on the round, {FirstName} — saw you're {their stated plan, e.g., "adding six
> engineering roles in Philly"}.
>
> Before you lock the hiring plan: ARCHITECT turns your roadmap + team into ranked staffing
> scenarios — founding engineers vs. contractors vs. AI-agent-heavy — with
> optimistic/expected/pessimistic cost and runway impact for each, computed deterministically
> (the LLM never does the math).
>
> 15 minutes with your actual roadmap? Free 4-week pilot; you keep the analysis either way.

### Template C — Accelerators / universities / fellowships (email)

> Subject: a staffing-planning perk for your {cohort / employer partners}
>
> Hi {Name / team} — every {founder in your cohort / employer in your co-op network} faces
> the same question this year: how much of the roadmap goes to AI agents, how much to
> senior engineers, and how many {interns / co-ops / fellows} can the team actually mentor?
>
> ARCHITECT computes the answer: ranked staffing scenarios with cost/timeline ranges, mentor
> and review capacity limits, and an audit trail. Humans make the calls; it does the math.
>
> We'd like to offer {program} a 45-minute workshop plus free 4-week pilots for your
> {companies / employer partners}. Zero cost to you — it makes your program more valuable.
> Open to a short call?

---

## 3. Likely objections and concise responses

| Objection | Response |
|---|---|
| "AI tools guess at numbers — I can't put that in front of a client." | The LLM never produces a number. Every figure is computed by a deterministic engine from your rates and estimates; recomputes don't even call the model. You can trace any number to its inputs. |
| "We don't use Jira." | You don't need it. Paste the backlog or import structured items; Jira sync is an optional upgrade. |
| "Is this deciding who we hire or fire?" | No — it's decision support with hard boundaries: no automated hiring decisions, no protected traits, human review required on staffing-affecting plans, export blocked until review resolves. |
| "Our estimates are garbage; the output will be too." | That's what O/E/P ranges and sensitivity analysis are for — it shows which single assumption flips the recommendation, so you know exactly which estimate is worth improving. |
| "We already do this in a spreadsheet." | So did every pilot user. The spreadsheet doesn't enforce mentor-capacity limits, security policies on AI assignment, or give you six ranked scenarios per re-plan in seconds. Bring your spreadsheet to the demo and we'll compare. |
| "What does it cost after the pilot?" | The pilot is free with capped AI spend. If it's useful, we'll agree pricing together as an early customer — pilot users get preferred terms. (Don't invent a price sheet on the call.) |
| "Is our data safe? What do you send to the LLM?" | Per-tenant isolation, credentials encrypted at rest (AES-256-GCM), audit logs store counts and hashes rather than issue bodies, and labor rates are excluded from prompts unless you opt in. Jira/structured paths use no LLM at all. |
| "We're too busy this quarter." | The onboarding is ours to do: you give us a backlog export and 30 minutes; the first analysis lands the same week. |

---

## 4. First-week outreach plan (first 10 prospects, in order)

Rules: max 3 new touches/day so each is genuinely personalized; log every send; check for a
warm path before each cold touch; recalibrate messaging after the first 5 responses/silences.

| Day | # | Prospect | Person | Exact next action | Personalized opening line |
|---|---|---|---|---|---|
| Mon | 1 | Guthrie AI | Ted Baumgardner (CEO) | LinkedIn DM (Template B) referencing the July 13 Technical.ly piece; connect-note first if not 2nd-degree | "Congrats on the $4M — six new Philly roles while your product proves contractors can bid 70% more *without* new full-time staff; want to run your own hiring plan through that same human-vs-software math?" |
| Mon | 2 | Test Double | Jonathon Baugh (Sr. Client Partner) | Comment substantively on the "shifting talent equation" post today; connect tomorrow; DM (Template A) day 3 | "Your line 'who becomes the next generation?' is the exact question we compute — mentor hours vs. cohort size, deterministically." |
| Mon | 3 | Cuttlesoft | Frank Valcarcel (co-founder/Ops) | LinkedIn DM (Template A); mention Denver + 11-engineer capacity reality | "With eleven engineers, one mis-scoped build eats a quarter — we turn 'can we take this on?' into six ranked scenarios with O/E/P ranges." |
| Tue | 4 | ThinkNimble | Neil Shah (CEO) | LinkedIn DM (Template A) with the miniCTO/white-label angle | "Your miniCTO clients ask 'AI or hire?' weekly — ARCHITECT gives you the defensible O/E/P answer to sell under your own advice." |
| Tue | 5 | Cleatus | Yigit Guney (CEO) | LinkedIn DM (Template B) referencing 20→30 headcount plan from the Technical.ly piece | "Growing 20→30 while building agentic AI — which of those ten roles do your own agents offset? We compute that, with ranges." |
| Tue | 6 | Niteshift | Sajid Mehmood (CEO) | LinkedIn DM (Template B variant with partnership angle) | "Teams adopting your agent cloud still need to decide *how much* work to route to agents vs. people — we built the decision layer; worth comparing notes?" |
| Wed | 7 | Blackburn Labs | Rob Blackburn (CEO/CTO) | LinkedIn DM (Template A); healthcare/compliance audit-trail angle | "You personally price every regulated build — ARCHITECT gives you the O/E/P math plus an audit trail your healthcare clients will actually accept." |
| Wed | 8 | Atomic Object | Accelerator/leadership via [contact page](https://atomicobject.com/contact) | Email via contact form (Template A) referencing the 2026 Accelerator cohorts | "You're onboarding 2026 Accelerator cohorts in three cities — we compute how many accelerators your mentor hours support per team, before the cohort is sized." |
| Thu | 9 | 8th Light | Apprenticeship/leadership via site + LinkedIn | Contact form (Template A) + comment on a recent apprenticeship post | "Three cohorts a year means three times a year you argue about cohort size vs. mentor capacity — we make it a computed answer." |
| Thu | 10 | Techstars Anywhere | Kerty Levy (Managing Director) | LinkedIn DM (Template C condensed) proposing a remote cohort workshop | "One 45-minute workshop and every founder in your next cohort leaves with a computed staffing plan — AI vs. hires vs. interns — for their post-Techstars quarter." |
| Fri | — | All of the above | — | Log responses; send the two scheduled follow-ups (Test Double DM, any bounced forms); prep week-2 batch (thoughtbot, Sparkbox, Detroit Labs, Branger_Briz, High Alpha) | — |

**Week-1 success bar:** 10 first touches, ≥3 replies, ≥1 demo booked. If <2 replies by
Friday, rewrite openers (shorter, more of *their* words) before starting week 2 — don't just
add volume.
