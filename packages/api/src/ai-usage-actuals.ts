/**
 * AI-usage actuals: provider-export FIXTURE parsing and the tolerant
 * read-side view of what an outcome recorded.
 *
 * `parseProviderUsageExport` converts a SYNTHETIC provider usage-export
 * (the fixture shape in @cba/contracts — there is no live provider
 * ingestion; real export ingestion is future work gated on the
 * trust-readiness workstream) into the workspace-level `AiUsageActuals`
 * contract. Privacy is enforced here, not downstream: attribution columns
 * a real export carries (workspace ids, API-key names) are read only to be
 * DISCARDED — the output contains aggregate totals and nothing that could
 * meter a person or a seat.
 */
import {
  AiUsageActualsRecordSchema,
  AiUsageActualsSchema,
  ProviderUsageExportFixtureSchema,
  ProviderUsageExportSchema,
  type AiUsageActuals,
  type AiUsageActualsRecordView,
  type ProviderUsageExport,
} from "@cba/contracts";
import { actualsTotalTokens } from "@cba/core";

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Parse a provider usage-export fixture (the registered fixture envelope,
 * or a bare export object) into workspace-level AiUsageActuals.
 *
 * Aggregation rules, all honest about partial data:
 * - Tokens are summed across every row; absent cache columns contribute
 *   nothing, and when any row omitted them the notes say the totals are a
 *   lower bound (never invented).
 * - `tool` tokens are NOT populated: provider exports bill tool traffic
 *   inside input tokens and do not split it out.
 * - `providerSpendUsd` is set only when EVERY row carries a cost — a sum
 *   over a partial cost column would understate spend while looking exact.
 * - `agentHours`, `loops`, `retriesObserved` stay absent: an export does
 *   not know them. They can be recorded manually alongside.
 * - Attribution columns (workspace_id, api_key_name) are ignored.
 */
export function parseProviderUsageExport(raw: unknown): AiUsageActuals {
  const envelope = ProviderUsageExportFixtureSchema.safeParse(raw);
  const exportData: ProviderUsageExport = envelope.success
    ? envelope.data.export
    : ProviderUsageExportSchema.parse(raw);

  let uncachedInput = 0;
  let cachedRead = 0;
  let cacheWrite = 0;
  let output = 0;
  let spend = 0;
  let rowsWithCost = 0;
  let rowsMissingCacheColumns = 0;
  const models = new Set<string>();
  let from = exportData.days[0].date;
  let to = exportData.days[0].date;

  for (const day of exportData.days) {
    uncachedInput += day.uncached_input_tokens;
    cachedRead += day.cache_read_input_tokens ?? 0;
    cacheWrite += day.cache_creation_input_tokens ?? 0;
    output += day.output_tokens;
    if (day.cache_read_input_tokens === undefined || day.cache_creation_input_tokens === undefined) {
      rowsMissingCacheColumns += 1;
    }
    if (day.estimated_cost_usd !== undefined) {
      spend += day.estimated_cost_usd;
      rowsWithCost += 1;
    }
    if (day.model) models.add(day.model);
    if (day.date < from) from = day.date;
    if (day.date > to) to = day.date;
  }

  const allRowsHaveCost = rowsWithCost === exportData.days.length;
  const notes = [
    `Aggregated from a SYNTHETIC ${exportData.provider} usage-export fixture: ${exportData.days.length} daily row(s), ${from} to ${to}${models.size > 0 ? `, models ${[...models].sort().join(", ")}` : ""}.`,
    "Attribution columns (workspace/API-key names) were discarded — workspace-level totals only.",
    rowsMissingCacheColumns > 0
      ? `${rowsMissingCacheColumns} row(s) omitted cache token columns; token totals are a lower bound.`
      : null,
    !allRowsHaveCost
      ? `Provider spend omitted: only ${rowsWithCost} of ${exportData.days.length} rows carried a cost.`
      : null,
    "No live provider ingestion exists; real export ingestion is future work gated on the trust workstream.",
  ]
    .filter((n): n is string => n !== null)
    .join(" ");

  return AiUsageActualsSchema.parse({
    source: "provider_export_fixture",
    periodCovered: { from, to },
    totalTokens: uncachedInput + cachedRead + cacheWrite + output,
    tokensByType: {
      uncachedInput,
      cachedRead,
      cacheWrite,
      output,
      // tool: deliberately absent — exports do not split tool traffic.
    },
    ...(allRowsHaveCost ? { providerSpendUsd: round2(spend) } : {}),
    notes,
  } satisfies AiUsageActuals);
}

/** Stored shape = write-side shape without the derived read-time field. */
const StoredAiUsageActualsSchema = AiUsageActualsRecordSchema.omit({
  tokensPerAgentHour: true,
});

/**
 * Tolerant read of a stored aiUsageActualsJson value into the record view,
 * deriving tokensPerAgentHour at read time (recorded tokens ÷ recorded
 * active agent-hours; byType sums stand in when the explicit total is
 * absent, matching @cba/core's calibration aggregation). Returns null for
 * NULL columns and for malformed legacy values (e.g. the `{}` the
 * Prisma.DbNull bundling bug used to write) — a bad stored blob must not
 * take down the outcome list.
 */
export function toAiUsageActualsView(stored: unknown): AiUsageActualsRecordView | null {
  if (stored === null || stored === undefined) return null;
  const parsed = StoredAiUsageActualsSchema.safeParse(stored);
  if (!parsed.success) return null;
  const actuals = parsed.data;
  const totalTokens = actualsTotalTokens(actuals);
  const tokensPerAgentHour =
    totalTokens !== null && typeof actuals.agentHours === "number" && actuals.agentHours > 0
      ? Math.round(totalTokens / actuals.agentHours)
      : null;
  return { ...actuals, tokensPerAgentHour };
}
