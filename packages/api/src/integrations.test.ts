import { prisma } from "@cba/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { decryptCredentials } from "./credentials";
import { connectIntegration, disconnectIntegration } from "./integrations";
import type { SessionUser } from "./rbac";

const SECRET_TOKEN = "xoxb-super-secret-token-value";

let companyId: string;
let session: SessionUser;

beforeAll(async () => {
  process.env.INTEGRATION_CREDENTIALS_KEY = "integration-test-key-32-characters!!";
  const company = await prisma.company.create({
    data: { name: `Integrations ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  const dbUser = await prisma.user.create({
    data: {
      companyId,
      email: `integrations-${Date.now()}@test.local`,
      name: "Integrations Admin",
      passwordHash: "not-a-real-hash",
      role: "admin",
    },
  });
  session = {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    role: "admin",
    companyId,
  };
  await prisma.integrationConnection.create({
    data: {
      companyId,
      provider: "slack",
      status: "disconnected",
      scopes: [] as string[],
      dataCategories: [] as string[],
    },
  });
});

afterAll(async () => {
  delete process.env.INTEGRATION_CREDENTIALS_KEY;
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.integrationConnection.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
  await prisma.$disconnect();
});

describe("connectIntegration (legacy /admin/integrations path)", () => {
  it("never stores plaintext credentials (H3 regression)", async () => {
    const connection = await connectIntegration(session, "slack", {
      botToken: SECRET_TOKEN,
      channel: "#cba-alerts",
    });

    expect(connection.status).toBe("connected");
    const serialized = JSON.stringify(connection.credentialsJson);
    expect(serialized).not.toContain(SECRET_TOKEN);

    const stored = connection.credentialsJson as { encrypted?: string };
    expect(stored.encrypted).toBeTruthy();
    expect(decryptCredentials(stored.encrypted!)).toMatchObject({
      botToken: SECRET_TOKEN,
    });
  });

  it("clears stored credentials on disconnect", async () => {
    const connection = await disconnectIntegration(session, "slack");
    expect(connection.status).toBe("disconnected");
    expect(connection.credentialsJson).toBeNull();
  });
});
