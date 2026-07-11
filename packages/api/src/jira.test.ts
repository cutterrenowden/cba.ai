/**
 * Jira connection lifecycle tests against the local Postgres database with
 * an injected fetch - no real Jira site, no network.
 */
import { prisma } from "@cba/db";
import { JiraAuthError } from "@cba/integrations";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  IntegrationNotConnectedError,
  connectJira,
  disconnectJira,
  getJiraCredentials,
  listIntegrationStatuses,
} from "./jira";
import type { SessionUser } from "./rbac";

const connectBody = {
  baseUrl: "https://acme-pilot.atlassian.net",
  email: "svc@acme.test",
  apiToken: "not-a-real-token",
};

function myselfResponse() {
  return new Response(JSON.stringify({ accountId: "svc-account-1", displayName: "CBA Service" }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

let companyId: string;
let admin: SessionUser;
let manager: SessionUser;

beforeAll(async () => {
  process.env.INTEGRATION_CREDENTIALS_KEY = "test-only-key-with-enough-length";
  const company = await prisma.company.create({
    data: { name: `Jira Test Co ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  const users = await Promise.all(
    (["admin", "manager"] as const).map((role) =>
      prisma.user.create({
        data: {
          companyId,
          email: `jira-${role}-${Date.now()}@test.local`,
          name: role,
          passwordHash: "x",
          role,
        },
      }),
    ),
  );
  admin = { id: users[0].id, email: users[0].email, name: "admin", role: "admin", companyId };
  manager = { id: users[1].id, email: users[1].email, name: "manager", role: "manager", companyId };
});

afterAll(async () => {
  delete process.env.INTEGRATION_CREDENTIALS_KEY;
  await prisma.integrationConnection.deleteMany({ where: { companyId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
  await prisma.$disconnect();
});

describe("connectJira", () => {
  it("validates against /myself, encrypts credentials, audits without secrets", async () => {
    const fetchImpl = vi.fn(async () => myselfResponse());
    const connection = await connectJira(admin, connectBody, {
      fetchImpl: fetchImpl as typeof fetch,
    });

    expect(connection.status).toBe("connected");
    const stored = connection.credentialsJson as { encrypted: string; site: string };
    expect(stored.site).toBe("acme-pilot.atlassian.net");
    expect(stored.encrypted).not.toContain("not-a-real-token");
    expect(JSON.stringify(connection.credentialsJson)).not.toContain("not-a-real-token");

    const audit = await prisma.auditLog.findFirst({
      where: { companyId, eventType: "integration.connected" },
      orderBy: { createdAt: "desc" },
    });
    expect(audit).not.toBeNull();
    expect(JSON.stringify(audit!.eventPayload)).not.toContain("not-a-real-token");
  });

  it("rejects invalid credentials without storing them", async () => {
    const fetchImpl = vi.fn(async () => new Response("nope", { status: 401 }));
    await expect(
      connectJira(admin, { ...connectBody, apiToken: "wrong" }, { fetchImpl: fetchImpl as typeof fetch }),
    ).rejects.toBeInstanceOf(JiraAuthError);
  });

  it("rejects non-atlassian.net base URLs (SSRF guard)", async () => {
    const fetchImpl = vi.fn();
    await expect(
      connectJira(admin, { ...connectBody, baseUrl: "https://internal.corp.local" }, {
        fetchImpl: fetchImpl as typeof fetch,
      }),
    ).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("is admin-only (manager is forbidden)", async () => {
    await expect(connectJira(manager, connectBody)).rejects.toThrow(/Forbidden/);
  });
});

describe("credentials + status", () => {
  it("getJiraCredentials round-trips the stored secrets for the sync service", async () => {
    const { credentials, connectionId } = await getJiraCredentials(companyId);
    expect(credentials).toEqual(connectBody);
    expect(connectionId).toBeTruthy();
  });

  it("listIntegrationStatuses exposes the site host, never credentials", async () => {
    const statuses = await listIntegrationStatuses(admin);
    const jira = statuses.find((status) => status.provider === "github_jira");
    expect(jira?.status).toBe("connected");
    expect(jira?.connectedTo).toBe("acme-pilot.atlassian.net");
    expect(JSON.stringify(statuses)).not.toContain("not-a-real-token");
    expect(JSON.stringify(statuses)).not.toContain("svc@acme.test");
  });

  it("disconnect clears credentials and getJiraCredentials then throws", async () => {
    await disconnectJira(admin);
    await expect(getJiraCredentials(companyId)).rejects.toBeInstanceOf(
      IntegrationNotConnectedError,
    );
    const connection = await prisma.integrationConnection.findUnique({
      where: { companyId_provider: { companyId, provider: "github_jira" } },
    });
    expect(connection?.credentialsJson).toBeNull();
  });
});
