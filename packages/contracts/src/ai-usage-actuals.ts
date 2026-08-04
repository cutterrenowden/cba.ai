/**
 * Recorded ACTUAL AI usage attached to outcome logging (additive in 1.9.0).
 *
 * Honesty constraints, enforced by shape:
 * - Workspace/analysis-level aggregates ONLY. There is deliberately no
 *   per-person, per-seat, or per-author field anywhere in these schemas,
 *   and none may be added: AI-usage actuals calibrate future estimates,
 *   they do not meter individuals.
 * - `source` admits exactly two values today: "manual" (a human typed
 *   totals from a provider console or invoice) and
 *   "provider_export_fixture" (parsed from a SYNTHETIC usage-export
 *   fixture shipped with this package). No live provider integration
 *   exists; real export ingestion is future work gated on the
 *   trust-readiness workstream.
 * - Every numeric field is optional: partial actuals are normal (a manual
 *   entry may know spend but not tokens; an export knows tokens but not
 *   agent-hours). Missing stays missing — never coerced to zero.
 */
import { z } from "zod";

export const AiUsageActualsSourceSchema = z.enum([
  "manual",
  "provider_export_fixture",
]);
export type AiUsageActualsSource = z.infer<typeof AiUsageActualsSourceSchema>;

const tokenCount = z.number().finite().nonnegative();

/**
 * Billed tokens by type — the same vocabulary the three-layer estimator
 * uses (uncached input / cache read / cache write / tool / output), so a
 * recorded actual lines up with the estimate it judges. All optional:
 * provider exports do not split tool traffic out of input, and manual
 * entries usually know only a grand total.
 */
export const AiUsageActualTokensByTypeSchema = z
  .object({
    uncachedInput: tokenCount.optional(),
    cachedRead: tokenCount.optional(),
    cacheWrite: tokenCount.optional(),
    tool: tokenCount.optional(),
    output: tokenCount.optional(),
  })
  .strict();
export type AiUsageActualTokensByType = z.infer<typeof AiUsageActualTokensByTypeSchema>;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Calendar period the recorded usage covers (whole days, inclusive). */
export const AiUsagePeriodSchema = z
  .object({
    from: z.string().regex(ISO_DAY, "expected YYYY-MM-DD"),
    to: z.string().regex(ISO_DAY, "expected YYYY-MM-DD"),
  })
  .strict();

const TOKEN_TYPE_KEYS = [
  "uncachedInput",
  "cachedRead",
  "cacheWrite",
  "tool",
  "output",
] as const;

const aiUsageActualsFields = {
  /** Where these numbers came from. Never implies live tracking. */
  source: AiUsageActualsSourceSchema,
  periodCovered: AiUsagePeriodSchema.optional(),
  /** Total billed tokens across all types for the delivery work. */
  totalTokens: tokenCount.optional(),
  tokensByType: AiUsageActualTokensByTypeSchema.optional(),
  /** ACTIVE agent-hours operated (workspace total), not calendar hours. */
  agentHours: z.number().finite().nonnegative().optional(),
  /** Agentic execution loops observed/estimated over the period. */
  loops: z.number().finite().nonnegative().optional(),
  /** Retried/repeated loops observed (a count, not a rate). */
  retriesObserved: z.number().finite().nonnegative().optional(),
  /** Billed provider spend attributable to the delivery, USD. */
  providerSpendUsd: z.number().finite().nonnegative().optional(),
  /**
   * Human-equivalent effort-hours of the AI-assigned work these actuals
   * cover, and how many tracked items that was.
   *
   * These two are the reason the schema is worth extending. Everything else
   * here measures what the agents CONSUMED; these measure what they were
   * given to do, and the ratio between them is `agentHoursPerEffortHour` —
   * the benchmark the entire token forecast is directly proportional to,
   * with a gain of exactly 1.0, and which no product surface has ever been
   * able to record. `deriveAiScaleEvidence` in @cba/core has declared both
   * optional since it was written, precisely so this gap would be visible in
   * the type rather than buried.
   *
   * `aiItems` additionally keys the one Layer-3 route that catches an
   * UNDER-estimate: a forecast well below what this company's own completed
   * work consumed per item. Nothing derived from the backlog alone can see
   * that direction (an item count cannot tell small work from a low
   * estimate), so without this field that failure mode stays invisible.
   */
  aiEffortHours: z.number().finite().nonnegative().optional(),
  aiItems: z.number().int().nonnegative().optional(),
  notes: z.string().max(2000).optional(),
};

/**
 * Write-side schema (embedded in OutcomeInput.aiUsageActuals). Strict so a
 * typo'd field fails loudly, with cross-field consistency checks:
 * contradictory token totals are rejected at the door rather than
 * corrupting calibration later.
 */
export const AiUsageActualsSchema = z
  .object(aiUsageActualsFields)
  .strict()
  .superRefine((value, ctx) => {
    if (value.periodCovered && value.periodCovered.from > value.periodCovered.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["periodCovered"],
        message: "periodCovered.from must not be after periodCovered.to",
      });
    }
    if (value.totalTokens !== undefined && value.tokensByType) {
      const provided = TOKEN_TYPE_KEYS.map((k) => value.tokensByType?.[k]).filter(
        (n): n is number => typeof n === "number",
      );
      if (provided.length > 0) {
        const sum = provided.reduce((a, b) => a + b, 0);
        const tolerance = Math.max(1, value.totalTokens * 0.01);
        const complete = provided.length === TOKEN_TYPE_KEYS.length;
        // A complete breakdown must reconcile with the total; a partial
        // breakdown may fall short of it but never exceed it.
        if (complete ? Math.abs(sum - value.totalTokens) > tolerance : sum > value.totalTokens + tolerance) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["totalTokens"],
            message: `tokensByType sums to ${sum} which contradicts totalTokens ${value.totalTokens}; fix one or omit one`,
          });
        }
      }
    }
  });
export type AiUsageActuals = z.infer<typeof AiUsageActualsSchema>;

/**
 * Read-side shape (OutcomeRecord.aiUsageActuals). Non-strict so future
 * additive fields do not break old readers. `tokensPerAgentHour` is
 * DERIVED at read time (totalTokens / agentHours when both are recorded
 * and agentHours > 0) — it is never stored, so it can never go stale.
 */
export const AiUsageActualsRecordSchema = z.object({
  ...aiUsageActualsFields,
  tokensPerAgentHour: z.number().nullable(),
});
export type AiUsageActualsRecordView = z.infer<typeof AiUsageActualsRecordSchema>;

// ---------------------------------------------------------------------------
// Provider usage-export FIXTURE (synthetic; no live ingestion exists)
// ---------------------------------------------------------------------------

/**
 * One daily row of a provider usage export, shaped like the CSV/JSON a
 * billing console produces (snake_case, one row per date × model).
 *
 * Attribution columns (workspace_id, api_key_name) appear because real
 * exports carry them — the parser IGNORES them by design and aggregates to
 * workspace-level totals. They exist in the schema precisely so tests can
 * prove they are dropped, never so they can be surfaced.
 */
export const ProviderUsageExportDaySchema = z
  .object({
    date: z.string().regex(ISO_DAY, "expected YYYY-MM-DD"),
    model: z.string().optional(),
    workspace_id: z.string().optional(),
    api_key_name: z.string().optional(),
    /** Fresh (uncached) prompt input tokens. */
    uncached_input_tokens: tokenCount,
    cache_read_input_tokens: tokenCount.optional(),
    cache_creation_input_tokens: tokenCount.optional(),
    output_tokens: tokenCount,
    estimated_cost_usd: z.number().finite().nonnegative().optional(),
  })
  .strict();
export type ProviderUsageExportDay = z.infer<typeof ProviderUsageExportDaySchema>;

export const ProviderUsageExportSchema = z
  .object({
    provider: z.literal("anthropic"),
    kind: z.literal("usage_report_daily"),
    generated_at: z.string(),
    days: z.array(ProviderUsageExportDaySchema).min(1).max(400),
  })
  .strict();
export type ProviderUsageExport = z.infer<typeof ProviderUsageExportSchema>;

/**
 * Fixture envelope: `fixtureNote` is REQUIRED so every export fixture
 * states, in its own payload, that it is synthetic and that no live
 * provider ingestion exists.
 */
export const ProviderUsageExportFixtureSchema = z.object({
  schemaVersion: z.string(),
  fixtureNote: z.string().min(1),
  export: ProviderUsageExportSchema,
});
export type ProviderUsageExportFixture = z.infer<typeof ProviderUsageExportFixtureSchema>;
