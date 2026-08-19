# Launch checklist & unresolved work (2026-07-31)

Divided by stage. ✅ = done in this pass. ☐ = still required.

## Required before the FIRST pilot

- ✅ Login/logout CSRF guard (P0-1).
- ✅ Dev auth-secret no longer usable on staging/preview/unset (P0-2); cookie
  `Secure` derived from https.
- ✅ Security headers on both apps (P1-8).
- ✅ Corrected the unsupported "allowlist redaction" public claim (P0-4).
- ✅ reCAPTCHA disclosure aligned to Google's current requirement.
- ☐ **Publish a Privacy Policy** (draft ready) — required because the demo form
  collects PII and uses reCAPTCHA. (P0-3)
- ☐ **Publish the Subprocessor list** naming Anthropic (draft ready).
- ☐ **Set production env correctly**: strong `AUTH_SECRET` (32+),
  `INTEGRATION_CREDENTIALS_KEY` (32+ recommended), `APP_URL` https,
  `DATABASE_URL` with `sslmode=require`. Startup now fails closed if unsafe.
- ☐ **Confirm reCAPTCHA & email env** are set in the marketing deployment
  (startup asserts this).
- ☐ **Wire the "Delete imported Jira data" UI button** to the new endpoint
  (endpoint + test shipped; button not yet).
- ☐ Fill placeholders in the trust drafts (legal entity, address, contacts,
  governing law) and get **counsel review** before publishing any legal doc.
- ☐ Decide and document a **manual erasure process** for pilot customers
  (analysis/account deletion is not yet self-service).

## Required before PAID customers

- ☐ **Self-service data deletion**: delete an analysis; close account + erase
  workspace data. Needs Prisma `onDelete` cascades (only `PasswordResetToken`
  has one today) or an ordered-delete routine, plus tests. (P1-1)
- ☐ **User offboarding & role change** in-product, bumping `sessionVersion` on
  change; re-read role/companyId from DB in `getSessionUser`. (P1-2, P1-3)
- ☐ **Retention enforcement**: make `AdminSettings.retentionDays` real (purge
  job) or remove the field so it doesn't imply a control that doesn't exist.
- ☐ **Executable DPA**: only sign with an erasure commitment once deletion
  exists (see DPA §7 gap note).
- ☐ **Move rate-limit state out of process** (shared store) before scaling to
  multiple instances. (P1-5 residual, P2-3)
- ☐ **Enforce Postgres TLS** in the connection string / code. (P2-2)
- ☐ Pre-sync Jira **preview & per-issue/field exclusion** and an explicit
  "what will be sent to Anthropic" confirmation before AI processing. (UX-1..4)
- ☐ Escape markdown control chars in exported briefs. (P2-6)
- ☐ Publish Terms of Service, AUP, AI Data-Use, Jira permissions, cookie/
  reCAPTCHA, security-contact pages (drafts ready).

## Later — ENTERPRISE readiness

- ☐ **Jira OAuth 2.0 (3LO)** with read-only scopes, replacing API-token Basic
  auth (Atlassian security-requirements alignment). (P1-6)
- ☐ **Negotiate Anthropic Zero-Data-Retention** if a customer requires it; set
  the header; only then may "zero retention" be claimed. (P1-7)
- ☐ **SOC 2 Type II / ISO 27001** engagement — do not claim until a report/
  certificate exists.
- ☐ **Independent penetration test** — do not claim until completed.
- ☐ Tamper-evident audit log (hash chaining / external anchor). (P2-1)
- ☐ Credential-key hardening: HKDF/scrypt derivation, 32-char min, key-id for
  rotation, or KMS. (P2-4)
- ☐ SSO/SAML, SCIM, data residency, BYOK — build when contractually required.
- ☐ Full customer-facing data export (DSAR/portability). (P2-8)
- ☐ Separation of duties on calibration approval (proposer ≠ approver). (P2-7)
- ☐ Neutralize cross-tenant email enumeration on invitations. (P2-5)

## Unresolved work that this repository pass could NOT complete

**Provider / contractual:**
- Anthropic ZDR agreement (sales-negotiated); confirm Anthropic terms version in
  the subprocessor list.
- Atlassian OAuth app registration for 3LO.
- Confirm hosting providers/regions (Railway/Vercel) for the subprocessor list.

**Infrastructure / operational:**
- Production secret management & rotation; enforce Postgres TLS.
- Backup/restore posture is entirely provider-side and undocumented — document
  it.
- Shared rate-limit store for multi-instance.
- Production-access controls & logging (needed before "access is restricted and
  audited" can be claimed).

**Legal:**
- Counsel review of all 11 trust drafts; supply legal entity, address, governing
  law, contacts, effective dates; set liability terms; confirm SCC mechanism and
  safe-harbor language.

**Product decisions (founder):**
- Deletion/erasure model (hard delete vs. soft delete vs. anonymize) and cascade
  design.
- Whether to keep or remove the unenforced `retentionDays` field.
- Pre-sync Jira preview/exclusion UX scope.
- Whether to publish trust pages now (as drafts behind counsel review) or hold
  until deletion controls ship.

## Human-decision summary (nothing here was assumed or auto-decided)
1. Which trust/legal drafts to publish, and when, relative to counsel review.
2. The data-deletion/erasure architecture and its DPA implications.
3. Whether to pursue Anthropic ZDR and Jira OAuth now or defer.
4. Production env/secret values (never set from the repo).
