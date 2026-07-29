# ARCHITECT client UX redesign — audit and results

> **Historical (July 19, 2026, pre-pivot).** The organizing question below
> reflects the pre-pivot agency framing; the current strategy is
> [`docs/strategy/hybrid-capacity-planning.md`](../strategy/hybrid-capacity-planning.md).
> The audit's structural findings and before/after screenshots remain valid.

July 19, 2026. Product-usability/onboarding redesign of `apps/client`: same backend, same
API contracts, same RBAC/review/audit behavior, same black/white/gold identity — reorganized
around the one question every page must serve: **"Can we profitably deliver this project,
and how should we staff it?"**

Screenshots: [`screenshots/before/`](./screenshots/before) vs [`screenshots/after/`](./screenshots/after)
(1440px, seeded local tenant, manager role).

---

## 1. UX audit (before)

| # | Issue | Evidence (before) |
|---|---|---|
| 1 | **First screen fails the 10-second test.** Post-login `/dashboard` was a white page titled "Dashboard" with three near-zero counters and two bare lists. No product name, no value statement, no obvious first action. | `before/dashboard.png` |
| 2 | **Two competing identities.** White legacy header ("CBA Decision Support", 13 links) stacked on a black/gold "Planning" sub-bar (7 more links). The premium product the marketing site promises was buried under an internal-admin frame. | `before/dashboard.png`, `before/context.png` |
| 3 | **Navigation exposed internals.** Admin, Policies, Prompts, Audit log, Assumptions, Outcomes at top level — plus duplicate "Reviews", "Reports", and "Integrations" links pointing at *different* systems. | `before/dashboard.png` |
| 4 | **Core pages stranded users.** `/planning/analyses`, `/planning/analyses/new`, the analysis detail page, and `/account` rendered with **no navigation shell at all** — the most important screens in the product were dead ends. | `before/analyses.png`, `before/new-analysis.png` |
| 5 | **No onboarding sequence.** Fresh tenants saw disconnected empty states; nothing communicated the workflow order, duration, or what happens next. Two overlapping "home" pages (`/dashboard`, `/planning`) split the arrival experience. | `before/dashboard.png`, `before/planning-hub.png` |
| 6 | **Jira felt required; demos started blank.** The composer's third tab was "Synced Jira work items" with no reassurance, and there was no sample data anywhere in the product. | `before/new-analysis.png` |
| 7 | **Internal jargon.** "CBA Decision Support", "Planning hub", seeded passwords on the login screen, "prompt versions" at top level. | `before/login.png` |

## 2. What changed (after)

1. **One shell, one brand** — `AppShell` rewritten: black header, ARCHITECT serif wordmark +
   gold tagline, workflow nav **Dashboard · Analyses · Reviews (reviewer/admin only) ·
   Reports · Settings**, user chip, gold-outlined sign-out. Legacy pages render their frozen
   light content beneath it unchanged.
2. **Dashboard = product homepage** (the explicitly allowed redesign): black/gold hero
   ("Plan projects with confidence."), six-step workflow visualization with live done-states
   (Import backlog → Company context → Capacity → Generate scenarios → Human review → Export
   report), **Start first analysis / Load demo project / Continue last analysis** CTAs, a
   five-item getting-started checklist, recent analyses with review chips, pricing freshness,
   and the decision-support boundary banner. `after/dashboard.png`,
   `after/dashboard-after-demo.png`.
3. **Load demo project** — a server action that runs a realistic 9-item client-portal
   analysis (with policy tripwires) through the ordinary `/api/v1` contracts, importing the
   worked-example context first when the role permits. No Jira, no LLM, no backend changes;
   the result is a fully-populated scenario page (`after/analysis-detail.png`) with ranked
   candidates, rejected plans + reasons, sensitivity, recompute, and the export/review gate.
4. **Settings hub (`/settings`)** — everything removed from the nav lives here, grouped
   (Workspace / Governance / Classic tools) and role-gated: context, capacity, Jira
   integration, AI usage, account, review queue, audit log, policies, prompts, admin, and all
   legacy intake tools. Nothing was deleted. `after/settings.png`.
5. **Guided first analysis** — the composer is a wizard: page-level stepper (Describe the
   work → Generate scenarios → Review & export), "about 2 minutes" duration, numbered
   sections (Goal / Add the work / Constraints), tabs relabeled **Paste backlog** (default) /
   **Structured items** / **From Jira (optional)** with per-tab guidance, a one-click **Fill
   with a sample project**, and the submit renamed **Generate scenarios** with a
   what-happens-next note. `after/new-analysis.png`.
6. **Stranded pages fixed** — `/planning/analyses/**` and `/account` get the shared shell
   via layouts; `/planning` (redundant hub) now redirects to the dashboard.
7. **Branded login** — black/gold, wordmark, one-line value statement; dev credentials shown
   only outside production. Form markup, login route, and rate limiting untouched.
   `after/login.png`.
8. **Copy pass** — analyses list and empty states rewritten around the primary question
   ("Run your first analysis — takes about two minutes… no Jira required").

## 3. User journey (after)

```mermaid
flowchart TD
    login[Login - branded, one-line value statement] --> dash[Dashboard - hero, workflow strip, checklist]
    dash -->|Start first analysis| composer[New analysis wizard - step 1 of 3]
    dash -->|Load demo project| detail
    dash -->|Continue last analysis| detail
    composer -->|Paste backlog / structured items / Jira optional| generate[Generate scenarios - seconds, deterministic math]
    generate --> detail[Scenario comparison - ranked plans, rejected plans with reasons, sensitivity]
    detail -->|What-if| recompute[Recompute with overrides - never calls the LLM]
    recompute --> detail
    detail --> review[Human review - required for staffing plans]
    review --> export[Export report - gated until approved]
    export --> reports[Reports]
    dash -.->|Settings| settings[Settings hub - context, capacity, Jira, usage, audit, admin, classic tools]
    settings -.-> context[Company context and capacity - improve every future analysis]
    context -.-> composer
```

## 4. Changed files

| File | Change |
|---|---|
| `apps/client/src/components/app-shell.tsx` | Rewritten: single black/gold shell, workflow nav, role-gated Reviews link |
| `apps/client/src/app/dashboard/page.tsx` | Full redesign: hero, workflow strip, checklist, recent analyses, CTAs |
| `apps/client/src/app/dashboard/actions.ts` | New: `loadDemoProjectAction` (demo via ordinary API contracts) |
| `apps/client/src/app/dashboard/demo-data.ts` | New: deterministic 9-item sample project with policy tripwires |
| `apps/client/src/app/settings/page.tsx` | New: Settings & advanced hub (all reorganized destinations) |
| `apps/client/src/app/login/page.tsx` | Branded black/gold; dev hints hidden in production |
| `apps/client/src/app/planning/page.tsx` | Redundant hub → redirect to `/dashboard` |
| `apps/client/src/app/planning/analyses/layout.tsx` | New: shell for previously nav-less analyses pages |
| `apps/client/src/app/account/layout.tsx` | New: shell + dark wrapper for `/account` |
| `apps/client/src/app/planning/analyses/page.tsx` | Copy/empty-state rewrite around the primary question |
| `apps/client/src/app/planning/analyses/new/page.tsx` | Wizard framing: stepper, duration, outcome-oriented title |
| `apps/client/src/app/planning/analyses/new/NewAnalysisForm.tsx` | Tab relabels + hints, numbered steps, sample-project fill, "Generate scenarios" |
| `apps/client/src/app/planning/analyses/new/NewAnalysisForm.test.tsx` | Updated labels + new sample-fill regression test |
| `apps/client/STYLE.md` | Dashboard moved out of the frozen legacy list; new dark surfaces documented |
| `packages/db/prisma/seed.ts` | Pre-existing FK bug fix: planning-era tables now deleted before their parents (local re-seed was failing) |

Backend, `/api/v1` contracts, RBAC, tenancy, audit logging, review gates, and the
deterministic engine are untouched.

## 5. Remaining UX recommendations

1. **Active-state nav highlighting** — `AppShell` is a server component without the current
   path; a small client `usePathname` nav component would allow an active-link underline.
2. **Restyle the frozen legacy pages** — assumptions/audit/admin/task-intake still use the
   light theme beneath the dark header. Deliberately out of scope (STYLE.md freeze); revisit
   whether the classic intake flow should be retired instead of restyled.
3. **Guided context import** — the JSON-paste import works but is developer-shaped; a
   step-by-step form (team → rates → policies) would fit the target personas better.
4. **First-run redirect** — consider sending brand-new tenants from login straight to the
   dashboard hero in a "welcome" state (currently identical, but a dedicated welcome variant
   could name the signed-in company).
5. **Scenario cards** — the detail page is information-dense; a summary strip ("Recommended:
   Engineer-led, $38k expected, 9.4 weeks — within budget, needs review") above the cards
   would sharpen the demo story further.
6. **Reviewer nudge** — after a manager runs an analysis, show "waiting on review — notify
   your reviewer" with a copyable link, closing the loop between roles.

## 6. Verification

See the task report: full workspace test suite, client typecheck, and production build all
pass; before/after screenshots captured against the seeded local tenant with the demo-load
flow exercised end to end (manager role, no Jira connected, mock LLM not required —
structured demo items are fully deterministic).
