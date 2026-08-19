# Client provisioning + deletion-scope wording (2026-07-31, phase 3)

Nothing pushed. Full suite: **1011 tests pass, 0 fail.**

## A. How client workspaces were created BEFORE (verified)

Companies were created only by: the `provision-company` CLI
(`packages/db/scripts/provision-company.ts` — creates company + admin user and
**prints a temp password to stdout**), the demo seed, the smoke-tenant reset,
and eval scripts. There was **no API/UI path, no signup, and no operator/
super-admin concept.** The teammate-invitation flow (`invitations.ts`) can only
add users to an *existing* company. So secure, self-service client provisioning
through the UI was **missing** — and the only existing path violated "never
expose or email a generated password."

## B. What was implemented — internal admin-only provisioning

New service `packages/api/src/provisioning.ts`, reusing the existing single-use /
expiring / SHA-256-hashed invitation token and the `acceptInvitation` flow (which
already creates the user with the invited role and makes them set their own
password):

- **Authorization is platform-level, not tenant-level.** A signed-in user whose
  email is in the `PROVISIONING_OPERATOR_EMAILS` env allowlist is an operator.
  Empty/unset ⇒ nobody can provision (**fail closed**). This needs no schema
  change and correctly models "creating a NEW client workspace" as a staff
  action, not a tenant action.
- `provisionClientWorkspace(operator, {companyName, adminEmail, adminName})` —
  in one transaction: creates a tenant-isolated `Company` (+ default
  `AdminSettings` + `UsagePolicy`), and an **admin `Invitation`** with a
  single-use expiring token. **No user and no password are created.** Rejects
  duplicate workspace names (case-insensitive) and already-registered admin
  emails. Writes `company.provisioned` + `admin.invited` audit events. Returns
  the raw token once, only for emailing.
- `listClientWorkspaces` / `resendClientAdminInvitation` / `revokeClientAdminInvitation`
  — operator-gated; resend supersedes the old token; resend/revoke refuse once
  the workspace has an active admin.
- The invited admin accepts via the existing `/accept-invitation` page, sets
  their own password, and lands **only** in the new tenant.

Routes/UI: `apps/client/src/app/admin/provisioning/` (page + actions +
`ProvisioningConsole`). The page is operator-gated (non-operators get the
standard permission-denied view). The invite email reuses `deliverAuthEmail`/
`buildInvitationEmail`; a send failure leaves the invite live with a "Resend"
affordance. Provisioning is rate-limited per operator.

**Not used:** the demo seed and the temp-password CLI are untouched and are not
part of this path.

### Tests — `packages/api/src/provisioning.test.ts` (15)
Operator allowlist parsing; **unauthorized provisioning refused** (non-operator +
empty allowlist fail closed); creates isolated workspace with **no user/no
password stored** (only token hash); **duplicate workspace** rejected; admin
email already registered rejected; admin accepts by setting own password and is
**cross-tenant isolated**; **expired**, **reused** (single-use), **revoked**, and
**wrong-recipient** (role/email come from the stored invite, not the accepter)
invitations; resend supersedes old token; resend/revoke refuse after activation;
non-operators cannot resend/revoke/list.

### How to create a client account through the UI
1. Set `PROVISIONING_OPERATOR_EMAILS` to your staff email(s) and restart.
2. Sign in as that operator and go to **/admin/provisioning**.
3. Enter the client workspace name + the first admin's name and email →
   "Create workspace & send invite". The admin gets a single-use link.
4. The admin opens the link, sets their own password, and is signed into their
   new workspace as admin. Use "Resend/Revoke invite" on the list as needed.

## C. Deletion-scope wording — made unmistakable (no logic reimplemented)

Verified the deletion logic itself is correct/tested (phase 2) — no gap, so no
reimplementation. Centralized the scope copy in
`apps/client/src/lib/deletion-copy.ts` and used it across all three screens:

- **Jira data:** "Removes ARCHITECT’s stored copy of your imported Jira issues
  and sync records. It does not delete or change anything in Jira itself." +
  backups caveat. (Two-step confirm.)
- **Analysis:** "Deletes this analysis and its related ARCHITECT results … It
  does not affect your Jira data." + backups caveat. (Two-step confirm.)
- **Workspace:** "Permanently removes this company’s active data, analyses,
  users, and integration credentials from ARCHITECT." + backups caveat.
  (Strong confirmation: type exact workspace name + re-enter password; delete
  button disabled until the name matches.)
- Shared **backups/third-party disclosure**: "Backups and third-party provider
  records … may remain temporarily under their own retention policies."

### Tests (11 new, client)
`deletion-copy.test.ts` asserts each scope string makes the required disclosures.
Render tests for the Jira card, analysis button, and workspace form assert the
scope + backups text is displayed and the confirmation gating works
(name-match unlock; second-click confirm).

## Test results
pricing 17 · contracts 23 · marketing 79 · db 14 · integrations 23 · core 109 ·
ai 23 · api 198 (+15 provisioning) · evals 204 · client 321 (+11) =
**1011 pass, 0 fail.** Typechecks clean (contracts, ai, api, client).

## Still requires human/infra
- Set `PROVISIONING_OPERATOR_EMAILS` in the deployment (and `RESEND_API_KEY`/
  `AUTH_EMAIL_FROM` so invites actually send).
- Operator identity is email-allowlist based; a formal platform super-admin
  role is a future schema option if finer control is needed.
