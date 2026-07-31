# `@cba/api` source

Domain service modules. Prefer package docs: [../README.md](../README.md).

| File | Role |
|---|---|
| `rbac.ts` | Permission checks |
| `audit.ts` | Append-only audit log writer |
| `planning.ts` | Analysis orchestration: context load, LLM path, packets, engines, persist, recompute |
| `packets.ts` | Shared deterministic WorkItem → WorkPacket mapping |
| `calibration.ts` | Predicted-vs-actual calibration window + outcome logging |
| `capacity.ts` | Standalone capacity report incl. the absorption ceiling over the synced backlog |
| `context.ts` | Company-context import with provenance + completeness |
| `jira.ts` / `jira-sync.ts` | Jira connect (encrypted credentials) and manual read-only sync |
| `review.ts` / `review-api.ts` | Human review decisions + contract-shaped review endpoints |
| `reports.ts` / `reports-api.ts` | Report export + review gate |
| `usage.ts` | LLM metering: quotas, rate limits, input-hash cache |
| `invitations.ts` / `password-reset.ts` / `tokens.ts` / `account.ts` | Auth self-service |
| `credentials.ts` | AES-256-GCM credential sealing |
| `index.ts` | Barrel export |
