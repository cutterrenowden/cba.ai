# Prioritized security, privacy, legal & UX gaps (2026-07-31)

Ranked by realistic customer risk. Each item marks whether it was **fixed in
this pass**, **safe to fix in-repo (not yet done)**, or **needs infra / provider
/ legal / product decision**. Evidence corroborated across five independent
audits (two auth, tenant-isolation, two data-lifecycle) plus a web-vuln pass.

The headline, stated plainly: **tenant isolation and the credential/auth crypto
are genuinely strong** — no cross-tenant IDOR was found across 24 authenticated
surfaces, credentials are AES-256-GCM sealed, sessions are signed+revocable, and
only work-item text (never rates/budgets/staffing) reaches the AI provider. The
real weaknesses are the **deletion/retention lifecycle**, a set of **auth-edge
hardening gaps**, and **missing public trust/legal disclosures**.

---

## P0 — fix before ANY external pilot

| # | Risk | Evidence | Status |
|---|------|----------|--------|
| P0-1 | **Login CSRF / session fixation.** `/api/login` bypassed the mutation guard; a cross-site auto-submit form could install the *attacker's* session in a victim's browser, capturing everything they then enter (backlog, Jira, exports). | `api/login/route.ts` (was a bare POST) | **FIXED** — origin/`Sec-Fetch-Site` guard (`request-origin.ts`), + logout. Tested. |
| P0-2 | **Dev auth secret used off `NODE_ENV==="production"`.** A staging/preview/unset deployment signed sessions with a public constant → anyone forges an admin token for any tenant. | `env.ts`, `auth.ts` | **FIXED** — secret + config validation now gated on explicit dev/test (or `ALLOW_DEV_AUTH_SECRET`); staging/unset fail closed. Cookie `Secure` now also derives from https `APP_URL`. Tested. |
| P0-3 | **No public Privacy Policy / data-handling disclosure**, yet the marketing form collects PII and uses Google reCAPTCHA. Google's reCAPTCHA terms require the site's own privacy notice to disclose reCAPTCHA data collection. | no `/privacy` in either app | **Draft written** (`docs/trust/privacy-policy.md`); publishing is a founder/legal decision. |
| P0-4 | **Unsupported public claim**: safety page said prompts are "redacted to an allowlist" — that module (`redactForLlm`) is dead code. | `safety/page.tsx:77` | **FIXED** — reworded to the verified truth (only work-item text sent; financials never sent). |

## P1 — fix before paid customers

| # | Risk | Evidence | Status |
|---|------|----------|--------|
| P1-1 | **No data deletion lifecycle.** Jira disconnect retained imported issue text; no analysis deletion; no account closure; `retentionDays` is decorative (never enforced). Blocks any GDPR/DPA erasure commitment. | `jira.ts` disconnect, absence of DELETE routes, `AdminSettings.retentionDays` unused | **PARTIALLY FIXED** — added tenant-scoped `purgeJiraData` + `DELETE /api/v1/integrations/jira/data` (tested). Analysis deletion, account closure, and retention enforcement remain (need schema cascades + product decision). |
| P1-2 | **No in-product user offboarding / role change.** A departed or compromised employee cannot be removed or demoted in-product; sessions last 7 days. | `invitations.ts` (invite/revoke only); no `removeUser`/`changeRole` | **Not done** — needs a new admin capability + must bump `sessionVersion` on change (see P1-3). |
| P1-3 | **`role`/`companyId` trusted from the signed token, not the DB.** Latent privesc: the first role-change feature that forgets to bump `sessionVersion` leaves demoted users elevated up to 7 days. | `auth.ts:74-80` | **Not done (latent).** Recommend re-reading role/companyId from DB in `getSessionUser` when a role feature ships. |
| P1-4 | **Prompt injection via Jira issue text** could steer a work item to "AI, minimal review" and change staffing/cost the human then approves. Blast radius is decision-integrity only (no tools, no exfil channel; all numbers recomputed; human review-gated). | `prompts/planning.ts` task profiler (unfenced) | **FIXED (mitigated)** — untrusted text now fenced + framed as data, system prompt hardened, `PROMPT_VERSION` bumped. Residual: pasted-backlog path sets sensitivity with no ratchet (compensated by review gates). |
| P1-5 | **Login brute-force gaps.** In-memory limiter (per-process), TOCTOU (`record` after the bcrypt compare), per-`ip:email` key allowed password spraying, and user-enumeration by login timing. | `rate-limit.ts`, `login/route.ts`, `auth.ts` | **FIXED** — record-before-compare, added per-IP spray limiter, dummy-hash compare for timing, prefer `x-real-ip`. Residual: still in-memory (needs shared store to survive restart / multi-instance). |
| P1-6 | **Jira access uses an API token (Basic auth), which Atlassian's app-security requirements forbid collecting.** Access is genuinely read-only (GET-only), but the token is full-permission, not scoped. | `jira.ts:24` (scope is a label), `integrations/jira/client.ts:90` | **Not done** — OAuth 2.0 3LO with `read:jira-work` is the defensible design (provider/product work). Disclose honestly meanwhile. |
| P1-7 | **No zero-retention / no-training flag set on Anthropic calls.** Relies on Anthropic's default API policy (no training; 30-day retention). Enterprise reviewers ask explicitly. | `providers/anthropic.ts:44-48` | **Not done** — negotiate ZDR with Anthropic if a customer requires it; until then claim only the default policy (accurate). |
| P1-8 | **No security headers** (clickjacking of Approve/Revoke; `?token=` referrer leak on reset pages; no HSTS). | both `next.config.ts` | **FIXED** — X-Frame-Options DENY, `frame-ancestors 'none'`, nosniff, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS, Permissions-Policy on both apps. Full nonce-CSP is a follow-up. |
| P1-9 | **Request-size DoS.** No `.max()` on `goal`/`backlogText`/`workItems`; the deterministic workItems path bypasses usage metering. | `contracts/src/api.ts`, `context.ts` | **FIXED** — generous bounds added. |
| P1-10 | **Info leak**: an absolute server filesystem path (pricing snapshot ENOENT) was interpolated into a persisted, client-visible warning. | `planning.ts:290` | **FIXED** — generic message; full reason kept to server logs. |

## P2 — enterprise readiness / hardening

| # | Risk | Evidence | Status |
|---|------|----------|--------|
| P2-1 | **Audit log is checksummed per-row, not chained** — not tamper-evident against DB write access. | `audit.ts:33` | Not done — hash-chain or external anchor later. |
| P2-2 | **Postgres TLS not enforced by code** (`sslmode` absent from example DSN). | `.env.example` | Deployment config: require `sslmode=require`. |
| P2-3 | **In-memory rate limiting** doesn't survive restart or scale-out. | `rate-limit.ts` | Needs shared store (Redis) when multi-instance. |
| P2-4 | **Credential key derivation** is bare `SHA-256(secret)`, 16-char min, no rotation/KMS. AEAD itself is correct. | `credentials.ts:13-22` | Prefer HKDF/scrypt + 32-char min + key-id for rotation. |
| P2-5 | **Cross-tenant email enumeration** via invitation "email already registered" (global lookup). | `invitations.ts:130` | Return a neutral result; low severity. |
| P2-6 | **Markdown injection into exported briefs** — a Jira title with markdown/`javascript:` survives into a `.md` customers paste into Confluence/Notion. No XSS in-app. | `report-brief.ts` | Escape markdown control chars on export. |
| P2-7 | **Calibration proposer can equal approver** (one admin proposes + approves). Values are server-computed, so damage is bounded. | `calibration-parameters.ts` | Add proposer≠approver check for separation of duties. |
| P2-8 | **No customer-facing data export (DSAR/portability)** beyond a single report brief. | absence | Build "export all my data" for GDPR Art. 20. |
| P2-9 | **`getJiraCredentials(companyId)` / `getUsageSummary` are internally ungated** (session check only at the route). Footguns for future callers. | `jira.ts:110`, `usage/route.ts` | Take a `SessionUser` instead of a bare id. |

## UX transparency gaps (input/output experience)

| # | Gap | Evidence |
|---|-----|----------|
| UX-1 | **No pre-sync Jira preview / per-issue exclusion.** "Sync now" immediately pulls up to 200 issues into Postgres; selection/exclusion exists only later, at analysis time (`WorkItemPicker`). Default = all synced items. | `integrations-jira-card.tsx`, `WorkItemPicker.tsx` |
| UX-2 | **No "what will be sent to the AI provider, and to whom" disclosure at the point of running an analysis.** The data-categories record exists in the payload but isn't surfaced pre-processing. | `planning.ts` includedDataCategories |
| UX-3 | **No field/project redaction controls at ingest** (competitors like Jellyfish expose exclude_projects / exclude_fields / redaction). | integrations UI |
| UX-4 | **No sample-data / demo mode disclosure of retention & deletion** before a user connects real Jira. | integrations onboarding |
| UX-5 | Output surfaces already distinguish provisional vs calibrated, deterministic vs AI-inferred, and evidence provenance well (`EvidenceSummary`); the gap is **no in-product deletion/export controls** for analyses. | `EvidenceSummarySchema` |

The input/output UX items are product work, not repository one-liners; they are
scoped in the launch checklist rather than implemented here to avoid shipping
half-built consent flows.
