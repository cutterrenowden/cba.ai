# Security & Trust — DRAFT (requires legal review)

_Last updated: [[DATE]]._

This page describes the security controls that are actually implemented as of
2026-07-31. We are an early-stage product and state our posture plainly: we are
**pre-certification** and describe concrete controls rather than badges.

## What we do NOT claim

We do not hold, and do not claim, SOC 2, ISO 27001, HIPAA compliance, a
completed penetration test, or an independent security audit. We will tell you
exactly where we are in any security review. We do not describe the product as
"fully secure," "impossible to leak," or "zero retention."

## Tenant isolation

- Every customer-owned record is scoped to a workspace (company) identifier, and
  every query is filtered by it. We maintain an automated cross-tenant isolation
  test suite.

## Authentication & sessions

- Passwords are hashed with bcrypt (cost 12). Password-reset and teammate-invite
  links use single-use, expiring, hashed tokens.
- Sessions are signed (HMAC-SHA256), carry a server-enforced expiry, and can be
  revoked (a password change invalidates all sessions). Session cookies are
  HttpOnly, SameSite=Lax, and Secure on HTTPS deployments.
- Login is rate-limited (per-account and per-IP) with bot protection on public
  forms.

## Encryption

- **In transit:** HTTPS to all third parties; platform-terminated TLS inbound.
- **At rest:** Jira integration credentials are encrypted with AES-256-GCM.
  Application data is stored in a managed PostgreSQL database on encrypted
  infrastructure. (We do not currently field-level-encrypt every column; we do
  not claim otherwise.)

## AI data handling

- Only work-item text is sent to our AI provider (Anthropic). Rates, salaries,
  budgets, and staffing costs are never sent. Anthropic does not train on API
  data. See the AI Data-Use page.

## Application security

- Baseline security headers (frame denial, HSTS, nosniff, referrer policy).
- CSRF defenses on state-changing requests; strict server-side input validation;
  Jira connection URLs restricted to Atlassian hosts (SSRF guard).
- Audit logging of material events (imports, analyses, reviews, exports,
  integration changes) with human attribution.

## Data lifecycle & your controls

- Disconnect Jira and delete imported Jira data at any time.
- Delete an individual analysis (and its recomputes) yourself.
- Close the workspace (admins) — a double-confirmed, irreversible erase of all
  workspace data and integration credentials.
- Export analyses as Markdown or JSON; correct context and recompute analyses.
- A retention job deletes content older than the workspace's retention window
  (analyses, audit logs, sync history, cached AI outputs). Backups held by our
  hosting provider and transient provider-side copies (e.g. Anthropic's ~30-day
  API retention) age out on those providers' schedules. See the account
  deletion & retention page.

## Reporting a vulnerability

See `security-contact-and-vulnerability-reporting.md`. Contact: [[security@…]].

## Known limitations (honesty section)

- Rate limiting is currently in-process (revisited when we scale out).
- The audit log is integrity-checksummed but not yet tamper-evident by hash
  chaining.
- Retention enforcement is implemented but relies on a scheduled job that must
  be configured in the deployment; confirm the schedule is active before
  relying on automatic aging-out.
- Deletion removes our database records and integration credentials; data held
  by subprocessors (hosting backups, Anthropic's ~30-day API retention, email
  logs) ages out on their schedules, not instantly.
