# @cba/contracts

Public schemas, TypeScript types, and JSON fixtures shared between the
backend and the frontend. This is the **only** package new frontend features
should program against for API shapes.

Rules:

- Depends on `zod` only. Never imports Prisma, `@cba/core`, `@cba/api`, or
  anything server-side, so the frontend can import it safely.
- Every API response envelope and every fixture embeds `SCHEMA_VERSION`
  (see `src/version.ts` for semver semantics).
- Breaking schema changes require a major version bump plus an entry in the
  changelog section of `docs/frontend-integration/README.md`.
- Fixtures in `fixtures/` are schema-validated by `src/contracts.test.ts`
  and must never contain secrets (CI scans them).

Usage:

```ts
import { ApiErrorResponseSchema, SCHEMA_VERSION } from "@cba/contracts";
```

See [docs/frontend-integration/README.md](../../docs/frontend-integration/README.md)
for endpoint documentation and integration guidance.
