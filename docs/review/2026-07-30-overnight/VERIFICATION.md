# Fresh verification of the overnight fixes

A third independent subagent — not the implementer, not either original
auditor — adversarially attacked every fix in the overnight diff, running its
own DB-backed probes (31 checks, throwaway tenants, verified cleanup) plus the
full api/core/client/evals suites (148 + 96 + 265 + 204, all green at time of
verification).

## Verdicts

| # | Fix | Verdict | Notes |
|---|---|---|---|
| 1 | Recompute pricing pinning | **CONFIRMED-SOUND** | Attacked with chained recomputes under a 10×-moved snapshot, `aiPriceMultiplier` overrides, `aiToolingAvailable:false` chains, and stripped legacy rows: totals reproduce, dates stay pinned, override semantics persist, legacy warning fires exactly once. Nuance: an overridden child's stored prices differ from its (original) snapshot date by design; the ×N provenance lives in `overridesJson`. |
| 2 | Model matching | **CONFIRMED-SOUND** | Exact beats `:batch` variant; colon survives normalization so containment can't return; null-priced entries fall back with a warning that reaches both the response and `warningsJson`. Cosmetic wording ("no pricing entry" vs matched-but-unpriced) fixed in cycle 2; cross-provider suffix ambiguity resolves first-entry but is disclosed by the mapping warning and pinned thereafter — accepted. |
| 3 | `ai_orchestration` probe | **CONFIRMED-SOUND** | Calibrated costConfig preserved (spread, not clobbered); no mutation leaks; driver present in real analysis responses and regenerated on recompute of pre-fix rows. |
| 4 | Calibration scope fix | **CONFIRMED-SOUND** | Absent/rejected recommended id → full-backlog fallback; non-recommended candidates can't influence; all-deferred → null; legacy id-less packets never excluded. |
| 5 | meteredComplete P2002 tolerance | **CONFIRMED-SOUND** | Catch wraps only the cache upsert; other tables' P2002s and non-P2002 errors propagate. |
| 6 | Jira sync upsert + sanitized errors | **CONFIRMED-SOUND** | Atomic on the schema's unique key; racing loser writes fresh data; audit carries only sanitized text. Accepted: loser counts its upsert as "created"; sanitizer is first-line heuristic (Prisma's paths sit on line 2). |
| 7 | `$transaction` persistence | **CONFIRMED-SOUND** | All four writes inside `tx`; metering/misuse writes intentionally outside (spend records must survive analysis failure). Engines run before the tx opens; measured 209ms for a 16-item create vs the 5s interactive timeout. |
| 8 | Rate default 10→30 | **HOLE-FOUND → fixed (cycle 2)** | The service default changed but `packages/db/scripts/provision-company.ts` still provisioned 10/min, `schema.prisma` defaulted 10, and `docs/pilot-onboarding.md` documented 10 — so provisioned pilots kept the defect. Cycle 2: all three updated + migration `20260730050000_usage_rate_default_30` (new default 30; rows still on the un-tuned 10 moved to 30; explicit other values preserved — the smoke tenant's 5 and eval tenant's 60 survive). |
| 9 | `includedDataCategories` accuracy | **CONFIRMED-SOUND** | Verified against the actual prompt builders; no consumer depends on the old slugs. |
| 10 | Error-envelope mapping | **CONFIRMED-SOUND** | P2002 branch ordering correct; review-required CONFLICT keeps `retryable:false` while race CONFLICT gets `true`; no route relied on always-INTERNAL; no double logging; Retry-After verified. |
| 11 | Client distDir split | **CONFIRMED-SOUND** | Dev server healthy post-change; no `.next` path references anywhere. (The implementer separately verified a real production build lands in `.next-build` with the dev server surviving — login 200 after build.) |
| 12 | cost-model.md rewrite | **HOLE-FOUND → fixed (cycle 2)** | All formulas and the audited example verified numerically against engine output (orchestration $18,751.20 = 180.3h × $104/h reconciles exactly). Two doc claims contradicted code and were corrected: coordination's avg-rate fallback is 0, not $90 (only orchestration falls back to $90); logged outcomes calibrate effort correction, not rework probability. A rounding footnote was added to the example table. |

## New defects introduced by the diff

None found. Explicitly checked: `writeAuditLog` signature change against all
callers, `Prisma` re-export, removed `redactForLlm` import, assumption-string
changes vs presentation regexes and eval goldens (204/204), capacity note
compilation, story-point label replay on recompute.

## Residual accepted risks (unchanged from REPORT.md §9)

Soft spending cap under concurrency; no idempotency keys; dormant review-floor
rate asymmetry; per-process login limiter; `.pnpm-store/` hygiene; single
pricing source. Each carries a written rationale and a bounded exposure.
