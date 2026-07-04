import { Prisma, prisma, type IntegrationProvider } from "@cba/db";
import { getProvider, type IntegrationProviderId } from "@cba/integrations";
import { writeAuditLog } from "./audit";
import type { SessionUser } from "./rbac";
import { assertCan } from "./rbac";

export async function listIntegrations(user: SessionUser) {
  assertCan(user, "manageIntegrations");
  return prisma.integrationConnection.findMany({
    where: { companyId: user.companyId },
    orderBy: { provider: "asc" },
  });
}

export async function connectIntegration(
  user: SessionUser,
  provider: IntegrationProvider,
  credentials?: Record<string, string>,
) {
  assertCan(user, "manageIntegrations");
  const adapter = getProvider(provider as IntegrationProviderId);
  const result = await adapter.connect({
    credentials,
    scopes: adapter.meta.defaultScopes,
  });

  const connection = await prisma.integrationConnection.update({
    where: {
      companyId_provider: {
        companyId: user.companyId,
        provider,
      },
    },
    data: {
      status: "connected",
      scopes: adapter.meta.defaultScopes,
      dataCategories: adapter.meta.dataCategories,
      credentialsJson: JSON.parse(JSON.stringify(result.credentialsStored)),
      lastSyncAt: new Date(),
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "integration.connected",
    targetId: connection.id,
    payload: { provider },
  });

  return connection;
}

export async function disconnectIntegration(
  user: SessionUser,
  provider: IntegrationProvider,
) {
  assertCan(user, "manageIntegrations");
  const adapter = getProvider(provider as IntegrationProviderId);
  await adapter.disconnect();

  const connection = await prisma.integrationConnection.update({
    where: {
      companyId_provider: {
        companyId: user.companyId,
        provider,
      },
    },
    data: {
      status: "disconnected",
      credentialsJson: Prisma.DbNull,
    },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "integration.disconnected",
    targetId: connection.id,
    payload: { provider },
  });

  return connection;
}
