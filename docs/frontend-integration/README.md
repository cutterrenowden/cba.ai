# Frontend integration guide

Backend contract documentation for the planning-copilot backend. This file is
the **milestone gate** for the Phase 1 backend: the milestone is not complete
until every section below is filled in.

Maintained by the backend branch. Updated in the same commit as any change to
`@cba/contracts` schemas, API endpoints, or fixtures.

Status legend: sections marked **(pending Tn)** are filled in when the
referenced backend task lands. Task ids map to the approved roadmap plan.

---

## 1. Architecture (pending T12)

Backend modules, package ownership, deterministic vs LLM module map,
pricing-data flow, persistence, review/audit flow.

Canonical request flow:

Frontend
→ API validation (`@cba/contracts` schemas)
→ context normalization (provenance tagging)
→ LLM proposal layer (`@cba/ai`, redacted input; proposals only)
→ deterministic planning engine (`@cba/core`)
→ scenario generation
→ cost/capacity/timeline calculation
→ policy filtering
→ recommendation selection
→ persistence/audit (`@cba/api` + `@cba/db`)
→ API response (contracts envelope + `schemaVersion`)
→ frontend rendering

Core invariant: **LLM outputs are proposals.** Every number rendered in the
UI is recomputed deterministically in `@cba/core`.

## 2. Local development (pending T13)

- Node.js 20+, pnpm 9+ (`npx pnpm` works without a global install)
- Install: `npx pnpm install`
- Database (SQLite, local MVP):
  `npx pnpm --filter @cba/db exec prisma db push` then
  `npx pnpm --filter @cba/db seed`
- Backend dev: `npx pnpm dev:client` (serves `/api/v1/*` route handlers)
- Tests: `npx pnpm --filter "./packages/**" test`
- Typecheck: `npx pnpm --filter "./packages/**" build`
- CI: `.github/workflows/ci.yml` runs typecheck + tests + fixture secret scan
  on every push/PR. CI uses the mock LLM provider only and never requires a
  real provider key.

Environment variable names (values are never committed):
`DATABASE_URL`, `AUTH_SECRET`, `APP_URL`, `LLM_MODE`, `LLM_PROVIDER`,
`LLM_MODEL`, `ANTHROPIC_API_KEY`.

## 3. Shared schemas (started, grows with each task)

- Package: `@cba/contracts` (`packages/contracts`) — zod-only, safe to import
  from frontend code.
- `SCHEMA_VERSION` (`src/version.ts`): embedded in every response envelope
  and fixture. Semver; breaking schema change ⇒ major bump ⇒ entry in the
  changelog section below.
- Envelopes (`src/errors.ts`): success `{ schemaVersion, data }`, error
  `{ schemaVersion, error: { code, message, details?, retryable } }`.
- Import example:

```ts
import { ApiErrorResponseSchema, SCHEMA_VERSION } from "@cba/contracts";
```

- Internal vs public: `@cba/core` engine types are internal; they are mapped
  to public contracts schemas at the API boundary.
- Runtime validation: the frontend should parse responses with the matching
  schema and warn on major-version mismatch (example in section 5).

## 4. API endpoints (pending T13)

Per endpoint: method, path, purpose, authentication, authorization key,
request/response schemas, error codes, status codes, LLM usage, deterministic
behavior, persistence, retry/timeout/idempotency, audit events.

## 5. Frontend-safe API examples (pending T13)

Documented TypeScript examples: request validation, response Zod validation,
AbortController + timeout, structured error handling, retry guidance,
authentication, type-safe returns. Documentation only — no API client is
added to `apps/client` by the backend branch.

## 6. Frontend field mapping (pending T14)

Backend field → UI element mapping for Plan Composer, Scenario Simulator,
Capacity Board, task-assignment views, intern planning, mentor/reviewer
capacity views, cost display, timeline display, confidence ranges,
assumptions, sensitivity results, warnings, clarification questions, approval
gates, source/methodology displays, predicted-vs-actual (Phase 4).

## 7. Deterministic recomputation (pending T12)

Field-level table: which edits recompute deterministically via
`POST /api/v1/analyses/:id/recompute` (no LLM call) versus which invalidate
cached task understanding and require a new `POST /api/v1/analyses`.

## 8. Fixtures (started, completed by T14)

Location: `packages/contracts/fixtures/*.json`. Every fixture embeds
`schemaVersion`, passes Zod validation in `contracts.test.ts`, and contains
no secrets (CI-scanned).

Every fixture is registered in `packages/contracts/src/fixture-schemas.ts`
(fixture name → schema); the contract test fails if a fixture is missing,
unregistered, or schema-invalid.

Current catalog:

| Fixture | Schema | Description |
|---|---|---|
| `error-validation` | `ApiErrorResponseSchema` | 400 body when request validation fails |
| `error-authentication` | `ApiErrorResponseSchema` | 401 body when no valid session |
| `error-rate-limit` | `ApiErrorResponseSchema` | 429 body with retry-after detail |
| `error-timeout` | `ApiErrorResponseSchema` | 504 body for analysis timeout |
| `error-usage-limit-exceeded` | `ApiErrorResponseSchema` | 429 body when the monthly included AI usage is exhausted |
| `llm-unavailable` | `ApiErrorResponseSchema` | 503 body when the AI provider is down (retryable) |
| `context-import-template` | `ContextImportSchema` | Pilot-facing JSON import template (hand-authored reference) |
| `context-complete` | `CompanyContextSchema` | Stored context from the full template; completeness 1.0 |
| `context-missing-fields` | `CompanyContextSchema` | Sparse import; lowered completeness + `missingFacts` |
| `context-contradictory` | `CompanyContextSchema` | Mentor capacity conflict; both values kept in `factMeta` |
| `analysis-success` | envelope(`AnalysisResponseSchema`) | Full successful analysis with candidates, sensitivity, assumptions |
| `scenarios-multiple-staffing` | envelope(`ScenarioSetSchema`) | The scenario set alone (multiple staffing compositions) |
| `scenario-cheapest` | `{ schemaVersion, plan }` | Named card: lowest expected cost |
| `scenario-fastest` | `{ schemaVersion, plan }` | Named card: shortest expected duration |
| `scenario-lowest-risk` | `{ schemaVersion, plan }` | Named card: lowest composite risk |
| `scenario-balanced-recommendation` | `{ schemaVersion, plan }` | Named card: balanced pick (the recommendation) |
| `scenario-ai-heavy` | `{ schemaVersion, plan }` | AI implementation with human review |
| `scenario-engineer-heavy` | `{ schemaVersion, plan }` | Engineer-led delivery |
| `scenario-intern-friendly` | `{ schemaVersion, plan }` | Intern pod with mentor + structured review |
| `scenario-insufficient-mentor-capacity` | `{ schemaVersion, plan }` | Rejected plan: mentor capacity binding constraint |
| `scenario-insufficient-reviewer-capacity` | `{ schemaVersion, plan }` | Rejected plan: reviewer capacity binding constraint |
| `scenario-too-many-interns` | `{ schemaVersion, plan }` | Rejected plan: intern count exceeds supported range |
| `analysis-no-viable-plan` | envelope(`AnalysisResponseSchema`) | Every candidate rejected; structured reasons kept |
| `analysis-missing-information` | envelope(`AnalysisResponseSchema`) | Sparse context: clarification questions + lowered confidence |
| `analysis-low-confidence` | envelope(`AnalysisResponseSchema`) | Low-confidence variant of the sparse-context run |
| `analysis-conflicting-information` | envelope(`AnalysisResponseSchema`) | Contradictory context surfaced as warnings |
| `pricing-unavailable` | envelope(`AnalysisResponseSchema`) | Pricing snapshot down: fallback rates + warning, `pricingFetchedAt: null` |
| `analysis-high-risk-approval-required` | envelope(`AnalysisResponseSchema`) | AI on security-sensitive work: explicit approval required |
| `analysis-approved` | envelope(`AnalysisResponseSchema`) | Post-review state: `reviewStatus: approved` |
| `analysis-rejected` | envelope(`AnalysisResponseSchema`) | Post-review state: `reviewStatus: rejected` |
| `usage-summary` | envelope(`UsageSummaryResponseSchema`) | Month-to-date usage vs policy |
| `pricing-models` | envelope(`PricingModelsResponseSchema`) | Model pricing with freshness metadata |

Regeneration (deterministic; review the git diff):

- Context fixtures: `npx pnpm --filter @cba/contracts fixtures:regen`
- Planning fixtures (run the real engines, no DB/LLM):
  `npx pnpm --filter @cba/api fixtures:planning`

Hand-authored seeds (`context-import-template`, `error-*`, `llm-unavailable`,
`usage-summary`, `pricing-models`) are never overwritten by generators.

Contract-test command: `npx pnpm --filter @cba/contracts test`

### Context import format (pilots, pre-UI)

Pilots load company context by POSTing JSON matching `ContextImportSchema`
(see `context-import-template` fixture for a complete worked example) to the
context import endpoint (section 4, pending T13). Validation failures return
`VALIDATION_ERROR` with Zod issues in `details.issues`. On success the server
converts the import to provenance-tagged stored context
(`buildCompanyContext`): every provided fact is `company_provided`, every
absent weighted fact appears in `missingFacts` and lowers
`completenessScore` per the documented `COMPLETENESS_WEIGHTS`.

## 9. Errors (complete)

Stable shape: `{ schemaVersion, error: { code, message, details?, retryable } }`.

| Code | HTTP | Retryable | Recommended frontend behavior |
|---|---|---|---|
| `VALIDATION_ERROR` | 400 | no | Show field errors from `details.issues` |
| `UNAUTHORIZED` | 401 | no | Redirect to login |
| `FORBIDDEN` | 403 | no | Show permission message; hide action |
| `NOT_FOUND` | 404 | no | Show not-found state |
| `CONFLICT` | 409 | no | Reload resource, prompt user |
| `CONTRADICTORY_CONTEXT` | 409 | no | Surface both conflicting values; link to context |
| `NO_VIABLE_PLAN` | 422 | no | Render structured rejection reasons |
| `MISSING_INFORMATION` | 422 | no | Render clarification questions |
| `RATE_LIMITED` | 429 | yes | Backoff using `details.retryAfterSeconds` |
| `USAGE_LIMIT_EXCEEDED` | 429 | no | Show usage limit state; link to usage page |
| `INTERNAL` | 500 | no | Generic error state |
| `LLM_INVALID_OUTPUT` | 502 | no | Suggest retry later; report |
| `LLM_UNAVAILABLE` | 503 | yes | Retry with backoff |
| `PRICING_UNAVAILABLE` | 503 | yes | Results may still render with fallback rates + warning |
| `TIMEOUT` | 504 | yes | Retry with backoff |

## 10. Authentication and authorization (current state)

- Session: `cba_session` HMAC-SHA256-signed cookie (`AUTH_SECRET`), httpOnly,
  sameSite lax, 7-day maxAge. Set by `POST /api/login`, cleared by
  `POST /api/logout`.
- Roles: `manager`, `finance_analyst`, `reviewer`, `admin`. Permission keys
  enforced in `@cba/api` (`can`/`assertCan`). Per-endpoint keys documented in
  section 4.
- Organization scoping: `companyId` always comes from the session, never from
  the request body.
- Limitations: single company per user; no SSO/OIDC/MFA (Phase 4, not
  implemented).

## 11. Persistence and audit (pending T12)

Prisma models, analysis lifecycle, plan versioning, review → approval →
export gating, audit event catalog, recomputation history, calibration
records (Phase 4 placeholder).

## 12. Secrets and security (complete)

Server-side only, never in frontend source, `NEXT_PUBLIC_*` variables,
browser responses, fixtures, logs, or commits:

`CURSOR_API_KEY`, `ANTHROPIC_API_KEY` (and any future LLM provider keys),
Jira/Slack/GitHub credentials, `DATABASE_URL` credentials, OAuth secrets,
`AUTH_SECRET`.

CI scans `packages/contracts/fixtures` for secret-shaped strings on every
run. Early testing uses synthetic or explicitly approved non-sensitive data
only.

Data minimization: labor rates, salaries, and budgets are excluded from LLM
prompts by default (`allowRatesInPrompts` per-company opt-in). Every analysis
records which data categories were included in its prompts.

## 13. Branch integration (pending T13)

Required backend commits per surface, package dependency order, safe
cherry-picks, likely conflict files, recommended merge order, schema
synchronization, fixture updates, contract-test commands, version mismatch
handling.

Known now:

- Cofounder-owned and frozen for the backend branch: `apps/marketing/**`.
- Backend additions inside `apps/client` are additive-only under
  `src/app/api/v1/**`.
- Only shared conflict surfaces: `pnpm-lock.yaml` (regenerate on rebase,
  never hand-merge) and root `package.json`.

## 14. Frontend integration checklist (pending T15)

Step-by-step checklist for wiring each surface, filled when the endpoints and
fixtures are complete.

## Changelog

- `1.0.0` — initial contracts package: version constant, error envelope,
  error fixtures. Added context/resource schemas with provenance model and
  the pilot JSON import template. Added plan/scenario schemas
  (`ExecutionPlanSchema`, `ScenarioSetSchema`, `SensitivityResultSchema`)
  and API request/response schemas (`CreateAnalysisRequestSchema`,
  `AnalysisResponseSchema`, `RecomputeRequestSchema`,
  `CapacityReportResponseSchema`, `UsageSummaryResponseSchema`,
  `PricingModelsResponseSchema`).
