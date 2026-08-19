# Outcome tracking extension — recorded AI-usage actuals feeding calibration (2026-08-02)

Extends docs/review/2026-08-01-planning-rescue-2/outcome-tracking-mvp.md.
That doc covers labor/cost/schedule actuals; this pass adds the AI side:
recording what agent execution ACTUALLY consumed (tokens, agent-hours,
loops, retries, provider spend) and feeding it back into the three-layer
AI-usage estimator (architecture.md) as company history.

Scope discipline: this pass ships INTERFACES, FIXTURES, and AGGREGATION —
not live provider integrations. Live ingestion was deliberately deferred to
the trust-readiness workstream (data-retention and provider-permission
implications). Nothing in the code, schemas, fixtures, or UI copy may imply
live tracking exists; the schema enforces it (see `source` below).

## Data model (additive, SCHEMA_VERSION stays 1.9.0)

`AiUsageActualsSchema` (packages/contracts/src/ai-usage-actuals.ts), an
optional field on `OutcomeInput` and nullable on `OutcomeRecord`:

```
aiUsageActuals?: {
  source: "manual" | "provider_export_fixture"   // the ONLY two values
  periodCovered?: { from: YYYY-MM-DD, to: YYYY-MM-DD }
  totalTokens?, tokensByType?: { uncachedInput?, cachedRead?, cacheWrite?,
                                 tool?, output? }
  agentHours?     // ACTIVE agent-hours, workspace total
  loops?, retriesObserved?, providerSpendUsd?, notes?
}
```

Every numeric field is optional (partial actuals are the normal case;
missing never becomes zero), non-negative, and finite. Cross-field checks
reject contradictions at the door: an inverted period, or a tokensByType
breakdown that contradicts totalTokens (complete breakdown must reconcile
within 1%; a partial one may fall short of the total but never exceed it).
The token-type vocabulary is identical to the estimator's Layer-1 output so
actuals line up with the estimate they judge.

Storage: `OutcomeRecord.aiUsageActualsJson` (nullable JSONB; migration
`20260801101500_outcome_ai_usage_actuals`), written through
`logAnalysisOutcome` with `JSON_DB_NULL` for "not recorded" (never
`Prisma.DbNull` directly — bundler identity bug). Read side
(`listAnalysisOutcomes`) returns `AiUsageActualsRecordSchema`: the stored
fields plus `tokensPerAgentHour`, DERIVED at read time (recorded tokens ÷
recorded agent-hours; byType sums stand in when the explicit total is
absent) so it can never go stale. Tolerant read: malformed legacy blobs
(e.g. the `{}` the DbNull bug used to write) read as null, never 500.

## Feedback loop

```
recorded actuals (outcomes, latest per analysis, window 20)
  → deriveAiCalibrationFromOutcomes (packages/core/src/plan/ai-actuals.ts)
      median tokens/agent-hour, loops/hour, retry factor; gate ≥3 samples
  → companyCalibration { tokensPerAgentHour }
  → Layer 1 inferAiWorkload scales per-loop token sizes to the measured
      burn, assumption labeled company_history (existing mechanism)
  → Layer 3 validates the calibrated estimate against its INDEPENDENT
      top-down anchor as before — history informs Layer 1, it does not
      replace validation
```

`deriveAiCalibrationFromOutcomes(actuals[]) → { tokensPerAgentHour?,
retryFactor?, loopsPerHour?, sampleSize, confidenceNote,
companyCalibration? }`. Rules, each tested:

- **Minimum-sample gate:** below 3 qualifying samples every metric is null
  and the note says "insufficient history — estimates continue to use
  labeled benchmarks". Metrics gate independently (a workspace may have 3
  token records but only 2 loop counts).
- **Outlier damping: median**, not mean — same choice and same measured
  rationale as the effort calibration in calibration.ts (one mis-logged
  10× export must not own the estimate). Winsorizing was considered and
  rejected: at n=3-10 the winsor quantile is itself set by one sample.
- **Plausibility guard:** a median burn outside [50k, 5M] tokens/agent-hour
  is reported (it is what the records say) but never offered as
  `companyCalibration` — three consistent unit errors must not calibrate
  the engine.
- **company_history by construction:** the only inputs are recorded
  actuals; benchmarks never enter. When the result reaches
  `inferAiWorkload`, the existing assumption text labels it
  company_history.

Exposure today: `getCalibrationOverview` returns an `aiCalibration` block
(observed values + sample size + confidence note). It is OBSERVATION ONLY
— nothing is auto-applied to estimates. Application follows the same
approval-gated, versioned company-parameter path as the effort correction
(a proposed `ai.tokensPerAgentHour` parameter with evidence trail);
that parameter plumbing is designed-only in this pass.

## Provider-export fixture parsing (no live ingestion)

`parseProviderUsageExport(fixture) → AiUsageActuals`
(packages/api/src/ai-usage-actuals.ts) parses a SYNTHETIC daily usage
export (contracts `ProviderUsageExportFixtureSchema`; fixtures
`provider-usage-export-anthropic` and `…-anthropic-partial`, each carrying
a mandatory `fixtureNote` stating it is synthetic). Rules:

- Attribution columns real exports carry (workspace_id, api_key_name) are
  read only to be DISCARDED; tests assert nothing key- or workspace-shaped
  survives into the output. Workspace-level totals only.
- `tool` tokens are never populated (exports bill tool traffic inside
  input); `agentHours`/`loops`/`retries` stay absent (exports cannot know
  them) — partial actuals by design, recordable manually alongside.
- Missing cache columns ⇒ totals labeled a lower bound in notes; partial
  cost columns ⇒ `providerSpendUsd` omitted entirely (a partial sum would
  understate while looking exact).
- Output `source` is always `provider_export_fixture`.

Real export ingestion (file upload or API pull) is future work gated on
the trust workstream: retention policy for provider exports, permission
model, and the no-surveillance commitments below must land first.

## Privacy stance (restated from the MVP doc, enforced by shape)

- Workspace/analysis-level aggregates ONLY. No per-person, per-seat, or
  per-author field exists anywhere in these schemas, and the contracts
  module doc forbids adding one. AI-usage actuals calibrate estimates;
  they do not meter individuals.
- No individual salaries anywhere; labor rates remain role-level on
  ResourceProfile (unchanged from the MVP doc).
- Audit log records only the actuals' PROVENANCE (source), never the
  usage numbers.
- Deletion: actuals live inside OutcomeRecord and follow the existing
  analysis/workspace cascades unchanged.

## Implemented vs designed-only

Implemented (this pass): contracts schemas + fixtures; DB column +
migration; write/read paths with validation and derived burn;
`deriveAiCalibrationFromOutcomes` + gating; overview `aiCalibration`
block; fixture parser; 24 new tests (9 core, 11 pure api, 4 DB-backed).

Designed-only:
- Live provider ingestion (trust workstream, above).
- Approval-gated `ai.tokensPerAgentHour` company parameter + wiring the
  APPROVED value into `loadCalibrationForPlanning` → `estimateAiUsage`.
- Client UI wiring (apps/client owned by another agent this pass). Exact
  follow-ups:
  1. Outcome form (`planning/analyses/[id]` outcome panel): optional
     collapsed "AI usage actuals" section posting `aiUsageActuals` on the
     existing POST /api/v1/analyses/:id/outcomes body — the route already
     passes the body through, no route change needed.
  2. Outcomes list: render recorded actuals with the derived
     tokens/agent-hour and a source chip ("entered manually" / "from
     export fixture").
  3. Calibration overview page: render the `aiCalibration` block with its
     confidence note, explicitly captioned "observed — not applied".
  4. Estimate-vs-actual strip on the analysis result: recorded actuals
     next to the plan's AI consumption range when both exist.

## Failure cases

- **Partial actuals** (spend only, tokens without hours): accepted and
  stored; anything underivable stays null (no burn rate is invented from
  a spend figure); such samples simply do not count toward the gate.
- **Contradictory actuals at write:** negative values, inverted periods,
  and breakdown-vs-total contradictions are rejected with a field-level
  error — bad data is refused, not laundered.
- **Contradictory actuals vs estimate:** actuals wildly off the estimate
  are NOT clamped toward it — that is exactly the signal calibration
  exists to capture. The plausibility guard only blocks physically
  implausible burns (unit errors) from becoming calibration.
- **Tiny samples:** below 3 qualifying outcomes nothing is derived and
  the note says so in counts-first language; at 3+ the median damps a
  single outlier (tested with a 10× mis-log).
- **Malformed stored blobs:** read as null with the outcome otherwise
  intact; the outcome list never fails on one bad JSON value.
