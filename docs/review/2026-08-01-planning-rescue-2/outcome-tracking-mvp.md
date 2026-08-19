# Automated actual-cost and outcome tracking — MVP architecture (2026-08-01)

Goal: ARCHITECT collects or estimates most outcome numbers itself; the
customer CONFIRMS instead of reconstructing history by hand. This is a
design for the smallest honest system, not a time-tracking product.

## Provenance tiers (every displayed number carries one)

| Tier | Meaning | Display |
|---|---|---|
| recorded | Read verbatim from a connected system (Jira worklog, PR merge time, provider invoice) | "Recorded from Jira" |
| calculated | Deterministic arithmetic over recorded values (hours × approved rates) | "Calculated" + formula link |
| inferred | Estimated by heuristic when records are absent (status-transition durations, assignee counts) | "Estimated — confirm" |
| confirmed | A customer accepted or corrected the value | "Confirmed by <name>" |

Confirmed always wins; inferred values are never silently promoted.

## Data sources and what each yields

**Jira (already connected via API token; ExternalWorkItem + sync machinery
exist).** Per linked issue: worklog entries (recorded hours + author),
status transitions (start = first In Progress, completion = Done
timestamp), issues created after the analysis's `pricingFetchedAt`/created
date and matching the epic/keys (unplanned-scope candidates), issues
removed/never-completed (scope cut), reopen transitions (rework signal),
cycle time. MVP inference when worklogs are empty: person-days ≈ business
days between first-In-Progress and Done × assignee count × a configured
focus factor (default 0.6, labeled inferred).

**GitHub (not yet connected — phase 2).** PR open→merge intervals, review
events and requested-changes counts (review hours proxy: configurable
minutes per review event, labeled inferred), follow-up commits after
approval (rework proxy), CI failure counts, linked issue keys.

**AI providers (already recorded).** `LlmUsageEvent` rows carry token
counts and cost per company — recorded AI spend needs no new collection;
scope it to the execution window and (phase 2) to a per-project tag.

**Company settings (exist).** Role-level loaded hourly rates already live
on ResourceProfile (optimistic/expected/pessimistic). No individual
salaries anywhere in the design.

## Calculation rules

estimated_labor_cost = Σ over contributors(hours_by_role × role_expected_rate)
  - hours_by_role: recorded worklog hours grouped by the author's profile
    role; unattributable authors → the analysis's blended rate, flagged.
total_estimated_cost = estimated_labor_cost + contractor_costs(entered)
  + ai_provider_spend(recorded) + other_direct(entered)
review_hours   = recorded review worklogs (Jira label/category) else
                 inferred from GitHub review events (phase 2) else absent.
rework_hours   = worklogs on reopened issues after their first Done else
                 inferred from reopen count × median issue effort, flagged.
unplanned_hours = effort on issues created after planning that match the
                 project scope, minus explicitly-excluded keys.

Never present an inferred number without its tier; never sum tiers
silently — the confirmation screen shows the tier mix ("62% recorded /
38% inferred").

## Permissions and privacy boundaries

- Read-only tracker scopes; no new write scopes.
- Aggregation is per-ROLE, never per-person, in everything ARCHITECT
  stores or displays (worklog authors are resolved to roles at ingestion
  and the author identity is dropped; the raw mapping is not persisted).
- No calendar, commit-content, or message ingestion. No screenshots, no
  activity monitoring.
- AI-provider spend is already company-scoped metering data.
- Deletion: outcome estimates are children of the analysis and follow the
  existing deleteAnalysis/deleteWorkspace cascades.

## Customer confirmation flow

1. After a plan is adopted and ≥1 linked issue reaches Done (or on
   demand), ARCHITECT assembles a DRAFT outcome: each field prefilled
   with its best-tier value + provenance chip.
2. The Outcomes panel shows: "ARCHITECT estimated: 1,420 person-hours ·
   ~$146,000 · 84 review hours · 126 rework hours (fictional example
   shape). Confirm or correct." — one primary Confirm action; every
   field editable; edits become tier `confirmed`.
3. Confirmed outcomes feed the existing calibration loop unchanged (it
   already requires ≥5 comparable outcomes + sign consistency before
   proposing corrections).

## Failure cases

- No Jira connection / no linked keys → form falls back to manual entry
  (current behavior) with a one-line pitch to connect.
- Worklogs disabled in Jira → inference tier with explicit "estimated
  from status transitions" caption; confidence never overstated.
- Partial linkage (some items unmapped) → per-item coverage list;
  totals labeled "covers N of M items".
- Rate gaps (role without hourlyCost) → blended fallback rate, flagged,
  blocking Confirm until acknowledged.

## Phasing

- **Phase 0 (this pass, shipped):** provenance-tier vocabulary in the
  outcome form; simplified primary fields; detailed fields optional.
- **Phase 1 (next):** Jira draft-outcome assembler behind the existing
  sync (new `assembleOutcomeDraft(analysisId)` service reading
  ExternalWorkItem + a new worklog/transition sync step), Outcomes panel
  prefill + Confirm.
- **Phase 2:** GitHub read-only integration (PR/review/rework proxies),
  per-project AI-spend attribution, focus-factor calibration from
  confirmed outcomes.

Phase 1 is deliberately NOT implemented in this pass: it requires a new
Jira sync surface (worklogs + changelogs) whose Atlassian-permission and
data-retention implications belong with the trust-readiness workstream
(see docs/review/2026-07-31-trust-readiness/).
