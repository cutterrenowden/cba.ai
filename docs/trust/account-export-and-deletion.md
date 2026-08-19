# Account export & deletion — DRAFT (requires legal review)

_Last updated: [[DATE]]._

This page tells you exactly what you can do today, and what happens at each hop.
It reflects verified product behavior after the deletion/retention work
(2026-07-31).

## Available now (self-service)

- **Disconnect Jira.** Settings → Jira integration → Disconnect. Clears your
  stored Jira credentials immediately. Imported issues are kept so you can
  reconnect and resume — unless you also delete them (below).
- **Delete imported Jira data.** Settings → Jira integration → "Delete imported
  data." Permanently removes all imported issues and sync history for your
  workspace. Reversible only by re-syncing from Jira.
- **Delete an analysis.** On an analysis page → "Delete analysis." Removes that
  analysis and any recomputes derived from it, including its recommendation,
  review decisions, exports, and logged outcomes.
- **Export analyses.** Each analysis can be exported as Markdown or JSON after
  review.
- **Correct your data.** Company context (goals, capacity, assumptions) can be
  re-imported/updated; analyses can be recomputed with new assumptions.
- **Change your password.** Also signs out all your other sessions.
- **Close the workspace (admins).** Account settings → "Delete workspace."
  Permanently deletes the entire workspace — all analyses, imported Jira data,
  integration credentials, team members, and the audit log — and the workspace
  record itself. Double-confirmed: you must re-enter your password and type the
  exact workspace name. Irreversible.

## Retention

Each workspace has a retention window (`retentionDays`). A retention job deletes
content older than that window: analyses (and their recompute lineage), audit
logs, integration sync history, and cached AI outputs. Imported Jira issues are
current-state mirror data and are not aged out by retention — remove them with
"Delete imported data" or by closing the workspace.

> Operational note (confirm before publishing): the retention job is
> implemented and can be run on demand, but must be **scheduled by deployment
> infrastructure** (e.g. a daily cron) to run automatically. Confirm the
> schedule is configured in production before describing retention as
> "automatic."

## What deletion covers — and what it cannot

When you delete data in-product, we remove the corresponding **database
records** (analyses, recommendations, reviews, exports, outcomes, imported Jira
items, sync runs, cached AI outputs) and, on workspace deletion, your
**integration credentials**. Application logs are metadata-only (no issue
content, no prompts) by design.

Some data is held by third parties and is deleted on **their** schedules, not
instantly by us:

- **AI provider (Anthropic):** work-item text already sent for a past analysis
  is deleted by Anthropic within ~30 days per its API retention policy. Deleting
  the analysis here does not reach back into the provider's transient copy.
- **Hosting provider backups:** database backups held by our hosting provider
  may retain deleted data for a limited period per their backup-retention
  schedule before rotating out. [[Confirm the provider's backup retention.]]
- **Email provider (Resend):** transactional emails (invitations, resets) may
  persist in the email provider's logs per its retention.
- **reCAPTCHA (Google):** demo-form risk-analysis data is processed by Google
  under its terms.

## Requesting help

For anything not yet self-service, or to confirm erasure across the hops above,
contact [[privacy@…]]. Where we process data on behalf of your organization, we
coordinate with your workspace administrator.
