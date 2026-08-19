# Deletion, retention & UX completion (2026-07-31, phase 2)

Continuation of the trust/security pass. Independent verification of phase 1 +
completion of the deletion/retention lifecycle, UX transparency, and doc review.
Nothing pushed. Full suite: **985 tests pass, 0 fail.**

## 1. reCAPTCHA — verified, no change needed

Traced end to end against code + tests:
- Client token generation gated on the public site key (`demo-request-form.tsx`).
- Server verify (`recaptcha.ts`) checks `success`, `action`, `hostname`, and
  score (default 0.5); fails closed on non-OK/throw/missing token.
- Wired in `api/demo-request/route.ts` with origin+content-type guard, per-IP and
  per-email rate limits, honeypot; token never logged.
- Production env (`RECAPTCHA_SECRET_KEY`, `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`)
  asserted at startup (`marketing/env.ts`); missing config fails closed.
- 12 verification unit tests + 21 route tests cover accept/reject/outage.
- **Only unverifiable-from-repo item:** whether the two env vars are actually
  set in the live marketing deployment (infra). Code fails closed without them.

**Verdict:** implemented and testable; no code change. Do not assert "active in
production" without confirming the deployment env — flagged as infra.

## 2. Deletion & retention — implemented

New module `packages/api/src/deletion.ts` (transactional, tenant-scoped, ordered
children-before-parents, mirroring `reset-smoke-tenant.ts`):

- `deleteAnalysis(user, id)` — deletes an analysis **and its recompute lineage**
  (parentId is a scalar; whole lineage removed to avoid dangling refs) plus each
  run's recommendation, review decisions, exports, outcomes. Auth `deleteAnalyses`.
- `deleteWorkspace(user, {password, confirmationName})` — admin-only account
  closure; re-verifies password AND exact workspace name; erases every
  company-owned row incl. integration credentials, then the company. Auth
  `deleteAccount`.
- `enforceRetentionForCompany` / `enforceRetentionAllCompanies` — deletes content
  older than `AdminSettings.retentionDays`: analysis lineages (only when the
  **newest** member is past the cutoff, so recent recomputes never lose a
  parent), audit logs, sync runs, LLM cache. Imported Jira items are current-state
  mirror data and are intentionally excluded (removed via purge/disconnect/close).
  Runner: `pnpm --filter @cba/api retention:run` (scheduling is infra).

Routes: `DELETE /api/v1/analyses/:id`, `DELETE /api/v1/account` (clears session),
plus the existing `DELETE /api/v1/integrations/jira/data`. Two new RBAC
capabilities (`deleteAnalyses`, `deleteAccount`). Error mapping added for
`DeletionConfirmationError`.

**What deletion covers:** DB records (analyses, recs, reviews, exports, outcomes,
Jira items, sync runs, LLM cache), integration credentials (on workspace delete).
Application logs are metadata-only by design. **Cannot delete automatically
(documented):** hosting-provider backups, Anthropic's ~30-day API retention,
Resend email logs, Google reCAPTCHA data — all age out on provider schedules.

Tests: `packages/api/src/deletion.test.ts` — 13 tests: authorization (role
denial), cross-tenant (tenant B untouched; can't delete another tenant's
analysis), cascade/subtree completeness, recompute-lineage, retention windows
(incl. dangling-ref safety and per-company `retentionDays`), and **failure/
rollback** (wrong password/name deletes nothing).

## 3. UX transparency & discoverability

- **Jira card**: read-only statement; a "What gets imported, and what is sent to
  AI" disclosure (exact fields imported; only titles/descriptions sent to
  Anthropic; rates/budgets/context never sent; how to choose items per analysis);
  a "Delete imported Jira data" danger-zone button (available whenever a
  connection row exists, since data persists after disconnect).
- **Analysis page**: "Delete analysis" panel for authorized roles.
- **Account page**: a "Your data" panel linking the disconnect / delete-Jira /
  recompute / export / correct-context / delete-analysis controls in one place;
  an admin-only "Delete workspace" form (type-name + password, submit disabled
  until the name matches).
- Output surfaces already distinguish inputs vs AI-interpreted vs assumptions vs
  deterministic vs provisional vs limitations via `EvidenceSummary` (verified in
  phase 1); no change needed there. Existing `WorkItemPicker` already lets users
  choose which synced items feed an analysis (the supported exclusion point).

## 4. Legal/trust drafts — updated to match implementation

Updated (claims now backed by shipped code): `account-export-and-deletion.md`,
`privacy-policy.md` (§6), `security-and-trust.md` (lifecycle + limitations),
`data-processing-addendum.md` (§7 erasure — gap note replaced with the real
status + provider-schedule residual), `jira-permissions-and-data-use.md`, and the
claim-to-control matrix (04) lifecycle rows. All remain **DRAFTS requiring
attorney review**; still no SOC 2 / ISO / HIPAA / GDPR-compliant / zero-retention
/ pen-test / guaranteed-security claims.

## Test results
pricing 17 · contracts 23 · marketing 79 · integrations 23 · db 14 · core 109 ·
ai 23 · api 183 (+13 deletion) · evals 204 · client 310 = **985 pass, 0 fail.**
Typechecks clean for contracts, ai, api, client. (Pre-existing marketing
`env.test.ts` tsc-only nit is unrelated and unchanged.)
