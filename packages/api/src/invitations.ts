/**
 * Teammate invitations issued by a company admin.
 *
 * Replaces the operator-run `add-user` CLI for the common case: an admin
 * invites a colleague, who sets their own password when accepting. No
 * temporary password is ever generated or transmitted.
 *
 * Invitations are always scoped to the inviting admin's own company - the
 * companyId comes from the session, never from the request.
 */
import {
  INVITATION_TTL_DAYS,
  type Invitation as InvitationDto,
  type InvitableRole,
  type InvitationStatus,
} from "@cba/contracts";
import { prisma, type Invitation as InvitationRow, type Role } from "@cba/db";
import bcrypt from "bcryptjs";

import { writeAuditLog } from "./audit";
import { PASSWORD_BCRYPT_COST } from "./password";
import { assertCan, type SessionUser } from "./rbac";
import { generateToken, hashToken } from "./tokens";

/** The presented invitation token is unknown, expired, revoked, or used. */
export class InvalidInvitationError extends Error {
  constructor() {
    super("This invitation link is no longer valid.");
    this.name = "InvalidInvitationError";
  }
}

/** Someone already has an account with this address. */
export class EmailAlreadyRegisteredError extends Error {
  constructor() {
    super("An account already exists for this email address.");
    this.name = "EmailAlreadyRegisteredError";
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function invitationStatus(
  row: Pick<InvitationRow, "acceptedAt" | "revokedAt" | "expiresAt">,
  now: Date = new Date(),
): InvitationStatus {
  if (row.acceptedAt) return "accepted";
  if (row.revokedAt) return "revoked";
  if (row.expiresAt <= now) return "expired";
  return "pending";
}

function toDto(
  row: InvitationRow & { invitedBy: { name: string } },
  now: Date,
): InvitationDto {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role as InvitableRole,
    status: invitationStatus(row, now),
    invitedByName: row.invitedBy.name,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
  };
}

export type TeamMember = {
  id: string;
  email: string;
  name: string;
  role: InvitableRole;
  createdAt: string;
  isSelf: boolean;
};

/** Existing users in the caller's company, for the team management screen. */
export async function listTeamMembers(user: SessionUser): Promise<TeamMember[]> {
  assertCan(user, "adminSettings");
  const rows = await prisma.user.findMany({
    where: { companyId: user.companyId },
    orderBy: [{ createdAt: "asc" }],
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role as InvitableRole,
    createdAt: row.createdAt.toISOString(),
    isSelf: row.id === user.id,
  }));
}

export async function listInvitations(
  user: SessionUser,
  now: Date = new Date(),
): Promise<InvitationDto[]> {
  assertCan(user, "adminSettings");
  const rows = await prisma.invitation.findMany({
    where: { companyId: user.companyId },
    include: { invitedBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((row) => toDto(row, now));
}

export type InvitationGrant = {
  invitation: InvitationDto;
  token: string;
};

/**
 * Creates an invitation and returns the raw token once, for emailing.
 *
 * Re-inviting an address that already has a pending invitation supersedes it:
 * the previous token is revoked so only the newest link works. This makes the
 * invite action double as "resend" without accumulating live tokens.
 */
export async function createInvitation(
  user: SessionUser,
  input: { email: string; name: string; role: InvitableRole },
  now: Date = new Date(),
): Promise<InvitationGrant> {
  assertCan(user, "adminSettings");

  const email = normalizeEmail(input.email);
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) throw new EmailAlreadyRegisteredError();

  const token = generateToken();
  const expiresAt = new Date(now.getTime() + INVITATION_TTL_DAYS * 24 * 60 * 60_000);

  // Superseding and creating in one transaction so a concurrent re-invite
  // cannot leave two live tokens for the same address.
  const row = await prisma.$transaction(async (tx) => {
    await tx.invitation.updateMany({
      where: {
        companyId: user.companyId,
        email,
        acceptedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: now },
    });

    return tx.invitation.create({
      data: {
        companyId: user.companyId,
        email,
        name: input.name.trim(),
        role: input.role as Role,
        tokenHash: hashToken(token),
        invitedById: user.id,
        expiresAt,
      },
      include: { invitedBy: { select: { name: true } } },
    });
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "user.invited",
    targetId: row.id,
    payload: { email, role: input.role },
  });

  return { invitation: toDto(row, now), token };
}

export async function revokeInvitation(
  user: SessionUser,
  invitationId: string,
  now: Date = new Date(),
): Promise<void> {
  assertCan(user, "adminSettings");

  // Scoped by companyId so an admin cannot revoke another tenant's invitation.
  const row = await prisma.invitation.findFirst({
    where: { id: invitationId, companyId: user.companyId },
  });
  if (!row) throw new Error("NotFound: invitation");
  if (row.acceptedAt) throw new InvalidInvitationError();

  await prisma.invitation.update({
    where: { id: row.id },
    data: { revokedAt: now },
  });

  await writeAuditLog({
    companyId: user.companyId,
    actorId: user.id,
    eventType: "user.invitation_revoked",
    targetId: row.id,
    payload: { email: row.email },
  });
}

/** Details shown on the accept-invitation page before the password is set. */
export async function previewInvitation(
  token: string,
  now: Date = new Date(),
): Promise<{ email: string; name: string; companyName: string } | null> {
  const row = await prisma.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { company: { select: { name: true } } },
  });
  if (!row || invitationStatus(row, now) !== "pending") return null;
  return { email: row.email, name: row.name, companyName: row.company.name };
}

/**
 * Accepts an invitation, creating the user with the invited role. Called
 * without a session: the token is the only credential.
 *
 * The invitation is claimed with a conditional UPDATE inside the transaction
 * (still pending in the WHERE clause) before the user is created, so two
 * concurrent accepts of the same token cannot both proceed. The role comes
 * from the stored invitation, never from the request, so the accepting party
 * cannot choose their own privileges.
 */
export async function acceptInvitation(
  input: { token: string; password: string },
  now: Date = new Date(),
): Promise<SessionUser & { sessionVersion: number }> {
  const tokenHash = hashToken(input.token);

  // Hashing is deliberately outside the transaction: bcrypt takes ~100ms and
  // would otherwise hold the claimed row's lock for its duration.
  const passwordHash = await bcrypt.hash(input.password, PASSWORD_BCRYPT_COST);

  const accepted = await prisma.$transaction(async (tx) => {
    const claimed = await tx.invitation.updateMany({
      where: {
        tokenHash,
        acceptedAt: null,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: { acceptedAt: now },
    });
    if (claimed.count !== 1) throw new InvalidInvitationError();

    const row = await tx.invitation.findUniqueOrThrow({ where: { tokenHash } });

    // The address may have been claimed between sending and accepting. The
    // unique index on User.email is the real guard; this converts the raw
    // constraint violation into a message the UI can act on. Throwing rolls
    // the claim back, so the invitation stays usable.
    const existingUser = await tx.user.findUnique({ where: { email: row.email } });
    if (existingUser) throw new EmailAlreadyRegisteredError();

    const newUser = await tx.user.create({
      data: {
        companyId: row.companyId,
        email: row.email,
        name: row.name,
        passwordHash,
        role: row.role,
      },
    });
    return { user: newUser, invitationId: row.id };
  });

  const { user: created, invitationId } = accepted;

  // Targets the invitation, matching `user.invited` and
  // `user.invitation_revoked`, so one invitation's whole lifecycle is
  // queryable by targetId. The user created by it is in the payload.
  await writeAuditLog({
    companyId: created.companyId,
    actorId: created.id,
    eventType: "user.invitation_accepted",
    targetId: invitationId,
    payload: { email: created.email, role: created.role, userId: created.id },
  });

  return {
    id: created.id,
    email: created.email,
    name: created.name,
    role: created.role,
    companyId: created.companyId,
    sessionVersion: created.sessionVersion,
  };
}
