/**
 * Jira backlog sync: pull issues, map to normalized WorkItemInput, upsert
 * ExternalWorkItem rows (hash-based change detection), record an
 * IntegrationSyncRun, and audit counts (never issue bodies).
 *
 * Manual pull only in Phase 2 - no webhooks or background jobs.
 */
import { createHash } from "node:crypto";

import {
  JiraSyncRequestSchema,
  WorkItemInputSchema,
  type SyncRunResponse,
} from "@cba/contracts";
import { detectProhibitedData } from "@cba/core";
import { prisma } from "@cba/db";
import { JiraClient, mapJiraIssue, trimJiraIssue } from "@cba/integrations";

import { writeAuditLog } from "./audit";
import { getJiraCredentials, type JiraServiceOptions } from "./jira";
import { assertCan, type SessionUser } from "./rbac";

const JIRA_PROVIDER = "github_jira" as const;

function contentHash(normalized: unknown, raw: unknown): string {
  return createHash("sha256").update(JSON.stringify({ normalized, raw })).digest("hex");
}

function toSyncRunResponse(run: {
  id: string;
  status: string;
  startedAt: Date;
  finishedAt: Date | null;
  itemsCreated: number;
  itemsUpdated: number;
  itemsUnchanged: number;
  errorMessage: string | null;
}): SyncRunResponse {
  return {
    id: run.id,
    provider: JIRA_PROVIDER,
    status: run.status as SyncRunResponse["status"],
    startedAt: run.startedAt.toISOString(),
    finishedAt: run.finishedAt?.toISOString() ?? null,
    itemsCreated: run.itemsCreated,
    itemsUpdated: run.itemsUpdated,
    itemsUnchanged: run.itemsUnchanged,
    errorMessage: run.errorMessage,
  };
}

export async function syncJira(
  user: SessionUser,
  input: unknown,
  options: JiraServiceOptions = {},
): Promise<SyncRunResponse> {
  assertCan(user, "manageIntegrations");
  const request = JiraSyncRequestSchema.parse(input ?? {});

  // Throws IntegrationNotConnectedError when Jira is not connected.
  const { connectionId, credentials } = await getJiraCredentials(user.companyId);

  const jql =
    request.jql ??
    (request.projectKey
      ? `project = ${JSON.stringify(request.projectKey)} ORDER BY updated DESC`
      : "ORDER BY updated DESC");

  const run = await prisma.integrationSyncRun.create({
    data: { companyId: user.companyId, connectionId, status: "running" },
  });

  try {
    const client = new JiraClient(credentials, { fetchImpl: options.fetchImpl });
    const issues = await client.searchIssues({ jql, maxItems: request.maxItems });

    let created = 0;
    let updated = 0;
    let unchanged = 0;

    for (const issue of issues) {
      // Validate the mapper output so nothing schema-invalid is ever stored.
      const normalized = WorkItemInputSchema.parse(mapJiraIssue(issue));
      const raw = trimJiraIssue(issue);
      const hash = contentHash(normalized, raw);

      const existing = await prisma.externalWorkItem.findUnique({
        where: {
          companyId_provider_externalKey: {
            companyId: user.companyId,
            provider: JIRA_PROVIDER,
            externalKey: issue.key,
          },
        },
      });

      if (existing && existing.contentHash === hash) {
        unchanged += 1;
        continue;
      }

      const fields = issue.fields ?? {};
      const data = {
        connectionId,
        title: normalized.title,
        status: normalized.status ?? "Unknown",
        issueType: fields.issuetype?.name ?? null,
        remoteUpdatedAt: fields.updated ? new Date(fields.updated) : null,
        syncedAt: new Date(),
        contentHash: hash,
        normalizedJson: normalized as object,
        rawJson: raw as object,
      };

      if (existing) {
        await prisma.externalWorkItem.update({ where: { id: existing.id }, data });
        updated += 1;
      } else {
        await prisma.externalWorkItem.create({
          data: {
            ...data,
            companyId: user.companyId,
            provider: JIRA_PROVIDER,
            externalKey: issue.key,
          },
        });
        created += 1;
      }
    }

    const finished = await prisma.integrationSyncRun.update({
      where: { id: run.id },
      data: {
        status: "succeeded",
        finishedAt: new Date(),
        itemsCreated: created,
        itemsUpdated: updated,
        itemsUnchanged: unchanged,
      },
    });

    await prisma.integrationConnection.update({
      where: { id: connectionId },
      data: { lastSyncAt: new Date() },
    });

    await writeAuditLog({
      companyId: user.companyId,
      actorId: user.id,
      eventType: "integration.sync_completed",
      targetId: run.id,
      // Counts only - issue titles/descriptions never enter the audit log.
      payload: { provider: JIRA_PROVIDER, created, updated, unchanged },
    });

    return toSyncRunResponse(finished);
  } catch (err) {
    const failed = await prisma.integrationSyncRun.update({
      where: { id: run.id },
      data: {
        status: "failed",
        finishedAt: new Date(),
        errorMessage: err instanceof Error ? err.message : "unknown error",
      },
    });
    await writeAuditLog({
      companyId: user.companyId,
      actorId: user.id,
      eventType: "integration.sync_failed",
      targetId: run.id,
      payload: { provider: JIRA_PROVIDER, error: failed.errorMessage },
    });
    throw err;
  }
}

/** Stored normalized items for selection UIs and the analysis wire-up. */
export async function listExternalWorkItems(user: SessionUser) {
  assertCan(user, "viewRecommendations");
  const items = await prisma.externalWorkItem.findMany({
    where: { companyId: user.companyId, provider: JIRA_PROVIDER },
    orderBy: { externalKey: "asc" },
  });

  return items.map((item) => {
    const workItem = WorkItemInputSchema.parse(item.normalizedJson);
    const scan = detectProhibitedData(`${workItem.title}\n${workItem.description}`);
    return {
      id: item.id,
      provider: item.provider,
      externalKey: item.externalKey,
      title: item.title,
      status: item.status,
      issueType: item.issueType,
      remoteUpdatedAt: item.remoteUpdatedAt?.toISOString() ?? null,
      syncedAt: item.syncedAt.toISOString(),
      workItem,
      prohibitedDataFlagged: scan.detected,
    };
  });
}
