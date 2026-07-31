# Claim-to-control matrix (2026-07-31)

For each customer-facing claim: proposed wording, whether it is **true today**
(after this pass's fixes), the supporting evidence, missing controls, residual
risk, and whether it is **safe to publish now**.

Legend for "Publish now": ✅ yes · ⚠️ yes, with the exact wording shown (do not
broaden) · ⛔ not yet.

---

## A. AI data use

| Claim (proposed wording) | True today? | Evidence | Missing controls | Residual risk | Publish now |
|---|---|---|---|---|---|
| "Your content is not used to train shared AI models." | **Yes** | Anthropic Commercial Terms §B: "Anthropic may not train models on Customer Content from Services." ARCHITECT uses the standard Anthropic API. | Contractual — depends on Anthropic terms staying in force; ARCHITECT itself doesn't train anything. | Provider policy change (low). | ✅ |
| "Only your work-item text (titles and descriptions) is sent to the AI provider; rates, salaries, budgets and staffing costs are never sent." | **Yes** | `planning.ts:190-216` sends only work-item text; `includedDataCategories` recorded per analysis; financials priced deterministically server-side. | — | Pasted free-text could contain sensitive data the user chose to include. | ✅ |
| "We disclose our AI provider (Anthropic) and all subprocessors." | **Yes** (once the list is published) | `providers/anthropic.ts`; subprocessor draft written. | Publish the subprocessor page. | — | ⚠️ publish `docs/trust/subprocessors.md` first |
| "Zero data retention with our AI provider." | **No** | Standard Anthropic API retains inputs/outputs ~30 days by default; ZDR is a separately negotiated agreement not in place. | Negotiate Anthropic ZDR; set the header. | Misrepresentation / FTC §5. | ⛔ |
| "Anthropic deletes API inputs/outputs within 30 days (absent legal/safety exceptions)." | **Yes** | Anthropic retention policy. | — | Provider policy change. | ⚠️ state "per Anthropic's policy" |
| "Recommendations stay under human control; ARCHITECT never auto-executes plans." | **Yes** | Review-gated export (`ReviewStatus`), deterministic recompute never calls the LLM, no tool/function calling. | — | — | ✅ |
| "ARCHITECT does not make hiring or employment decisions." | **Yes** | `ResourceProfile` has no person-name column (role-level only); system prompt bans named-individual evaluation; `misuse.automated_hiring_attempt` audit gate. | — | — | ✅ |

## B. Data collection & minimization

| Claim | True today? | Evidence | Missing | Residual | Publish |
|---|---|---|---|---|---|
| "We collect only what's needed to plan." | **Yes** | Allowlisted context; Jira `rawJson` trimmed (drops description from raw); assignee/comments/attachments never fetched. | — | — | ✅ |
| "Jira access is read-only." | **Yes (by construction)** | `JiraClient` issues only GETs; no write verbs exist. | The API token is technically full-permission (not scope-limited) — say "we only ever read," not "we are technically prevented from writing." | Token compromise could write if reused elsewhere. | ⚠️ "we only read; we recommend a scoped service-account token" |
| "You can preview and choose which items feed an analysis." | **Partly** | `WorkItemPicker` selects synced items per analysis. | No preview/exclusion BEFORE sync writes to the DB. | Over-collection at sync. | ⚠️ "choose which synced items feed each analysis" (do not claim pre-sync preview) |
| "You can exclude sensitive fields (rates) from AI prompts." | **Yes (already the default)** | Rates/budgets never sent regardless; `allowRatesInPrompts` opt-in exists but the live path never sends context anyway. | — | — | ✅ |

## C. Security & isolation

| Claim | True today? | Evidence | Missing | Residual | Publish |
|---|---|---|---|---|---|
| "Each customer's workspace is isolated." | **Yes** | Every model carries `companyId`; all queries scoped; no cross-tenant IDOR found across 24 surfaces; `tenant-isolation.test.ts`. | HTTP-layer isolation tests; some models isolated only via relations. | A future `findUnique({id})` refactor. | ✅ |
| "Data is encrypted in transit and at rest." | **Mostly** | TLS to Jira/Anthropic (enforced/hardcoded https); platform-terminated inbound TLS; Jira credentials AES-256-GCM at rest; passwords bcrypt; tokens SHA-256. | DB payloads (issue text, analyses) are plaintext in Postgres (disk-encryption is provider-level); Postgres TLS not code-enforced. | — | ⚠️ "encrypted in transit; credentials encrypted at rest; hosted on encrypted infrastructure" — do NOT claim field-level encryption of all data |
| "Integration credentials are encrypted at rest and never returned by the API." | **Yes** | `credentials.ts` AES-256-GCM; status responses expose only the site host. | — | — | ✅ |
| "Production access is restricted and audited." | **Partly** | App-level audit log exists (append-only by convention, per-row hashed). | No documented production-access controls, no tamper-evident chain. | Insider/DB-write tampering. | ⚠️ describe the app audit log only; do not claim formal access controls |
| "We rate-limit and protect against abuse." | **Yes** | reCAPTCHA (real server verify), login/IP limiters, honeypot. | In-memory limiters don't survive multi-instance. | — | ✅ |

## D. Lifecycle controls

| Claim | True today? | Evidence | Missing | Residual | Publish |
|---|---|---|---|---|---|
| "You can disconnect Jira." | **Yes** | `disconnectJira` clears credentials. | — | — | ✅ |
| "You can delete imported Jira data." | **Yes** | `purgeJiraData` + `DELETE /api/v1/integrations/jira/data`, wired to a UI button in the Jira card (tenant-scoped, tested). | — | — | ✅ |
| "You can delete analyses." | **Yes (new)** | `deleteAnalysis` + `DELETE /api/v1/analyses/:id`, UI button on the analysis page; deletes the recompute lineage + subtree; tested (authz, cross-tenant, cascade). | — | — | ✅ |
| "You can close your workspace and have its data deleted." | **Yes (new)** | `deleteWorkspace` + `DELETE /api/v1/account`, admin-only, password + name double-confirmation; ordered transactional erase incl. credentials; tested (authz, failure-rollback, cross-tenant). | Subprocessor-held copies age out on their schedules (disclosed). | Backups/provider retention persist briefly. | ⚠️ publish with the "what deletion cannot reach" disclosure |
| "We enforce a data retention schedule." | **Mechanism yes; scheduling is infra** | `enforceRetentionForCompany`/`enforceRetentionAllCompanies` + `retention:run` script, driven by `AdminSettings.retentionDays`; tested. | Must be scheduled by deployment infra (cron) to run automatically. | Over-retention until scheduled. | ⚠️ "we run a retention job" — confirm the schedule is active before implying "automatic" |
| "Export your data." | **Partly** | Per-recommendation report export (md/json). | No full-account export. | Portability (Art. 20). | ⚠️ "export analyses as Markdown/JSON" only |

## E. Certifications & assurances — BLOCKED unless evidence exists

| Claim | Publish now | Why |
|---|---|---|
| SOC 2 (Type I/II) | ⛔ | No CPA attestation report exists. FTC §5 risk (cf. Verkada $2.95M). |
| ISO 27001 | ⛔ | No accredited-body certificate. |
| HIPAA compliant / BAA available | ⛔ | Not architected for PHI; instead **prohibit PHI in the AUP** (Harness model). |
| GDPR / CCPA "compliant" (as a badge) | ⛔ | No general certification exists; say instead "we act as a processor / service provider, sign DPAs, disclose subprocessors, and support access/deletion/export." |
| "Penetration tested" / "independently audited" | ⛔ | No completed test/audit report. |
| "Fully secure" / "impossible to leak" / "zero retention" | ⛔ | Categorically unprovable / false. |
| "Enterprise-grade / bank-level security" | ⛔ | Substantiation-free superlative; describe concrete controls instead. |

## Safe, defensible positioning line (composed only of ✅/⚠️ claims)

> "ARCHITECT is planning decision-support. Your backlog and context stay in
> an isolated per-customer workspace. Only work-item text is sent to our AI
> provider, Anthropic — never your rates, salaries, budgets, or staffing costs
> — and Anthropic does not train models on it. Jira access is read-only. Every
> recommendation is reviewed by a person before it leaves the product; the
> engine never makes hiring or employment decisions. You can disconnect Jira
> and delete the data we imported. We're pre-certification: we don't yet hold
> SOC 2 or ISO 27001, and we'll tell you exactly where we are in any security
> review."
