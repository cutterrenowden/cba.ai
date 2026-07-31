# Pilot onboarding — first real company

Operator checklist for onboarding a real company onto production. Assumes the
production environment is already set up and verified per the
[deployment runbook](./deployment/README.md).

## Prerequisites

- Production deploy is healthy (`/api/health` returns `ok`) and the deployed
  commit was verified on staging.
- `ANTHROPIC_API_KEY` is set in production (pasted-backlog normalization uses
  the LLM; Jira and structured imports are fully deterministic without it).
- The company has named a pilot admin (email + display name) and, for Jira,
  someone with permission to create a Jira API token.

## 1. Provision the company

Run from the repo root with `DATABASE_URL` pointing at **production**. This is
non-destructive: it only creates new rows and refuses to run if the admin
email already exists.

```bash
DATABASE_URL=<production url> npx pnpm --filter @cba/db provision -- \
  --name "Acme Corp" \
  --admin-email admin@acme.com \
  --admin-name "Ada Admin" \
  --department "Engineering"
```

Defaults (pilot policy): AI-spend warning at **$20/month**, hard cap at
**$25/month**, 30 LLM calls/minute, overages between warn and cap allowed.
(The rate limit exists to stop runaway loops, not normal use: a pasted
backlog costs one normalizer call plus one profiler call per item inside a
single request, so the old 10/min default failed any ten-item backlog.)
Override per company with `--included-usd`, `--hard-cap-usd`,
`--rate-per-minute`, `--no-overages`, or via the `PILOT_INCLUDED_USD` /
`PILOT_HARD_CAP_USD` / `PILOT_RATE_PER_MINUTE` environment variables.

The script prints a one-time temporary admin password. It is not stored in
plaintext anywhere; if it is lost before delivery, provision cannot reprint it.

## 2. Hand over credentials

1. Deliver the temporary password over a secure channel (never email it
   together with the login URL and email address).
2. Have the admin sign in at `APP_URL` and immediately change the password
   (Password change is self-service: `POST /api/v1/auth/password`, exposed in
   the account UI).
3. Confirm the temporary password no longer works.

## 3. Teammates and roles

The provisioned admin adds the rest of their own team in-app under
**Settings → Team**. Invitees set their own password from an emailed link, so
no temporary password is ever shared for teammates.

**Known limitation: roles cannot be edited in the app.** A role is chosen when
the invitation is created. The practical consequences, in the order an admin
hits them:

- A **pending** invitation can still be corrected by the admin: revoke it and
  invite the same address again with the intended role.
- Once the invitation has been accepted, that is no longer possible.
  `createInvitation` rejects any address that already has an account, so
  re-inviting an existing member is not a role-change path. The Team page says
  this up front rather than letting an admin discover it as an error.
- Changing an existing member's role is therefore **not self-service**. It
  requires Architect AI operator support: the customer admin asks us, and we
  make the change.

Admins should not be told to work around this by creating a second account for
the same person — duplicate accounts split audit history and leave a stale set
of credentials behind. Operators should not edit `User.role` directly in a
deployed database either; that path skips audit logging and leaves the member's
existing sessions carrying the old role until they expire. Until a supported
role-change path exists (with the same authorization, audit, and session
invalidation as the rest of the account lifecycle), treat these as tracked
support requests.

## 4. Connect Jira (optional but expected for pilots)

The admin (in-app, Admin → Integrations) needs:

- Jira site URL (`https://<company>.atlassian.net`)
- The email of the Jira account the token belongs to
- A Jira API token (created at `id.atlassian.com` → Security → API tokens)

Credentials are encrypted at rest with `INTEGRATION_CREDENTIALS_KEY`. After
connecting, run a first backlog sync and confirm imported work items appear.
Jira→analysis is deterministic — no LLM spend.

## 5. First analysis walkthrough (suggested)

1. Import/confirm company context (rates, team profile).
2. Sync Jira or paste a backlog (pasted text uses the LLM and counts toward
   the usage policy).
3. Run an analysis toward a concrete goal; review scenarios.
4. Recommendations below the confidence threshold require human review before
   report export — walk the admin through the review queue once.
5. Export a report; note the "decision support only" framing.

## 6. Aftercare

- **Spend**: usage events are metered per company; the policy warns at the
  included amount and hard-stops at the cap. Raising a cap is a deliberate
  operator action (update the company's `UsagePolicy`), not something the
  customer can do.
- **Support**: ask the customer for the `x-request-id` response header (or
  timestamp) for any problem report; filter production logs by that id.
- **Never** copy their production data or Jira credentials into staging for
  debugging. Reproduce with the synthetic smoke tenant instead.
- **Offboarding/reset**: there is deliberately no bulk-delete script for real
  tenants. If a pilot ends and data deletion is requested, handle it as a
  deliberate, reviewed operation.

## Boundaries worth restating

- The demo seed is destructive and blocked outside local development; it has
  no role in pilot operations.
- One environment per purpose: pilots run on production, QA on staging.
- Temporary passwords are single-delivery secrets; audit logs record the
  provisioning event without any password material.
