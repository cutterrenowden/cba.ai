# ARCHITECT — Data-flow and data-lifecycle report (2026-07-31)

Branch `trust/security-legal-readiness`. Evidence-first: every statement below
is anchored to code read directly in this pass (file:line). Nothing here is
taken from UI copy or comments alone.

Scope: the two shipped apps (`apps/client` = the product, `apps/marketing` =
the public site) and the shared packages they call (`packages/api`,
`packages/ai`, `packages/integrations`, `packages/db`).

---

## 1. Data-flow diagram

```mermaid
flowchart TD
    subgraph Browser["Customer browser"]
      U[User: manual context, credentials, goals]
      DF[Marketing demo form: name, email, company]
    end

    subgraph Marketing["apps/marketing (public site)"]
      DR["/api/demo-request\norigin+content-type guard →\nrate-limit → zod → honeypot →\nreCAPTCHA verify → email"]
    end

    subgraph Client["apps/client (product)"]
      MW["withApi(): request-id, metadata log,\nmutation guard (origin+content-type)"]
      SESS["Session: HMAC-signed cookie token\n(exp + sessionVersion revocation)"]
      RBAC["requireSession + can(user, permission)"]
      API["/api/v1/* route handlers"]
    end

    subgraph Providers["Third parties (subprocessors)"]
      JIRA[(Atlassian Jira Cloud\nREST API)]
      ANTH[(Anthropic Claude\nMessages API)]
      RESEND[(Resend\ntransactional email)]
      GOOG[(Google reCAPTCHA\nsiteverify)]
    end

    subgraph Store["Persistence — PostgreSQL (Prisma)"]
      DB[(Company-scoped tables:\nAnalysisRun, PlanningAnalysis,\nExternalWorkItem.rawJson,\nCompanyContext, IntegrationConnection\n.credentialsJson [AES-256-GCM],\nAuditLog, LlmUsageEvent)]
    end

    U --> MW --> SESS --> RBAC --> API
    DF --> DR
    DR --> GOOG
    DR --> RESEND
    API -->|"encrypted creds,\nread-only issue pulls"| JIRA
    JIRA -->|"issues → ExternalWorkItem.rawJson\n+ normalizedJson"| DB
    API -->|"work-item text only;\ncontext/rates/budgets never sent\n(priced server-side)"| ANTH
    ANTH -->|"structured JSON\n(schema-validated)"| DB
    API --> DB
    API -.->|"deterministic engine\nrecompute — never calls LLM"| DB
```

---

## 2. Lifecycle by data category

### 2a. Marketing demo-request (lead PII)
- **Collected:** name, work email, company, role, free-text notes
  (`apps/marketing/src/lib/demo-request.ts` schema; form in
  `demo-request-form.tsx`).
- **Path:** `POST /api/demo-request`
  (`apps/marketing/src/app/api/demo-request/route.ts`) — origin + content-type
  guard (`:104-124`), per-IP and per-email rate limits (`:126-175`), honeypot
  (`:159`), server-side reCAPTCHA verify (`:182-201`), then a notification
  email via Resend (`:215-233`).
- **Stored:** **not persisted to a database.** It is emailed to the team inbox
  and lives only in that mailbox + Resend's logs. No DB row.
- **Logged:** metadata only — outcome + timestamp, never body/email/token
  (`logOutcome`, `:79-89`).
- **Retention/deletion:** governed by the team mailbox and Resend, not by
  ARCHITECT. **No automated deletion.** (Gap for a privacy notice.)

### 2b. Jira credentials
- **Collected:** `baseUrl`, `email`, `apiToken` at connect
  (`apps/client/.../integrations/jira/connect/route.ts`; validated against Jira
  before storage).
- **At rest:** AES-256-GCM sealed blob in `IntegrationConnection.credentialsJson`
  (`packages/api/src/credentials.ts:24-37`), key derived from
  `INTEGRATION_CREDENTIALS_KEY` (SHA-256 of the env secret, `:13-22`). Plaintext
  never hits the DB, responses, or logs. Startup refuses to run in production if
  the key is missing/short (`apps/client/src/lib/env.ts`).
- **Disconnect:** `disconnectJira` sets `credentialsJson = DbNull` and status
  `disconnected` (`packages/api/src/jira.ts:90-101`).
- **Deletion of imported issues on disconnect:** **NOT performed** — the
  disconnect route comment states synced work items are retained
  (`.../jira/disconnect/route.ts`). See gap G-1.

### 2c. Jira issue content
- **Collected:** issues pulled read-only via the Jira REST client
  (`packages/integrations/src/jira/client.ts`) into `ExternalWorkItem`
  (schema `packages/db/prisma/schema.prisma:482-501`).
- **At rest:** `rawJson` (trimmed provider payload) + `normalizedJson`
  (validated shape), tenant-scoped by `companyId`, uniquely keyed
  `[companyId, provider, externalKey]`.
- **Deletion:** no purge/delete path exists (no DELETE handler anywhere in
  `apps/client/src/app/api`; confirmed by grep). See gap G-1.

### 2d. Company context (manual + normalized)
- Stored in `CompanyContext.sectionsJson` with append-only provenance in
  `ContextFactLog` (`schema.prisma:565-595`). `importCompanyContext`
  (`packages/api/src/context.ts`) replaces resource profiles via
  tenant-scoped `deleteMany({ where: { companyId } })` (`:63`).

### 2e. Data sent to the AI provider (Anthropic)
- **What actually goes into prompts (verified live path):** work-item text
  only — the pasted backlog verbatim to the backlog normalizer
  (`packages/ai/src/prompts/planning.ts:61-64`) and per-item
  title/description/acceptance-criteria/labels to the task profiler (`:112-115`).
  Company context, rates, budgets, and resource profiles are **not sent** —
  they are priced deterministically server-side
  (`packages/api/src/planning.ts:190-193, 211-216`).
- **CORRECTION / important nuance:** `redactForLlm`
  (`packages/ai/src/llm/redact.ts`) is an allowlist module but is **dead code
  on the production path** — referenced only by its own test (confirmed by
  grep). Data minimization is real, but it is achieved by *not sending context*,
  **not** by an allowlist filter. Any public claim that "prompts are redacted to
  an allowlist" is therefore currently unsupported and must be reworded to the
  truth (only work-item text is sent; financials/context are never sent). See
  the marketing `safety/page.tsx` copy fix.
- **Prohibited-data detection does not gate prompts.** `detectProhibitedData`
  (`packages/core/src/safety.ts:102-117`) flags protected-characteristic
  language and later rejects *plans*, but the flagged work-item text is still
  sent to Anthropic (`planning.ts:194, 218`).
- **Recorded, not the prompt body:** `includedDataCategories`
  (`work_item_text`/`backlog_text`) is stored on the analysis and audited;
  prompt/response bodies are not logged.
- **Transport:** plain `fetch` to `api.anthropic.com/v1/messages`, API key from
  a server env var, never logged or echoed in errors
  (`packages/ai/src/llm/providers/anthropic.ts:29-72`).
- **Provider retention/training:** Anthropic does not train on API data by
  default and deletes inputs/outputs within 30 days (Commercial Terms §B;
  see research doc). **No** zero-data-retention header is set in the request
  (`anthropic.ts:44-48`) — ZDR would be a negotiated agreement. See gap G-6.
- **Cache:** identical inputs reuse `LlmAnalysisCache` (`schema.prisma:634-646`),
  tenant-scoped, **no TTL — retained indefinitely**. Deterministic recompute
  never calls the LLM.

### 2f. Analyses, recommendations, reports (customer outputs)
- `AnalysisRun` → `Recommendation` → `PlanningAnalysis` / `ReportExport`, all
  carrying `companyId` and gated by review before export
  (`ReviewStatus`, `schema.prisma`). No deletion path (gap G-2).

### 2g. Authentication material
- Passwords: bcrypt cost 10 (`packages/api/src/account.ts:36`).
- Sessions: stateless HMAC-SHA256 token, absolute `exp` + `sessionVersion`
  revocation, timing-safe verify (`apps/client/src/lib/session-token.ts`).
- Reset & invitation tokens: only SHA-256 stored, single-use, expiring
  (`schema.prisma:151-189`).

### 2h. Audit log
- `writeAuditLog` writes tenant-scoped rows with a per-row `payloadHash`
  (`packages/api/src/audit.ts`). Integrity is per-row, **not** a hash chain
  (not tamper-evident against an actor who can write the table). Note, not a
  blocker for pilot.

---

## 3. Subprocessors actually in the data path (from code)

| Subprocessor | Purpose | Evidence | Data it receives |
|---|---|---|---|
| Anthropic (Claude API) | AI drafting of structure/profiles | `providers/anthropic.ts` | Redacted planning context + work-item text |
| Atlassian Jira Cloud | Backlog import | `integrations/src/jira/client.ts` | Read-only issue queries (outbound); returns issues |
| Resend | Demo, password-reset, invitation email | `apps/marketing/src/lib/email.ts`, `apps/client/src/lib/auth-emails.ts` | Recipient email + message body |
| Google reCAPTCHA | Demo-form abuse prevention | `apps/marketing/src/lib/recaptcha.ts` | reCAPTCHA token + requester IP |
| Hosting (Railway / Vercel) | Runtime + Postgres | `railway.json`, `apps/marketing/vercel.json` | All data at rest/in transit |

Any public subprocessor list must include these five categories.

---

## 4. Confirmed-good controls (evidence-first)

- Tenant scoping is pervasive: every domain model carries `companyId`; API
  handlers resolve identity via `requireSession()` then `can(user, permission)`.
- Credentials encrypted at rest (AES-256-GCM), never logged.
- AI prompt data is genuinely minimized: only work-item text leaves the tenant;
  financials/rates/budgets/context are priced server-side and never sent
  (by omission, not by the unused allowlist module).
- Session tokens signed, expiring, revocable; CSRF defense-in-depth
  (SameSite + origin + content-type) in `withApi` mutation guard.
- reCAPTCHA has real server-side verification that fails closed.
- Structured request logging is metadata-only.

## 5. Confirmed gaps (feed the ranked risk list)

- **G-1** No deletion of imported Jira data (disconnect keeps `ExternalWorkItem`).
- **G-2** No analysis deletion; **no account closure / company data erasure**.
- **G-6** No provider zero-retention control asserted in the Anthropic request.
- No security headers (CSP/HSTS/X-Frame-Options/nosniff) on either app.
- No public Privacy Policy / Terms / Subprocessor list; demo form collects PII
  and uses Google reCAPTCHA without the disclosure Google's terms require.
- Audit log is per-row hashed but not chained (later enterprise hardening).

(Severity ranking and the additional findings from the security audits are in
`03-risk-ranking.md`.)
