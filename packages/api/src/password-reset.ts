/**
 * Password reset for users who cannot sign in.
 *
 * Two steps: `requestPasswordReset` mints a token to email, and
 * `resetPasswordWithToken` consumes it. Neither step reveals whether an
 * address is registered - the caller is unauthenticated, so distinguishing
 * "no such user" from "email sent" would leak the customer's user list.
 */
import { PASSWORD_RESET_TTL_MINUTES } from "@cba/contracts";
import { prisma } from "@cba/db";
import bcrypt from "bcryptjs";

import { writeAuditLog } from "./audit";
import { PASSWORD_BCRYPT_COST } from "./password";
import { generateToken, hashToken } from "./tokens";

/** The presented reset token is unknown, expired, or already used. */
export class InvalidResetTokenError extends Error {
  constructor() {
    super("This reset link is no longer valid.");
    this.name = "InvalidResetTokenError";
  }
}

export type PasswordResetGrant = {
  token: string;
  email: string;
  name: string;
  expiresAt: Date;
};

/**
 * Mints a reset token for `email`, or returns null when no user matches.
 *
 * Callers must respond identically in both cases. Any previously issued,
 * still-unused tokens for the user are invalidated so only the newest link
 * works.
 */
export async function requestPasswordReset(
  email: string,
  now: Date = new Date(),
): Promise<PasswordResetGrant | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!user) return null;

  const token = generateToken();
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MINUTES * 60_000);

  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: now },
    }),
    prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt },
    }),
  ]);

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "user.password_reset_requested",
    targetId: user.id,
  });

  return { token, email: user.email, name: user.name, expiresAt };
}

/**
 * Consumes a reset token and sets a new password. Bumping sessionVersion
 * revokes every outstanding session, so a stolen session cannot survive a
 * reset the real owner performed.
 *
 * The token is claimed with a conditional UPDATE inside the transaction
 * (`usedAt: null` in the WHERE clause) rather than by reading it and then
 * writing. Two concurrent requests presenting the same token both reach the
 * update, but only one matches a row, so exactly one password change applies
 * and the loser is rejected as an invalid token.
 */
export async function resetPasswordWithToken(
  input: { token: string; newPassword: string },
  now: Date = new Date(),
): Promise<void> {
  const tokenHash = hashToken(input.token);

  // Hashing is deliberately outside the transaction: bcrypt takes ~100ms and
  // would otherwise hold the row lock for its duration.
  const passwordHash = await bcrypt.hash(input.newPassword, PASSWORD_BCRYPT_COST);

  const userId = await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) throw new InvalidResetTokenError();

    const record = await tx.passwordResetToken.findUniqueOrThrow({
      where: { tokenHash },
      select: { userId: true },
    });
    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    return record.userId;
  });

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { companyId: true },
  });
  await writeAuditLog({
    companyId: user.companyId,
    actorId: userId,
    eventType: "user.password_reset_completed",
    targetId: userId,
  });
}
