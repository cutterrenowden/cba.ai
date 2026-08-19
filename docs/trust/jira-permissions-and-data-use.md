# Jira permissions & data use — DRAFT (requires legal review)

_Last updated: [[DATE]]._

## How the connection works today

You connect Jira by providing your Jira **site URL**, an **account email**, and
an **API token** (pilot method). We validate the credentials against Jira, then
store them **encrypted at rest (AES-256-GCM)**. We never return them in any API
response and never write them to logs.

> **Roadmap / honest disclosure:** the pilot uses a Jira API token over HTTP
> Basic auth. An API token carries the full permissions of the account that
> created it — it is not scope-limited. We therefore recommend a **dedicated
> Jira service account with a read-only, expiring token**. OAuth 2.0 (3LO) with
> a read-only `read:jira-work` scope is the planned production upgrade, and is
> Atlassian's recommended method.

## What we read

- We make **only read (GET) requests** to Jira. The integration has no ability
  to create, edit, transition, comment on, or delete anything in your Jira.
- We fetch issue fields: summary, description, labels, status, issue type,
  priority, updated timestamp, issue links, parent, and story-point fields.
- We **do not** fetch assignees, reporters, comments, attachments, worklogs, or
  changelog/history.

## What we store

- Imported issues are stored per-workspace as normalized work items (including
  the issue description text) plus a trimmed raw payload.
- Sync runs store counts only. Audit-log entries record counts and the site
  host — never issue titles or descriptions.

## What goes to the AI provider

- Only work-item **titles and descriptions** are sent to Anthropic for
  structuring/profiling. Nothing else about your Jira leaves the engine. See the
  AI Data-Use page.

## Your controls

- **Disconnect Jira:** clears stored credentials immediately. Imported items are
  retained so a reconnect can resume — unless you also delete them (next).
- **Delete imported Jira data:** Settings → Jira integration → "Delete imported
  data" permanently removes all imported issues and sync history for your
  workspace. Closing the workspace also deletes it.
