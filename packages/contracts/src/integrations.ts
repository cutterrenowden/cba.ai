import { z } from "zod";

import { WorkItemInputSchema } from "./context";

/**
 * Integration contracts (Phase 2: Jira first).
 *
 * Pilot authentication is a Jira Cloud API token + Basic auth against the
 * tenant's own site, preferably issued for a dedicated service account with
 * a scoped, expiring token. This is the pilot posture only - OAuth 2.0 (3LO)
 * is the planned production upgrade, not replaced by this contract.
 *
 * Credentials flow one way: they are accepted by the connect request,
 * encrypted at rest, and never appear in any response, fixture, or log.
 */

export const IntegrationProviderIdSchema = z.enum([
  "slack",
  "hris",
  "payroll",
  "project_management",
  "github_jira",
  "time_tracking",
  "finance",
  "google_workspace",
  "microsoft_365",
  "ai_provider_pricing",
]);
export type IntegrationProviderId = z.infer<typeof IntegrationProviderIdSchema>;

// ---------------------------------------------------------------------------
// POST /api/v1/integrations/jira/connect
// ---------------------------------------------------------------------------

/**
 * Jira Cloud sites only (SSRF guard: the backend refuses to fetch arbitrary
 * user-supplied hosts). Self-hosted Jira is out of scope for the pilot.
 */
export const JiraBaseUrlSchema = z
  .string()
  .url()
  .refine((url) => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" && parsed.hostname.endsWith(".atlassian.net");
    } catch {
      return false;
    }
  }, "baseUrl must be an https://<site>.atlassian.net URL");

export const JiraConnectRequestSchema = z.object({
  baseUrl: JiraBaseUrlSchema,
  /** Login email of the Jira account the token belongs to (prefer a dedicated service account). */
  email: z.string().email(),
  /** Jira Cloud API token. Accepted only here; never returned anywhere. */
  apiToken: z.string().min(1),
});
export type JiraConnectRequest = z.infer<typeof JiraConnectRequestSchema>;

// ---------------------------------------------------------------------------
// GET /api/v1/integrations
// ---------------------------------------------------------------------------

export const IntegrationStatusSchema = z.object({
  provider: IntegrationProviderIdSchema,
  status: z.enum(["disconnected", "connected", "error"]),
  /** Human-readable data categories this connection may ingest. */
  dataCategories: z.array(z.string()),
  lastSyncAt: z.string().nullable(),
  /** Masked connection identity (e.g. Jira site host), never credentials. */
  connectedTo: z.string().nullable(),
});
export type IntegrationStatus = z.infer<typeof IntegrationStatusSchema>;

export const IntegrationsResponseSchema = z.object({
  integrations: z.array(IntegrationStatusSchema),
});
export type IntegrationsResponse = z.infer<typeof IntegrationsResponseSchema>;

// ---------------------------------------------------------------------------
// POST /api/v1/integrations/jira/sync
// ---------------------------------------------------------------------------

export const JiraSyncRequestSchema = z.object({
  /** Jira project key filter, e.g. "CBA". */
  projectKey: z.string().min(1).optional(),
  /** Raw JQL; overrides projectKey when provided. */
  jql: z.string().min(1).optional(),
  /** Safety cap on pulled issues per sync. */
  maxItems: z.number().int().min(1).max(500).default(200),
});
export type JiraSyncRequest = z.infer<typeof JiraSyncRequestSchema>;

export const SyncRunResponseSchema = z.object({
  id: z.string(),
  provider: IntegrationProviderIdSchema,
  status: z.enum(["running", "succeeded", "failed"]),
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
  itemsCreated: z.number().int().min(0),
  itemsUpdated: z.number().int().min(0),
  itemsUnchanged: z.number().int().min(0),
  errorMessage: z.string().nullable(),
});
export type SyncRunResponse = z.infer<typeof SyncRunResponseSchema>;

// ---------------------------------------------------------------------------
// GET /api/v1/work-items
// ---------------------------------------------------------------------------

export const ExternalWorkItemResponseSchema = z.object({
  id: z.string(),
  provider: IntegrationProviderIdSchema,
  externalKey: z.string(),
  title: z.string(),
  status: z.string(),
  issueType: z.string().nullable(),
  remoteUpdatedAt: z.string().nullable(),
  syncedAt: z.string(),
  /** Normalized shape that flows into the planning engine unchanged. */
  workItem: WorkItemInputSchema,
  /** True when the prohibited-data scan flagged the item's text. */
  prohibitedDataFlagged: z.boolean(),
});
export type ExternalWorkItemResponse = z.infer<typeof ExternalWorkItemResponseSchema>;

export const WorkItemsResponseSchema = z.object({
  items: z.array(ExternalWorkItemResponseSchema),
});
export type WorkItemsResponse = z.infer<typeof WorkItemsResponseSchema>;

// ---------------------------------------------------------------------------
// Analysis input source (canonical Jira -> analysis path)
// ---------------------------------------------------------------------------

/**
 * Server-side work-item reference for POST /api/v1/analyses: the backend
 * loads stored normalized items itself, so the frontend never has to fetch
 * Jira items and send their contents back just to start an analysis.
 */
export const WorkItemSourceSchema = z.object({
  provider: z.literal("github_jira"),
  /** Restrict to specific issue keys; omitted = all synced items. */
  externalKeys: z.array(z.string().min(1)).optional(),
});
export type WorkItemSource = z.infer<typeof WorkItemSourceSchema>;
