/**
 * THE PROVIDER-SIDE TOKEN COUNT, AND THE CONTAMINATION CHECK THAT GUARDS IT.
 *
 * ===========================================================================
 * OPTIONAL, SINCE `direct-usage.ts` EXISTS
 * ===========================================================================
 *
 * This was once the only defensible token source, which made an organisation
 * Admin key a hard requirement — and an Individual Console account cannot
 * provision one, so on such an account the runner could never produce a
 * measured record at all. The per-response ledger is now the primary source and
 * this is a CROSS-CHECK: valuable when it is available, recorded when it
 * disagrees, and fatal to nothing when it is absent.
 *
 * Nothing below is relaxed on that account. A window that cannot be attributed
 * is still refused, still says why, and is still never quietly counted. What
 * changed is what happens next: `envelopeBlockers` now stops the record only
 * when the provider figure was the last source standing.
 *
 * ===========================================================================
 * WHY A USAGE QUERY IS DANGEROUS
 * ===========================================================================
 *
 * The Admin Usage API answers "how many tokens did this organisation spend
 * between these two times". A benchmark needs "how many tokens did THIS RUN
 * spend", and those are the same number only if nothing else was running.
 *
 * Attributing an idle organisation's quiet afternoon to one benchmark task
 * produces a beautiful, tight, completely false accuracy result — and it fails
 * silently, because the number looks exactly like a measurement. So this
 * module does not merely filter: it fetches the window UNFILTERED, partitions
 * the rows into ours and everyone else's, and REFUSES the window when anything
 * foreign appears in it.
 *
 * `unknown` is treated exactly as `contaminated`. A window nobody could check
 * is not a cleaner window than one that failed the check.
 *
 * ===========================================================================
 * WHAT IS RECORDED AND WHAT IS NOT
 * ===========================================================================
 *
 * The API key IDENTIFIER is recorded, because attribution has to be auditable.
 * The key's NAME is not recorded and has no field, because key names in the
 * wild are people's names and this repository does not meter people — the same
 * rule `telemetry.ts` applies to `api_key_name` in a usage export.
 *
 * The key's VALUE is read once, here, straight into a request header. It is
 * never returned, stored, interpolated into a message, or included in an
 * error. Every error body that leaves this module goes through
 * `redactSecrets` first, because a provider that echoes your credential back
 * in a 401 is a real thing that happens.
 *
 * ===========================================================================
 * COST IS NOT COMPUTED HERE
 * ===========================================================================
 *
 * The usage endpoint returns tokens, not money. This module will not price
 * them: a cost multiplied out of a rate card is a CALCULATION, and storing it
 * as a measured provider cost is the exact category error the record schema's
 * `costBasis` field exists to prevent. Cost arrives from the cost report when
 * the operator has access to it, and is absent otherwise.
 */
import type { RunnerHost } from "./host";
import { redactSecrets } from "./credentials";

export const ANTHROPIC_API_BASE = "https://api.anthropic.com";
export const ADMIN_USAGE_PATH = "/v1/organizations/usage_report/messages";
export const ADMIN_COST_PATH = "/v1/organizations/cost_report";
export const ANTHROPIC_VERSION = "2023-06-01";

/** Pages fetched before the client gives up. A window needing more than this is too wide to be one run. */
export const MAX_USAGE_PAGES = 20;

export interface AdminUsageQuery {
  /** RFC-3339 start of the window, inclusive. */
  startingAt: string;
  /** RFC-3339 end of the window, exclusive. */
  endingAt: string;
  bucketWidth?: "1m" | "1h" | "1d";
  /** The dedicated benchmark key. Without it, contamination cannot be judged. */
  apiKeyId?: string;
  workspaceId?: string;
  modelIds?: string[];
}

export interface AdminUsageRow {
  apiKeyId: string | null;
  workspaceId: string | null;
  model: string | null;
  uncachedInputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
  outputTokens: number;
}

export function rowTotal(row: AdminUsageRow): number {
  return (
    row.uncachedInputTokens +
    row.cacheCreationInputTokens +
    row.cacheReadInputTokens +
    row.outputTokens
  );
}

export interface AdminUsageFetch {
  ok: boolean;
  /**
   * Whether a request was actually issued.
   *
   * Distinct from `ok`, and the distinction decides whether a record carries an
   * attribution window at all. A query that was never attempted — no Admin key,
   * on an account that cannot create one — produced no window, and writing a
   * window with `contamination: "unknown"` for it would state a finding about a
   * check that never ran. A query that was attempted and FAILED did produce a
   * finding, and that one belongs on the record.
   */
  attempted: boolean;
  rows: AdminUsageRow[];
  pagesFetched: number;
  /** Non-null when the query could not be completed. Redacted. */
  error: string | null;
  /** The URL(s) issued, with no credential in them. */
  requests: string[];
}

function num(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/**
 * Read one result row.
 *
 * Tolerant about shape on purpose. Cache-creation tokens have been reported
 * both as a flat field and as a nested object split by cache TTL; a client
 * that understood only one spelling would silently record zero cache writes
 * against the other, and cache writes are a first-class term in the
 * estimator's per-loop model.
 */
export function readUsageRow(value: unknown): AdminUsageRow | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;

  const creation = row.cache_creation;
  const cacheCreation =
    creation && typeof creation === "object"
      ? Object.values(creation as Record<string, unknown>).reduce<number>(
          (sum, entry) => sum + num(entry),
          0,
        )
      : num(row.cache_creation_input_tokens);

  return {
    apiKeyId: str(row.api_key_id),
    workspaceId: str(row.workspace_id),
    model: str(row.model),
    uncachedInputTokens: num(row.uncached_input_tokens ?? row.input_tokens),
    cacheCreationInputTokens: cacheCreation,
    cacheReadInputTokens: num(row.cache_read_input_tokens),
    outputTokens: num(row.output_tokens),
  };
}

function buildUsageUrl(query: AdminUsageQuery, page: string | null): string {
  const url = new URL(ADMIN_USAGE_PATH, ANTHROPIC_API_BASE);
  url.searchParams.set("starting_at", query.startingAt);
  url.searchParams.set("ending_at", query.endingAt);
  url.searchParams.set("bucket_width", query.bucketWidth ?? "1h");
  // Grouped, never filtered. The partition happens locally so foreign usage
  // is SEEN rather than excluded by the query that was supposed to detect it.
  for (const group of ["api_key_id", "workspace_id", "model"]) {
    url.searchParams.append("group_by[]", group);
  }
  if (page) url.searchParams.set("page", page);
  return url.toString();
}

/**
 * Fetch every page of the window, grouped by key, workspace and model.
 *
 * NOTE the deliberate absence of `api_key_ids[]` and `workspace_ids[]`
 * filters. Filtering server-side would make the response contain only our own
 * rows, which is precisely the state in which contamination is undetectable.
 * The filter is applied AFTER the partition, in `attributeUsage`.
 */
export async function fetchAdminUsage(
  host: RunnerHost,
  options: { adminKeyEnvVar: string },
  query: AdminUsageQuery,
): Promise<AdminUsageFetch> {
  const secret = host.env(options.adminKeyEnvVar);
  if (typeof secret !== "string" || secret.trim().length === 0) {
    return {
      ok: false,
      attempted: false,
      rows: [],
      pagesFetched: 0,
      error: `${options.adminKeyEnvVar} is not set, so the optional provider-side cross-check was not attempted. Nothing was substituted for it, and the run is measured from the per-response ledger instead.`,
      requests: [],
    };
  }

  const rows: AdminUsageRow[] = [];
  const requests: string[] = [];
  let page: string | null = null;
  let pagesFetched = 0;

  while (pagesFetched < MAX_USAGE_PAGES) {
    const url = buildUsageUrl(query, page);
    requests.push(url);
    let response;
    try {
      response = await host.httpGet({
        url,
        headers: {
          // The one place the secret is read. It goes straight into the
          // header and is not held anywhere this function returns.
          "x-api-key": secret,
          "anthropic-version": ANTHROPIC_VERSION,
        },
      });
    } catch (error) {
      return {
        ok: false,
        attempted: true,
        rows,
        pagesFetched,
        error: redactSecrets(`usage query failed: ${(error as Error).message}`),
        requests,
      };
    }

    if (response.status !== 200) {
      return {
        ok: false,
        attempted: true,
        rows,
        pagesFetched,
        error: redactSecrets(
          `usage query returned HTTP ${response.status}: ${response.body.slice(0, 500)}`,
        ),
        requests,
      };
    }

    let payload: unknown;
    try {
      payload = JSON.parse(response.body);
    } catch {
      return {
        ok: false,
        attempted: true,
        rows,
        pagesFetched,
        error: "usage query returned a body that is not JSON",
        requests,
      };
    }

    const body = payload as Record<string, unknown>;
    const buckets = Array.isArray(body.data) ? body.data : [];
    for (const bucket of buckets) {
      const results = (bucket as Record<string, unknown>)?.results;
      if (!Array.isArray(results)) continue;
      for (const entry of results) {
        const row = readUsageRow(entry);
        if (row) rows.push(row);
      }
    }
    pagesFetched += 1;

    const hasMore = body.has_more === true;
    const nextPage = str(body.next_page);
    if (!hasMore || nextPage === null) break;
    page = nextPage;
  }

  return { ok: true, attempted: true, rows, pagesFetched, error: null, requests };
}

// ---------------------------------------------------------------------------
// Attribution and contamination
// ---------------------------------------------------------------------------

export interface UsageAttribution {
  /** Rows that belong to this run. */
  attributed: AdminUsageRow[];
  /** Rows in the window that belong to something else. */
  foreign: AdminUsageRow[];
  contamination: "clean" | "contaminated" | "unknown";
  rejectionReason: string | null;
  totalTokens: number;
  foreignTokens: number;
  byType: {
    uncachedInput: number;
    cacheRead: number;
    cacheWrite: number;
    output: number;
  };
  byModel: Array<{ modelId: string; totalTokens: number }>;
  notes: string[];
}

/**
 * Partition a window's rows into ours and everyone else's, and decide whether
 * the window may be used.
 *
 * The identity of "ours" is an API key id, a workspace id, or both. If the
 * operator supplied neither, EVERY row in the window is indistinguishable from
 * every other and the verdict is `unknown` — which is a refusal. That is the
 * expensive, correct answer: it is why the runbook asks for a dedicated key
 * per batch, and why a benchmark run on a shared key cannot be measured no
 * matter how carefully the clock was watched.
 */
export function attributeUsage(
  fetched: AdminUsageFetch,
  identity: { apiKeyId?: string; workspaceId?: string; modelIds?: string[] },
): UsageAttribution {
  const notes: string[] = [];
  const empty = { uncachedInput: 0, cacheRead: 0, cacheWrite: 0, output: 0 };

  if (!fetched.ok) {
    return {
      attributed: [],
      foreign: [],
      contamination: "unknown",
      rejectionReason:
        fetched.error ??
        "the provider-side usage query did not complete, so nothing about this window is known",
      totalTokens: 0,
      foreignTokens: 0,
      byType: empty,
      byModel: [],
      notes: [
        "No provider-side usage was obtained. No figure was substituted for it; the record states the source was unavailable.",
      ],
    };
  }

  const hasIdentity =
    (identity.apiKeyId !== undefined && identity.apiKeyId.length > 0) ||
    (identity.workspaceId !== undefined && identity.workspaceId.length > 0);

  if (!hasIdentity) {
    return {
      attributed: [],
      foreign: fetched.rows,
      contamination: "unknown",
      rejectionReason:
        "neither an API key id nor a workspace id was supplied, so no row in this window can be told from any other. A usage window covers an organisation over a date range, not a run; without an isolating identity the window is refused rather than assumed clean.",
      totalTokens: 0,
      foreignTokens: fetched.rows.reduce((sum, row) => sum + rowTotal(row), 0),
      byType: empty,
      byModel: [],
      notes: [
        "Isolate the batch onto a dedicated API key or workspace and set ANTHROPIC_BENCHMARK_API_KEY_ID / ANTHROPIC_BENCHMARK_WORKSPACE_ID.",
      ],
    };
  }

  const isOurs = (row: AdminUsageRow): boolean => {
    if (identity.apiKeyId && row.apiKeyId !== null && row.apiKeyId !== identity.apiKeyId) return false;
    if (identity.workspaceId && row.workspaceId !== null && row.workspaceId !== identity.workspaceId) {
      return false;
    }
    // A row that carries no attribution at all cannot be claimed. Treating an
    // unattributed row as ours would defeat the whole partition.
    if (identity.apiKeyId && row.apiKeyId === null && row.workspaceId === null) return false;
    return true;
  };

  const attributed = fetched.rows.filter(isOurs);
  const foreign = fetched.rows.filter((row) => !isOurs(row));
  const foreignTokens = foreign.reduce((sum, row) => sum + rowTotal(row), 0);

  const byType = attributed.reduce(
    (acc, row) => ({
      uncachedInput: acc.uncachedInput + row.uncachedInputTokens,
      cacheRead: acc.cacheRead + row.cacheReadInputTokens,
      cacheWrite: acc.cacheWrite + row.cacheCreationInputTokens,
      output: acc.output + row.outputTokens,
    }),
    { ...empty },
  );
  const totalTokens = byType.uncachedInput + byType.cacheRead + byType.cacheWrite + byType.output;

  const perModel = new Map<string, number>();
  for (const row of attributed) {
    const key = row.model ?? "unattributed";
    perModel.set(key, (perModel.get(key) ?? 0) + rowTotal(row));
  }
  const byModel = [...perModel.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([modelId, tokens]) => ({ modelId, totalTokens: tokens }));

  if (identity.modelIds && identity.modelIds.length > 0) {
    const unexpected = byModel.filter((entry) => !identity.modelIds?.includes(entry.modelId));
    if (unexpected.length > 0) {
      notes.push(
        `The window carries usage for model(s) the run did not declare: ${unexpected.map((m) => m.modelId).join(", ")}. Counted, and named here, rather than dropped.`,
      );
    }
  }

  let contamination: UsageAttribution["contamination"] = "clean";
  let rejectionReason: string | null = null;
  if (foreign.length > 0) {
    contamination = "contaminated";
    rejectionReason = `${foreign.length} usage row(s) totalling ${foreignTokens.toLocaleString("en-US")} token(s) fell inside this run's window but belong to a different API key or workspace. The window cannot be attributed to this run and no measurement may be taken from it.`;
  } else if (attributed.length === 0) {
    contamination = "unknown";
    rejectionReason =
      "the window contains no usage at all for this key or workspace. That is a mis-set window, a wrong key id, or a run that never reached the provider — not a zero-token execution.";
  }

  notes.push(
    "Rows were fetched UNFILTERED and partitioned locally, so unrelated usage in the window is detected rather than excluded by the query.",
    "The API key name was never requested and has no field on any record; these records calibrate forecasts and do not meter individuals.",
  );

  return {
    attributed,
    foreign,
    contamination,
    rejectionReason,
    totalTokens,
    foreignTokens,
    byType,
    byModel,
    notes,
  };
}
