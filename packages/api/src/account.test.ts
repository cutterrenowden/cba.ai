import { prisma } from "@cba/db";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { changeOwnPassword, InvalidCurrentPasswordError } from "./account";
import type { SessionUser } from "./rbac";

let companyId: string;
let session: SessionUser;

beforeAll(async () => {
  const company = await prisma.company.create({
    data: { name: `Account ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  const dbUser = await prisma.user.create({
    data: {
      companyId,
      email: `account-${Date.now()}@test.local`,
      name: "Account Tester",
      passwordHash: await bcrypt.hash("initial-password-123", 10),
      role: "manager",
    },
  });
  session = {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    role: "manager",
    companyId,
  };
});

afterAll(async () => {
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
  await prisma.$disconnect();
});

describe("changeOwnPassword", () => {
  it("rejects a wrong current password without changing anything", async () => {
    const before = await prisma.user.findUniqueOrThrow({ where: { id: session.id } });
    await expect(
      changeOwnPassword(session, {
        currentPassword: "wrong-password-guess",
        newPassword: "brand-new-password-456",
      }),
    ).rejects.toBeInstanceOf(InvalidCurrentPasswordError);
    const after = await prisma.user.findUniqueOrThrow({ where: { id: session.id } });
    expect(after.passwordHash).toBe(before.passwordHash);
  });

  it("changes the password after re-verifying the current one", async () => {
    const before = await prisma.user.findUniqueOrThrow({ where: { id: session.id } });
    await changeOwnPassword(session, {
      currentPassword: "initial-password-123",
      newPassword: "brand-new-password-456",
    });
    const updated = await prisma.user.findUniqueOrThrow({ where: { id: session.id } });
    expect(await bcrypt.compare("brand-new-password-456", updated.passwordHash)).toBe(true);
    expect(await bcrypt.compare("initial-password-123", updated.passwordHash)).toBe(false);
    // H1 regression: a password change revokes all outstanding sessions.
    expect(updated.sessionVersion).toBe(before.sessionVersion + 1);
  });

  it("writes an audit event carrying no password material", async () => {
    const audit = await prisma.auditLog.findFirst({
      where: { companyId, eventType: "user.password_changed", targetId: session.id },
    });
    expect(audit).not.toBeNull();
    const serialized = JSON.stringify(audit?.eventPayload);
    expect(serialized).not.toContain("password-123");
    expect(serialized).not.toContain("password-456");
  });

  it("stale sessions (deleted user) are NotFound", async () => {
    const ghost: SessionUser = { ...session, id: "nonexistent-user-id" };
    await expect(
      changeOwnPassword(ghost, {
        currentPassword: "brand-new-password-456",
        newPassword: "another-new-password-789",
      }),
    ).rejects.toThrow(/NotFound/);
  });
});
