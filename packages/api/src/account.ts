/**
 * Account self-service: password change for the authenticated user
 * (e.g. replacing the temporary password issued at provisioning).
 */
import { prisma } from "@cba/db";
import bcrypt from "bcryptjs";

import { writeAuditLog } from "./audit";
import { PASSWORD_BCRYPT_COST } from "./password";
import type { SessionUser } from "./rbac";

/** Current password re-verification failed (HTTP 401). */
export class InvalidCurrentPasswordError extends Error {
  constructor() {
    super("Current password is incorrect.");
    this.name = "InvalidCurrentPasswordError";
  }
}

/**
 * Changes the caller's own password after re-verifying the current one.
 * Password strength (min length) is enforced at the contract schema layer.
 * The audit event carries no password material.
 */
export async function changeOwnPassword(
  user: SessionUser,
  input: { currentPassword: string; newPassword: string },
): Promise<void> {
  const dbUser = await prisma.user.findFirst({
    where: { id: user.id, companyId: user.companyId },
  });
  if (!dbUser) throw new Error("NotFound: user");

  const verified = await bcrypt.compare(input.currentPassword, dbUser.passwordHash);
  if (!verified) throw new InvalidCurrentPasswordError();

  const passwordHash = await bcrypt.hash(input.newPassword, PASSWORD_BCRYPT_COST);
  // Bumping sessionVersion revokes every outstanding session for the user;
  // the caller re-issues the current session's cookie afterwards.
  await prisma.user.update({
    where: { id: dbUser.id },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "user.password_changed",
    targetId: user.id,
  });
}
