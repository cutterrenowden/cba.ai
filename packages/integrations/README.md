# `@cba/integrations`

Provider interfaces and **mock** connectors for Slack and company systems.

Integrations are optional, permissioned, logged, and revocable. Persistence of connection state lives in `@cba/db` via `@cba/api`; this package only implements adapter behavior.

## Purpose

- Define a common provider contract (`connect`, `disconnect`, `health`, optional `notify`)
- Provide mock implementations for MVP demos
- Document scopes and data categories for admin UI
- Leave clear extension points for real OAuth/API clients

## Requirements

- No DB dependency
- No secrets committed in code
- Real credentials are TODO when external apps are available

## Import

```ts
import { getProvider, PROVIDERS, type IntegrationProviderId } from "@cba/integrations";

const slack = getProvider("slack");
await slack.connect({ credentials: { botToken: "xoxb-mock", channel: "#cba-alerts" } });
await slack.notify?.({
  eventType: "analysis_completed",
  title: "Analysis completed",
  summary: "Review required",
  deepLink: "http://localhost:3000/recommendations/abc",
});
```

## Scripts

```bash
npx pnpm --filter @cba/integrations test
npx pnpm --filter @cba/integrations build
```

## Module map

| File | Responsibility |
|---|---|
| `src/types.ts` | Provider ids, metadata, connect/notify contracts |
| `src/providers.ts` | Mock provider implementations + `getProvider` |
| `src/index.ts` | Public exports |
| `src/slack.test.ts` | Connect/notify/disconnect smoke test |

## Provider IDs

| Id | Name | MVP behavior |
|---|---|---|
| `slack` | Slack | Mock connect + `notify` |
| `hris` | HRIS | Mock connect only |
| `payroll` | Payroll | Mock connect only |
| `project_management` | Project management | Mock connect only |
| `jira` | Jira | Real Jira Cloud client (`JiraClient`) + mock connect provider |
| `time_tracking` | Time tracking | Mock connect only |
| `finance` | Finance system | Mock connect only |
| `google_workspace` | Google Workspace | Mock connect only |
| `microsoft_365` | Microsoft 365 | Mock connect only |
| `ai_provider_pricing` | AI provider pricing | Mock connect only |

## Provider interface

```ts
interface IntegrationProvider {
  meta: IntegrationProviderMeta;
  connect(input: ConnectInput): Promise<ConnectResult>;
  disconnect(): Promise<ConnectResult>;
  health(): Promise<{ ok: boolean; detail: string }>;
  notify?(input: NotificationInput): Promise<NotificationResult>;
}
```

### Metadata fields

- `defaultScopes` — least-privilege scopes shown in admin UI
- `dataCategories` — categories of data that would be accessed
- `privacyWarning` — always displayed before connect

### Slack notifications

Mock Slack `notify` returns:

- `success: true`
- `providerMessageId`
- `payload.redacted: true`
- concise text with title, summary, and deep link

**Do not** put sensitive assumptions, PII, or full recommendation JSON into Slack payloads by default.

Connection gating is enforced by `@cba/api` using DB status before calling `notify`.

## Admin UI wiring

`apps/client` `/admin/integrations` lists each provider with:

- status
- scopes
- data categories
- last sync
- connect/disconnect controls
- privacy/security warning

Connect/disconnect mutations go through `@cba/api` and write audit logs.

## Adding a real provider (example: Slack)

1. Keep the `IntegrationProvider` interface
2. Implement OAuth install + token storage (tokens in DB credentials JSON or secrets manager)
3. Replace mock `notify` with Slack Web API `chat.postMessage`
4. Verify request signatures for inbound webhooks
5. Keep redaction defaults and audit logging in `@cba/api`

Mark unfinished credential work with `// TODO:` only where an external app is truly required.
