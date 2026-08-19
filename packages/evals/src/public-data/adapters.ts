/**
 * IMPORT ADAPTERS — written, tested, and gated shut.
 *
 * ===========================================================================
 * WHY IMPLEMENT AN ADAPTER THAT CANNOT RUN
 * ===========================================================================
 *
 * `importPublicRuns` refuses every source in the registry today, because none
 * has a licence verified against its primary artifact. The PARSING is still
 * written and still tested, for two reasons:
 *
 *   - the hard part of importing agent trajectories is deciding what to do
 *     with the fields that are missing, and that decision is worth making
 *     while nobody is waiting for the data;
 *   - a gate in front of an unwritten adapter is a to-do list. A gate in front
 *     of a working adapter is a policy.
 *
 * The moment a licence is read and recorded as verified, the same call starts
 * returning records. Nothing else changes, and nothing has to be written.
 *
 * ===========================================================================
 * THE FIELD MAPPINGS BELOW ARE UNVERIFIED
 * ===========================================================================
 *
 * The shapes these adapters read were recalled, not read off an artifact. They
 * are deliberately TOLERANT — every field is optional, an unrecognised shape
 * yields no record rather than a record of zeroes — so that being wrong about
 * a field name costs a missing import and never a fabricated number.
 *
 * ===========================================================================
 * WHAT AN ADAPTER MAY NEVER DO
 * ===========================================================================
 *
 *   - infer a token count from a cost and a rate card, or vice versa;
 *   - divide a suite aggregate by a task count;
 *   - treat elapsed wall-clock as active agent-hours;
 *   - fill `resolved` from the absence of a failure record.
 *
 * Each of those produces a per-task number that looks measured. The last one
 * is the subtlest: a results file that lists resolved instances does not, by
 * omitting an instance, state that it failed — it may not have been attempted.
 */
import {
  EXTERNAL_RUN_SCHEMA_VERSION,
  ExternalAgentRunRecordSchema,
  sourceImportBlockers,
  sourceIsImportable,
  type ExternalAgentRunRecord,
  type PublicDataField,
} from "@cba/contracts";

import { publicDataSource } from "./sources";

export interface AdapterContext {
  /** ISO timestamp, supplied. Nothing here reads a clock. */
  importedAt: string;
  /** The framework that produced the runs, when the file does not say. */
  agentFramework?: string;
  modelId?: string;
  toolConfiguration?: string;
  cachingConfiguration?: string;
  retryOrStoppingPolicy?: string;
}

export interface PublicRunAdapter {
  sourceId: string;
  /** What shape this reads, so a caller knows what to hand it. */
  expects: string;
  parse(raw: unknown, context: AdapterContext): ExternalAgentRunRecord[];
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function num(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

/**
 * A SWE-bench instance id is `<org>__<repo>-<number>`. The repository is
 * recoverable from it; the base commit is not, and is left absent rather than
 * guessed.
 */
export function repositoryFromInstanceId(instanceId: string): string | undefined {
  const match = /^([^_]+(?:_[^_]+)*)__(.+?)-\d+$/.exec(instanceId);
  if (!match) return undefined;
  return `${match[1]}/${match[2]}`;
}

/** Fields the record does not carry, computed from the record rather than declared. */
function absentFields(record: {
  costUsd?: number;
  elapsedHours?: number;
  activeAgentHours?: number;
  turnCount?: number;
  tokensByType?: unknown;
  rawTrajectoryAvailable: boolean;
  baseCommitSha?: string;
  taskDescription?: string;
}): PublicDataField[] {
  const out: PublicDataField[] = [];
  if (record.costUsd === undefined) out.push("cost");
  if (record.elapsedHours === undefined) out.push("elapsed_time");
  if (record.activeAgentHours === undefined) out.push("agent_hours");
  if (record.turnCount === undefined) out.push("turn_count");
  if (record.tokensByType === undefined) out.push("token_categories");
  if (!record.rawTrajectoryAvailable) out.push("raw_trajectories");
  if (record.baseCommitSha === undefined) out.push("commit");
  if (record.taskDescription === undefined) out.push("task_description");
  return out;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150) || "run";
}

// ---------------------------------------------------------------------------
// swe-bench-experiments / swe-agent trajectory shape
// ---------------------------------------------------------------------------

/**
 * One submission's per-instance trajectory statistics.
 *
 * The shape read here is:
 *
 *   { "<instance_id>": { info: { model_stats: {
 *       tokens_sent, tokens_received, api_calls, instance_cost
 *     } }, resolved: true|false } }
 *
 * `tokens_sent` is INPUT tokens as that scaffold counts them. It is NOT split
 * into cached and uncached, and it is not assumed to be: `tokensByType` is
 * emitted with the two categories the shape actually distinguishes and no
 * others, so a cache-read term that the source never measured is absent rather
 * than zero. That distinction matters more here than anywhere else in the
 * import path, because the estimator's per-loop model treats cached and
 * uncached traffic as different terms with different prices.
 */
export const swebenchTrajectoryAdapter: PublicRunAdapter = {
  sourceId: "swe-bench-experiments",
  expects:
    "an object keyed by SWE-bench instance id, each value carrying info.model_stats (tokens_sent, tokens_received, api_calls, instance_cost) and a resolution flag",
  parse(raw, context) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
    const out: ExternalAgentRunRecord[] = [];

    for (const [instanceId, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!value || typeof value !== "object") continue;
      const entry = value as Record<string, unknown>;
      const info = (entry.info ?? {}) as Record<string, unknown>;
      const stats = (info.model_stats ?? entry.model_stats ?? {}) as Record<string, unknown>;

      const sent = num(stats.tokens_sent);
      const received = num(stats.tokens_received);
      if (sent === undefined && received === undefined) {
        // No usage at all. Skipped rather than imported with a zero total: a
        // zero-token agent run is not a thing, and a record carrying one would
        // sit in the corpus as an outlier nobody could explain.
        continue;
      }
      const totalTokens = (sent ?? 0) + (received ?? 0);
      if (totalTokens <= 0) continue;

      const resolvedFlag = entry.resolved;
      if (typeof resolvedFlag !== "boolean") {
        // Success is not inferred from the absence of a failure entry: an
        // instance may simply not have been attempted.
        continue;
      }

      const turnCount = num(stats.api_calls);
      const costUsd = num(stats.instance_cost ?? entry.instance_cost);
      const tokensByType =
        sent !== undefined || received !== undefined
          ? {
              ...(sent !== undefined ? { uncachedInput: sent } : {}),
              ...(received !== undefined ? { output: received } : {}),
            }
          : undefined;

      const repositoryName =
        text(entry.repo) ?? repositoryFromInstanceId(instanceId) ?? "unknown";
      const baseCommitSha = text(entry.base_commit);
      const taskDescription = text(entry.problem_statement);

      out.push(
        ExternalAgentRunRecordSchema.parse({
          schemaVersion: EXTERNAL_RUN_SCHEMA_VERSION,
          recordId: slugify(`${this.sourceId}-${instanceId}`),
          sourceId: this.sourceId,
          evidenceTier: "public_different_agent",
          taskId: instanceId,
          repositoryName,
          ...(baseCommitSha ? { baseCommitSha } : {}),
          ...(taskDescription ? { taskDescription } : {}),
          agentFramework: context.agentFramework ?? "unknown",
          modelId: context.modelId ?? "unknown",
          ...(context.toolConfiguration ? { toolConfiguration: context.toolConfiguration } : {}),
          ...(context.cachingConfiguration
            ? { cachingConfiguration: context.cachingConfiguration }
            : {}),
          ...(context.retryOrStoppingPolicy
            ? { retryOrStoppingPolicy: context.retryOrStoppingPolicy }
            : {}),
          rawTrajectoryAvailable: entry.trajectory !== undefined || info.trajectory !== undefined,
          outcome: {
            totalTokens,
            ...(tokensByType ? { tokensByType } : {}),
            ...(costUsd !== undefined ? { costUsd } : {}),
            ...(turnCount !== undefined ? { turnCount } : {}),
            resolved: resolvedFlag,
            absentFields: absentFields({
              costUsd,
              turnCount,
              tokensByType,
              rawTrajectoryAvailable:
                entry.trajectory !== undefined || info.trajectory !== undefined,
              baseCommitSha,
              taskDescription,
            }),
          },
          // One attempt per instance in this shape, so the repetition group is
          // the instance itself. A source publishing pass@k attempts would put
          // every attempt at one instance in the same group, which is what
          // keeps them on one side of a holdout split.
          repetitionGroupId: `${this.sourceId}:${instanceId}`,
          importedAt: context.importedAt,
          verification: "unverified_model_knowledge",
          notes: [
            "Token categories are the two this source's shape distinguishes (input sent, output received). Cache reads and cache writes are ABSENT, not zero: this scaffold does not report them, and a zero would make a cached run look like an uncached one to the per-loop model.",
          ],
        }),
      );
    }

    return out.sort((a, b) => (a.taskId < b.taskId ? -1 : a.taskId > b.taskId ? 1 : 0));
  },
};

export const PUBLIC_RUN_ADAPTERS: readonly PublicRunAdapter[] = [swebenchTrajectoryAdapter];

// ---------------------------------------------------------------------------
// The gate
// ---------------------------------------------------------------------------

export interface ImportResult {
  records: ExternalAgentRunRecord[];
  /** Empty exactly when the import was allowed to happen. */
  refusals: string[];
}

/**
 * Import runs from a source, if and only if its licence has been verified
 * against the primary artifact AND permits reuse.
 *
 * The check is `sourceIsImportable`, from the contract, rather than a local
 * boolean — so a caller cannot route around it by constructing an adapter
 * directly and a future source cannot be added with a looser rule.
 */
export function importPublicRuns(
  sourceId: string,
  raw: unknown,
  context: AdapterContext,
): ImportResult {
  const source = publicDataSource(sourceId);
  const adapter = PUBLIC_RUN_ADAPTERS.find((entry) => entry.sourceId === sourceId);

  if (!sourceIsImportable(source)) {
    return {
      records: [],
      refusals: [
        `"${sourceId}" is not importable: ${sourceImportBlockers(source).join("; ")}`,
        ...(adapter
          ? [
              "An adapter for this shape EXISTS and is tested. It is not run, because running it would put somebody else's data into a calibration corpus under a licence nobody has read.",
            ]
          : []),
      ],
    };
  }

  if (!adapter) {
    return {
      records: [],
      refusals: [`"${sourceId}" has a verified licence but no adapter; nothing can read its shape yet`],
    };
  }

  return { records: adapter.parse(raw, context), refusals: [] };
}
