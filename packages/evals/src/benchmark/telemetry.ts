/**
 * TELEMETRY INGESTION — turning a provider usage export into a measurement.
 *
 * ===========================================================================
 * THIS IS THE ONLY PATH BY WHICH A REAL NUMBER ENTERS THE HARNESS
 * ===========================================================================
 *
 * Everything else here is structure. This module is where an actual bill
 * becomes an actual measurement, and it is deliberately small enough to read
 * in one sitting, because a subtle bug here would corrupt the one thing the
 * whole workstream exists to obtain.
 *
 * The export shape is `ProviderUsageExportSchema` from @cba/contracts — the
 * same daily-rows-by-date-and-model shape a billing console produces. Two
 * behaviours are non-negotiable and are asserted by tests:
 *
 * 1. ATTRIBUTION COLUMNS ARE DROPPED. Real exports carry `workspace_id` and
 *    `api_key_name`. They are parsed (because they are in the file) and
 *    immediately discarded (because these records calibrate forecasts and do
 *    not meter anyone). Nothing this module returns can carry one — there is
 *    no field for it.
 * 2. THE WINDOW IS EXPLICIT AND EXCLUSIVE OF NOTHING ELSE. A usage export
 *    covers a workspace, not a run. Attributing an entire month's tokens to
 *    one benchmark task is the single easiest way to produce a spectacular
 *    and completely false accuracy result, so the caller MUST supply the run
 *    window, rows outside it are dropped, and the result reports how many
 *    rows were dropped so a mis-set window is visible rather than silent.
 *
 * What this module does NOT do: agent-hours, tool calls, retries, scope. A
 * usage export does not contain them. They arrive from `agent_telemetry` or
 * `manual_entry`, and the fields they would fill are left ABSENT here — a
 * usage export that pretended to know agent-hours would be inventing the
 * denominator of the estimator's most load-bearing benchmark.
 */
import {
  ProviderUsageExportSchema,
  type BenchmarkMeasurementSource,
  type BenchmarkTokensByModel,
  type BenchmarkTokensByType,
  type ProviderUsageExport,
} from "@cba/contracts";

export interface UsageExportWindow {
  /** Inclusive first day of the run, YYYY-MM-DD. */
  from: string;
  /** Inclusive last day of the run, YYYY-MM-DD. */
  to: string;
}

export interface IngestedUsage {
  /** Always `provider_usage_export`. Stated, not inferred by the caller. */
  source: BenchmarkMeasurementSource;
  totalTokens: number;
  tokensByType: BenchmarkTokensByType;
  tokensByModel: BenchmarkTokensByModel[];
  /**
   * Cost, when the export carried one. NULL when it did not — this module
   * will not price tokens itself, because a rate it guessed would produce a
   * "measured" cost that was really a calculation.
   */
  costUsd: number | null;
  /** Rows inside the window that contributed. */
  rowsUsed: number;
  /** Rows outside the window that were dropped. */
  rowsOutsideWindow: number;
  /** Human-readable statement of what was and was not derived. */
  notes: string[];
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Aggregate a provider usage export to a run window.
 *
 * Deterministic: rows are aggregated by model, and models are sorted by id
 * before being returned, so two ingestions of the same export are identical
 * whatever order the rows arrived in.
 */
export function ingestProviderUsageExport(
  rawExport: unknown,
  window: UsageExportWindow,
): IngestedUsage {
  if (!ISO_DAY.test(window.from) || !ISO_DAY.test(window.to)) {
    throw new Error(`usage window must be YYYY-MM-DD; got ${window.from}..${window.to}`);
  }
  if (window.from > window.to) {
    throw new Error(`usage window starts after it ends: ${window.from}..${window.to}`);
  }

  const parsed: ProviderUsageExport = ProviderUsageExportSchema.parse(rawExport);

  const byType = { uncachedInput: 0, cachedRead: 0, cacheWrite: 0, output: 0 };
  const perModel = new Map<string, { totalTokens: number; costUsd: number; hasCost: boolean }>();
  let costUsd = 0;
  let anyCost = false;
  let rowsUsed = 0;
  let rowsOutsideWindow = 0;

  for (const day of parsed.days) {
    if (day.date < window.from || day.date > window.to) {
      rowsOutsideWindow += 1;
      continue;
    }
    rowsUsed += 1;

    const uncachedInput = day.uncached_input_tokens;
    const cachedRead = day.cache_read_input_tokens ?? 0;
    const cacheWrite = day.cache_creation_input_tokens ?? 0;
    const output = day.output_tokens;

    byType.uncachedInput += uncachedInput;
    byType.cachedRead += cachedRead;
    byType.cacheWrite += cacheWrite;
    byType.output += output;

    // `workspace_id` and `api_key_name` are on `day` and are read by nobody.
    const modelId = day.model ?? "unattributed";
    const bucket = perModel.get(modelId) ?? { totalTokens: 0, costUsd: 0, hasCost: false };
    bucket.totalTokens += uncachedInput + cachedRead + cacheWrite + output;
    if (day.estimated_cost_usd !== undefined) {
      bucket.costUsd += day.estimated_cost_usd;
      bucket.hasCost = true;
      costUsd += day.estimated_cost_usd;
      anyCost = true;
    }
    perModel.set(modelId, bucket);
  }

  const totalTokens = byType.uncachedInput + byType.cachedRead + byType.cacheWrite + byType.output;

  const notes: string[] = [
    `Aggregated ${rowsUsed} export row(s) for ${window.from}..${window.to}.`,
    "Workspace and API-key attribution columns were read and discarded; these records calibrate forecasts and do not meter individuals.",
    "A usage export carries no agent-hours, tool calls, retries or scope. Those fields are left absent rather than derived.",
  ];
  if (rowsOutsideWindow > 0) {
    notes.push(
      `${rowsOutsideWindow} row(s) fell outside the run window and were dropped. A usage export covers a workspace, not a run.`,
    );
  }
  if (!anyCost) {
    notes.push("The export carried no cost column; cost is unavailable rather than computed.");
  }
  if (rowsUsed === 0) {
    notes.push(
      "NO row fell inside the run window. This is a mis-set window or the wrong export, not a zero-token run.",
    );
  }

  return {
    source: "provider_usage_export",
    totalTokens,
    // Only the types the export actually distinguishes. `tool` is deliberately
    // absent: providers do not split tool traffic out of input, so a zero here
    // would read as "no tool tokens" rather than "not separable".
    tokensByType: {
      uncachedInput: byType.uncachedInput,
      cachedRead: byType.cachedRead,
      cacheWrite: byType.cacheWrite,
      output: byType.output,
    },
    tokensByModel: [...perModel.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([modelId, bucket]) => ({
        modelId,
        totalTokens: bucket.totalTokens,
        ...(bucket.hasCost ? { costUsd: round4(bucket.costUsd) } : {}),
      })),
    costUsd: anyCost ? round4(costUsd) : null,
    rowsUsed,
    rowsOutsideWindow,
    notes,
  };
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}
