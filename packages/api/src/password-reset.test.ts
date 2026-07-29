import { prisma } from "@cba/db";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  InvalidResetTokenError,
  requestPasswordReset,
  resetPasswordWithToken,
} from "./password-reset";
import { hashToken } from "./tokens";

const ORIGINAL_PASSWORD = "original-password-123";

let companyId: string;
let userId: string;
let email: string;

beforeAll(async () => {
  const company = await prisma.company.create({
    data: { name: `Reset ${Date.now()}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  email = `reset-${Date.now()}@test.local`;
  const dbUser = await prisma.user.create({
    data: {
      companyId,
      email,
      name: "Reset Tester",
      passwordHash: await bcrypt.hash(ORIGINAL_PASSWORD, 10),
      role: "manager",
    },
  });
  userId = dbUser.id;
});

afterAll(async () => {
  await prisma.passwordResetToken.deleteMany({ where: { userId } });
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
  await prisma.$disconnect();
});

describe("requestPasswordReset", () => {
  it("returns null for an unknown address so callers cannot enumerate users", async () => {
    const grant = await requestPasswordReset(`missing-${Date.now()}@test.local`);
    expect(grant).toBeNull();
  });

  it("matches the address case-insensitively", async () => {
    const grant = await requestPasswordReset(email.toUpperCase());
    expect(grant).not.toBeNull();
    expect(grant?.email).toBe(email);
  });

  it("stores only the hash of the emailed token", async () => {
    const grant = await requestPasswordReset(email);
    expect(grant).not.toBeNull();
    const raw = await prisma.passwordResetToken.findFirst({
      where: { tokenHash: grant!.token },
    });
    expect(raw).toBeNull();
    const hashed = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(grant!.token) },
    });
    expect(hashed).not.toBeNull();
  });

  it("invalidates previously issued tokens so only the newest link works", async () => {
    const first = await requestPasswordReset(email);
    const second = await requestPasswordReset(email);

    await expect(
      resetPasswordWithToken({
        token: first!.token,
        newPassword: "should-not-apply-123",
      }),
    ).rejects.toBeInstanceOf(InvalidResetTokenError);

    // The newest token still works.
    await resetPasswordWithToken({
      token: second!.token,
      newPassword: "second-token-password-123",
    });
    const updated = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(await bcrypt.compare("second-token-password-123", updated.passwordHash)).toBe(
      true,
    );
  });
});

describe("resetPasswordWithToken", () => {
  it("sets the new password and revokes outstanding sessions", async () => {
    const before = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const grant = await requestPasswordReset(email);

    await resetPasswordWithToken({
      token: grant!.token,
      newPassword: "brand-new-password-456",
    });

    const after = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(await bcrypt.compare("brand-new-password-456", after.passwordHash)).toBe(true);
    expect(after.sessionVersion).toBe(before.sessionVersion + 1);
  });

  it("rejects a token that has already been used", async () => {
    const grant = await requestPasswordReset(email);
    await resetPasswordWithToken({
      token: grant!.token,
      newPassword: "single-use-password-789",
    });

    await expect(
      resetPasswordWithToken({
        token: grant!.token,
        newPassword: "replayed-password-000",
      }),
    ).rejects.toBeInstanceOf(InvalidResetTokenError);
  });

  it("rejects a token past its expiry", async () => {
    const issuedAt = new Date();
    const grant = await requestPasswordReset(email, issuedAt);
    const wellPastExpiry = new Date(issuedAt.getTime() + 24 * 60 * 60_000);

    await expect(
      resetPasswordWithToken(
        { token: grant!.token, newPassword: "too-late-password-123" },
        wellPastExpiry,
      ),
    ).rejects.toBeInstanceOf(InvalidResetTokenError);
  });

  it("rejects an unknown token", async () => {
    await expect(
      resetPasswordWithToken({
        token: "not-a-real-token",
        newPassword: "irrelevant-password-123",
      }),
    ).rejects.toBeInstanceOf(InvalidResetTokenError);
  });

  it("lets only one of two concurrent uses of the same token win", async () => {
    const grant = await requestPasswordReset(email);
    const before = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

    const results = await Promise.allSettled([
      resetPasswordWithToken({ token: grant!.token, newPassword: "racer-one-password" }),
      resetPasswordWithToken({ token: grant!.token, newPassword: "racer-two-password" }),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    // Exactly one password change applied, so sessionVersion moved by one.
    const after = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(after.sessionVersion).toBe(before.sessionVersion + 1);

    const oneOfThem =
      (await bcrypt.compare("racer-one-password", after.passwordHash)) ||
      (await bcrypt.compare("racer-two-password", after.passwordHash));
    expect(oneOfThem).toBe(true);
  });

  it("writes audit events carrying no password material", async () => {
    const events = await prisma.auditLog.findMany({
      where: {
        companyId,
        eventType: { in: ["user.password_reset_requested", "user.password_reset_completed"] },
      },
    });
    expect(events.length).toBeGreaterThan(0);
    const serialized = JSON.stringify(events.map((event) => event.eventPayload));
    expect(serialized).not.toContain("password-456");
    expect(serialized).not.toContain(ORIGINAL_PASSWORD);
  });
});
