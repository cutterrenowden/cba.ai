# `@cba/api`

Server-side domain services for the client platform.

This package orchestrates analysis, review, reporting, audit logging, and integrations. It is intended for use from **server actions** and **route handlers**, not from browser components.

## Purpose

- Enforce RBAC and tenant scoping
- Run task/program analysis pipelines (AI proposals → deterministic decision engine)
- Record human review decisions
- Export reports with review gates
- Write append-only audit events
- Manage integration connect/disconnect and Slack notifications

## Requirements

- `@cba/core`, `@cba/db`, `@cba/ai`, `@cba/integrations`
- Authenticated `SessionUser` (`id`, `email`, `name`, `role`, `companyId`)
- Env:
  - `APP_URL` (optional) for Slack deep links

## Import

```ts
import {
  runTaskAnalysis,
  submitReviewDecision,
  exportReport,
  writeAuditLog,
  assertCan,
} from "@cba/api";
```

## Scripts

```bash
npx pnpm --filter @cba/api test
npx pnpm --filter @cba/api build
```

## Module map

| File | Responsibility |
|---|---|
| `src/rbac.ts` | Role permission matrix (`can` / `assertCan`) |
| `src/audit.ts` | Append-only audit writer + payload hash |
| `src/assumptions.ts` | Load latest rate assumptions for a tenant |
| `src/analysis.ts` | Task + internship program analysis orchestration |
| `src/review.ts` | Human review decisions |
| `src/reports.ts` | Markdown/JSON export with review gate |
| `src/slack.ts` | Slack notification dispatch (if connected) |
| `src/integrations.ts` | List/connect/disconnect providers |
| `src/index.ts` | Public exports |

## Session user shape

```ts
type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "manager" | "finance_analyst" | "reviewer" | "admin";
  companyId: string;
};
```

`companyId` must come from auth, never from client-supplied body fields.

## RBAC matrix

| Action key | Roles |
|---|---|
| `manageTasks` | manager, admin |
| `manageProjects` | manager, admin |
| `managePrograms` | manager, admin |
| `manageAssumptions` | finance_analyst, admin |
| `runAnalysis` | manager, finance_analyst, admin |
| `viewRecommendations` | manager, finance_analyst, reviewer, admin |
| `reviewRecommendations` | reviewer, admin |
| `viewAudit` | reviewer, admin |
| `exportReports` | manager, finance_analyst, reviewer, admin |
| `logOutcomes` | manager, finance_analyst, admin |
| `adminSettings` | admin |
| `manageIntegrations` | admin |

Unauthorized calls throw `Error("Forbidden: ...")`.

## Service API

### Analysis

#### `runTaskAnalysis(user, taskId)`

Runs the full task pipeline:

1. Load task (tenant-scoped)
2. Detect prohibited data / misuse (`@cba/core`)
3. Mock agents (`@cba/ai`) produce structured estimates
4. Deterministic decision engine (`@cba/core`) ranks options
5. Persist `AnalysisRun` + `Recommendation`
6. Audit + optional Slack notifications

Returns `{ run, recommendation }`.

#### `runProgramAnalysis(user, programId)`

Program-economics analysis only (not candidate selection). Uses intern program inputs and deterministic ranking.

### Review

#### `submitReviewDecision(user, input)`

```ts
{
  recommendationId: string;
  decision: "approve" | "reject" | "override" | "request_info";
  reasonCode: string;   // required
  reason: string;       // required
  selectedOption?: string;
  changedAssumptions?: Record<string, unknown>;
}
```

Stores previous recommendation snapshot, updates review status, audits, notifies Slack.

### Reports

#### `exportReport(user, recommendationId, format)`

`format`: `"markdown" | "json"`.

Throws if human review is required and unresolved (`pending`, `rejected`, `info_requested`, etc. — only `approved` / `overridden` / `not_required` pass).

Persists `ReportExport`, audits, notifies Slack.

### Audit

#### `writeAuditLog({ companyId, actorId?, eventType, targetId?, payload? })`

Creates an append-only `AuditLog` row with SHA-256 `payloadHash`.

Common event types:

- `task.created` / `project.created` / `program.created`
- `assumption.changed`
- `analysis_run.created`
- `recommendation.generated`
- `review.decision` / `review.override`
- `report.exported`
- `outcome.logged`
- `integration.connected` / `integration.disconnected`
- `slack.notification_sent`
- `prohibited_data.detected`
- `misuse.automated_hiring_attempt`
- `admin.settings_updated`

### Integrations

#### `listIntegrations(user)`

#### `connectIntegration(user, provider, credentials?)`

#### `disconnectIntegration(user, provider)`

Providers match `@cba/integrations` ids (`slack`, `hris`, `payroll`, ...).

### Slack

#### `notifySlack(companyId, { eventType, title, summary, deepLinkPath })`

No-ops unless Slack is `connected` and the event is enabled in `notificationConfig`. Messages are intentionally concise and redacted by default.

Supported event types (seed defaults enabled for Slack):

- `analysis_completed`
- `human_review_requested`
- `review_decision`
- `report_exported`
- `prohibited_data_warning`

## Analysis pipeline detail

```text
Task/Program input
  → safety detectors (@cba/core)
  → mock agents (@cba/ai)  [structured proposals only]
  → load rates/settings (@cba/db)
  → runDecisionEngine (@cba/core)  [math + gates + sensitivity]
  → persist recommendation
  → audit + notifications
```

If agents fail in future real-LLM mode, callers should degrade to deterministic estimates when enough inputs exist (blueprint requirement).

## Testing

`src/reports.test.ts` covers export blocking/allowing via `@cba/core` review gate helpers.
