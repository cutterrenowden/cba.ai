/**
 * Jira connection lifecycle (pilot posture: API token + Basic auth against
 * the tenant's Jira Cloud site, preferably a dedicated service account with
 * a scoped, expiring token; OAuth 2.0 3LO is the planned production upgrade).
 *
 * Credentials are validated against Jira (/myself) before being encrypted at
 * rest. They are never returned by any function here: list/status responses
 * expose only the site host.
 */
import {
  JiraConnectRequestSchema,
  type IntegrationStatus,
  type JiraConnectRequest,
} from "@cba/contracts";
import { Prisma, prisma } from "@cba/db";
import { JiraClient, type JiraCredentials } from "@cba/integrations";

import { writeAuditLog } from "./audit";
import { decryptCredentials, encryptCredentials } from "./credentials";
import { assertCan, type SessionUser } from "./rbac";

const JIRA_PROVIDER = "jira" as const;
const JIRA_DATA_CATEGORIES = ["issue metadata", "cycle time"];
const JIRA_SCOPES = ["issues:read"];

/** Thrown when a sync/analysis path needs Jira but no connection exists. */
export class IntegrationNotConnectedError extends Error {
  readonly provider = JIRA_PROVIDER;
  constructor() {
    super("Jira is not connected for this organization. Connect it first.");
    this.name = "IntegrationNotConnectedError";
  }
}

export interface JiraServiceOptions {
  /** Injected for tests; defaults to global fetch. */
  fetchImpl?: typeof fetch;
}

export async function connectJira(
  user: SessionUser,
  input: unknown,
  options: JiraServiceOptions = {},
) {
  assertCan(user, "manageIntegrations");
  const parsed: JiraConnectRequest = JiraConnectRequestSchema.parse(input);

  // Validate against Jira before storing anything (throws JiraAuthError /
  // JiraUnavailableError, mapped to stable codes at the route boundary).
  const client = new JiraClient(parsed, { fetchImpl: options.fetchImpl });
  const myself = await client.getMyself();

  const site = new URL(parsed.baseUrl).host;
  const sealed = encryptCredentials({
    baseUrl: parsed.baseUrl,
    email: parsed.email,
    apiToken: parsed.apiToken,
  });

  const connection = await prisma.integrationConnection.upsert({
    where: { companyId_provider: { companyId: user.companyId, provider: JIRA_PROVIDER } },
    create: {
      companyId: user.companyId,
      provider: JIRA_PROVIDER,
      status: "connected",
      scopes: JIRA_SCOPES,
      dataCategories: JIRA_DATA_CATEGORIES,
      credentialsJson: { encrypted: sealed, site },
    },
    update: {
      status: "connected",
      scopes: JIRA_SCOPES,
      dataCategories: JIRA_DATA_CATEGORIES,
      credentialsJson: { encrypted: sealed, site },
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "integration.connected",
    targetId: connection.id,
    // Site host and account id only - never tokens or emails of humans.
    payload: { provider: JIRA_PROVIDER, site, accountId: myself.accountId },
  });

  return connection;
}

export async function disconnectJira(user: SessionUser) {
  assertCan(user, "manageIntegrations");

  const connection = await prisma.integrationConnection.update({
    where: { companyId_provider: { companyId: user.companyId, provider: JIRA_PROVIDER } },
    data: { status: "disconnected", credentialsJson: Prisma.DbNull },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "integration.disconnected",
    targetId: connection.id,
    payload: { provider: JIRA_PROVIDER },
  });

  return connection;
}

/**
 * Deletes all Jira data imported for the caller's company: synced work items
 * (including the issue text in normalizedJson) and the sync-run history. This
 * is the "delete my imported data" control — distinct from disconnect, which
 * only clears credentials and deliberately retains items so a reconnect can
 * resume. Tenant-scoped: only the caller's own companyId is ever touched.
 *
 * Returns the deleted counts. Idempotent (deleting again removes nothing).
 * Auth: manageIntegrations (admin).
 */
export async function purgeJiraData(
  user: SessionUser,
): Promise<{ workItemsDeleted: number; syncRunsDeleted: number }> {
  assertCan(user, "manageIntegrations");

  const connection = await prisma.integrationConnection.findUnique({
    where: { companyId_provider: { companyId: user.companyId, provider: JIRA_PROVIDER } },
    select: { id: true },
  });

  const [workItems, syncRuns] = await prisma.$transaction([
    prisma.externalWorkItem.deleteMany({
      where: { companyId: user.companyId, provider: JIRA_PROVIDER },
    }),
    prisma.integrationSyncRun.deleteMany({
      where: connection
        ? { companyId: user.companyId, connectionId: connection.id }
        : { companyId: user.companyId },
    }),
  ]);

  if (connection) {
    // No imported data remains, so the "last synced" marker is meaningless.
    await prisma.integrationConnection.update({
      where: { id: connection.id },
      data: { lastSyncAt: null },
    });
  }

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "integration.data_purged",
    targetId: connection?.id ?? null,
    // Counts only - never issue titles or descriptions.
    payload: {
      provider: JIRA_PROVIDER,
      workItemsDeleted: workItems.count,
      syncRunsDeleted: syncRuns.count,
    },
  });

  return { workItemsDeleted: workItems.count, syncRunsDeleted: syncRuns.count };
}

/** Internal: decrypted credentials for the sync service. Never expose via API. */
export async function getJiraCredentials(
  companyId: string,
): Promise<{ connectionId: string; credentials: JiraCredentials }> {
  const connection = await prisma.integrationConnection.findUnique({
    where: { companyId_provider: { companyId, provider: JIRA_PROVIDER } },
  });
  const stored = connection?.credentialsJson as { encrypted?: string } | null;
  if (!connection || connection.status !== "connected" || !stored?.encrypted) {
    throw new IntegrationNotConnectedError();
  }
  const credentials = decryptCredentials(stored.encrypted) as unknown as JiraCredentials;
  return { connectionId: connection.id, credentials };
}

/** Public status list: connection identity is the site host, never secrets. */
export async function listIntegrationStatuses(user: SessionUser): Promise<IntegrationStatus[]> {
  assertCan(user, "manageIntegrations");
  const connections = await prisma.integrationConnection.findMany({
    where: { companyId: user.companyId },
    orderBy: { provider: "asc" },
  });
  return connections.map((connection) => {
    const stored = connection.credentialsJson as { site?: string } | null;
    return {
      provider: connection.provider,
      status: connection.status,
      dataCategories: (connection.dataCategories as string[] | null) ?? [],
      lastSyncAt: connection.lastSyncAt?.toISOString() ?? null,
      connectedTo: stored?.site ?? null,
    };
  });
}
