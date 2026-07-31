/**
 * Internal client provisioning (operator-only).
 *
 * Creates a real, tenant-isolated client workspace and invites its FIRST
 * administrator by email, using the same single-use / expiring / hashed
 * invitation token as teammate invites. The admin sets their own password on
 * accept — no password is ever generated, stored, or emailed. This is the
 * secure replacement for the `provision-company` CLI (which printed a temp
 * password) and is never the demo seed.
 *
 * Authorization is platform-level, NOT tenant-level: only signed-in users whose
 * email is in the PROVISIONING_OPERATOR_EMAILS allowlist may provision. An
 * empty/unset allowlist means nobody can provision (fail closed).
 */
import {
  INVITATION_TTL_DAYS,
  type InvitableRole,
  type Invitation as InvitationDto,
  type WorkspaceSummary,
} from "@cba/contracts";
import { prisma, type Role } from "@cba/db";

import { writeAuditLog } from "./audit";
import {
  EmailAlreadyRegisteredError,
  invitationStatus,
} from "./invitations";
import type { SessionUser } from "./rbac";
import { generateToken, hashToken } from "./tokens";

/** Caller is not an authorized provisioning operator. */
export class ProvisioningForbiddenError extends Error {
  constructor() {
    super("Forbidden: provisioning is restricted to platform operators.");
    this.name = "ProvisioningForbiddenError";
  }
}

/** A workspace with this name already exists. */
export class DuplicateWorkspaceError extends Error {
  constructor() {
    super("A workspace with this name already exists.");
    this.name = "DuplicateWorkspaceError";
  }
}

/** No bootstrap-admin invitation to act on (already activated or none). */
export class NoPendingAdminInviteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NoPendingAdminInviteError";
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Parsed, normalized set of operator emails from the environment. */
export function provisioningOperatorEmails(
  env: NodeJS.ProcessEnv = process.env,
): Set<string> {
  const raw = env.PROVISIONING_OPERATOR_EMAILS ?? "";
  return new Set(
    raw
      .split(/[,\s]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isProvisioningOperator(
  email: string,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return provisioningOperatorEmails(env).has(email.trim().toLowerCase());
}

export function assertProvisioningOperator(
  user: SessionUser,
  env: NodeJS.ProcessEnv = process.env,
): void {
  if (!isProvisioningOperator(user.email, env)) {
    throw new ProvisioningForbiddenError();
  }
}

const DEFAULT_SCORING_WEIGHTS = {
  cost: 0.25,
  speed: 0.15,
  quality: 0.2,
  risk: 0.2,
  strategic: 0.1,
  learning: 0.05,
  confidence: 0.05,
};

function toInvitationDto(
  row: {
    id: string;
    email: string;
    name: string;
    role: Role;
    acceptedAt: Date | null;
    revokedAt: Date | null;
    expiresAt: Date;
    createdAt: Date;
    invitedBy: { name: string };
  },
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

export interface ProvisionResult {
  companyId: string;
  invitation: InvitationDto;
  /** Raw invitation token — returned once, for emailing. Never persisted. */
  token: string;
}

/**
 * Creates a new client workspace and its first-admin invitation atomically.
 * Rejects duplicate workspace names and already-registered admin emails.
 */
export async function provisionClientWorkspace(
  operator: SessionUser,
  input: { companyName: string; adminEmail: string; adminName: string },
  now: Date = new Date(),
): Promise<ProvisionResult> {
  assertProvisioningOperator(operator);

  const companyName = input.companyName.trim();
  const adminEmail = normalizeEmail(input.adminEmail);
  const adminName = input.adminName.trim();

  // Duplicate-workspace guard (case-insensitive name).
  const existingCompany = await prisma.company.findFirst({
    where: { name: { equals: companyName, mode: "insensitive" } },
    select: { id: true },
  });
  if (existingCompany) throw new DuplicateWorkspaceError();

  // The admin address must not already belong to any account.
  const existingUser = await prisma.user.findUnique({
    where: { email: adminEmail },
    select: { id: true },
  });
  if (existingUser) throw new EmailAlreadyRegisteredError();

  const token = generateToken();
  const expiresAt = new Date(now.getTime() + INVITATION_TTL_DAYS * 24 * 60 * 60_000);

  const created = await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: { name: companyName, jurisdictionPolicy: { US: true } as object },
    });
    await tx.adminSettings.create({
      data: {
        companyId: company.id,
        scoringWeights: DEFAULT_SCORING_WEIGHTS as object,
        providerAllowlist: ["anthropic", "mock"] as object,
      },
    });
    // UsagePolicy created with schema defaults (included/cap/rate).
    await tx.usagePolicy.create({ data: { companyId: company.id } });

    const invitation = await tx.invitation.create({
      data: {
        companyId: company.id,
        email: adminEmail,
        name: adminName,
        role: "admin" as Role,
        tokenHash: hashToken(token),
        invitedById: operator.id,
        expiresAt,
      },
      include: { invitedBy: { select: { name: true } } },
    });

    await writeAuditLog(
      {
        companyId: company.id,
        actorId: operator.id,
        eventType: "company.provisioned",
        targetId: company.id,
        // Metadata only; no token, no password (none exists).
        payload: { companyName, adminEmail, invitationId: invitation.id },
      },
      tx,
    );
    await writeAuditLog(
      {
        companyId: company.id,
        actorId: operator.id,
        eventType: "admin.invited",
        targetId: invitation.id,
        payload: { email: adminEmail, role: "admin" },
      },
      tx,
    );

    return { company, invitation };
  });

  return {
    companyId: created.company.id,
    invitation: toInvitationDto(created.invitation, now),
    token,
  };
}

/** All workspaces with bootstrap-admin status, for the operator console. */
export async function listClientWorkspaces(
  operator: SessionUser,
  now: Date = new Date(),
): Promise<WorkspaceSummary[]> {
  assertProvisioningOperator(operator);

  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { users: true } },
      invitations: {
        where: { role: "admin" as Role },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { invitedBy: { select: { name: true } } },
      },
    },
  });

  return companies.map((c) => {
    const activated = c._count.users > 0;
    const latest = c.invitations[0];
    const pending =
      !activated && latest && invitationStatus(latest, now) === "pending"
        ? {
            invitationId: latest.id,
            email: latest.email,
            name: latest.name,
            status: invitationStatus(latest, now),
            expiresAt: latest.expiresAt.toISOString(),
          }
        : null;
    return {
      companyId: c.id,
      companyName: c.name,
      createdAt: c.createdAt.toISOString(),
      activated,
      userCount: c._count.users,
      pendingAdminInvite: pending,
    };
  });
}

/**
 * Finds the bootstrap-admin invitation for a not-yet-activated workspace, or
 * throws. A workspace that already has any user is considered activated and
 * cannot have its bootstrap invite resent/revoked here.
 */
async function requireBootstrapInvitation(companyId: string) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: { _count: { select: { users: true } } },
  });
  if (!company) throw new Error("NotFound: workspace");
  if (company._count.users > 0) {
    throw new NoPendingAdminInviteError(
      "This workspace already has an active administrator.",
    );
  }
  const latest = await prisma.invitation.findFirst({
    where: { companyId, role: "admin" as Role },
    orderBy: { createdAt: "desc" },
  });
  if (!latest) {
    throw new NoPendingAdminInviteError(
      "No administrator invitation exists for this workspace.",
    );
  }
  return { company, latest };
}

/**
 * Re-issues the first-admin invitation for a pending workspace: supersedes any
 * live token and mints a fresh one. Returns the new token for emailing.
 */
export async function resendClientAdminInvitation(
  operator: SessionUser,
  companyId: string,
  now: Date = new Date(),
): Promise<ProvisionResult> {
  assertProvisioningOperator(operator);
  const { latest } = await requireBootstrapInvitation(companyId);

  const token = generateToken();
  const expiresAt = new Date(now.getTime() + INVITATION_TTL_DAYS * 24 * 60 * 60_000);

  const invitation = await prisma.$transaction(async (tx) => {
    // Revoke every still-live admin invite for this workspace so only the
    // freshest token works.
    await tx.invitation.updateMany({
      where: {
        companyId,
        role: "admin" as Role,
        acceptedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: now },
    });
    const row = await tx.invitation.create({
      data: {
        companyId,
        email: latest.email,
        name: latest.name,
        role: "admin" as Role,
        tokenHash: hashToken(token),
        invitedById: operator.id,
        expiresAt,
      },
      include: { invitedBy: { select: { name: true } } },
    });
    await writeAuditLog(
      {
        companyId,
        actorId: operator.id,
        eventType: "admin.invitation_resent",
        targetId: row.id,
        payload: { email: latest.email },
      },
      tx,
    );
    return row;
  });

  return { companyId, invitation: toInvitationDto(invitation, now), token };
}

/** Revokes the pending first-admin invitation for a workspace. */
export async function revokeClientAdminInvitation(
  operator: SessionUser,
  companyId: string,
  now: Date = new Date(),
): Promise<void> {
  assertProvisioningOperator(operator);
  const { latest } = await requireBootstrapInvitation(companyId);

  await prisma.$transaction(async (tx) => {
    await tx.invitation.updateMany({
      where: {
        companyId,
        role: "admin" as Role,
        acceptedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: now },
    });
    await writeAuditLog(
      {
        companyId,
        actorId: operator.id,
        eventType: "admin.invitation_revoked",
        targetId: latest.id,
        payload: { email: latest.email },
      },
      tx,
    );
  });
}
