/**
 * Internal client provisioning tests against local Postgres.
 * Covers operator authorization, duplicate prevention, the single-use /
 * expiring / revocable invitation lifecycle (expired, reused, revoked,
 * wrong-recipient), cross-tenant isolation, resend, and the no-password
 * guarantee.
 */
import { prisma } from "@cba/db";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { acceptInvitation, InvalidInvitationError, EmailAlreadyRegisteredError } from "./invitations";
import {
  DuplicateWorkspaceError,
  NoPendingAdminInviteError,
  ProvisioningForbiddenError,
  isProvisioningOperator,
  listClientWorkspaces,
  provisionClientWorkspace,
  resendClientAdminInvitation,
  revokeClientAdminInvitation,
} from "./provisioning";
import type { SessionUser } from "./rbac";

/** Creates the operator: a real signed-in user whose email is allowlisted. */
async function makeOperator(email: string): Promise<SessionUser> {
  const company = await prisma.company.create({
    data: { name: `__provtest__ops ${email}`, jurisdictionPolicy: {} as object },
  });
  const u = await prisma.user.create({
    data: { companyId: company.id, email, name: "Operator", passwordHash: "x", role: "admin" },
  });
  return { id: u.id, email: u.email, name: u.name, role: "admin", companyId: company.id };
}

/** Idempotent purge of any leftover test workspaces (safe to run repeatedly). */
async function purgeTestData(): Promise<void> {
  const targets = await prisma.company.findMany({
    where: {
      OR: [
        { name: { startsWith: "__provtest__" } },
      ],
    },
    select: { id: true },
  });
  const ids = targets.map((t) => t.id);
  if (ids.length === 0) return;
  // Invitations first (they reference users across companies via invitedById).
  await prisma.invitation.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.auditLog.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.adminSettings.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.usagePolicy.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.user.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.company.deleteMany({ where: { id: { in: ids } } });
}

let operator: SessionUser;
let operatorEmail: string;
let seq = 0;
const createdCompanyIds = new Set<string>();

async function deleteCompanyCascade(companyId: string): Promise<void> {
  await prisma.auditLog.deleteMany({ where: { companyId } });
  await prisma.invitation.deleteMany({ where: { companyId } });
  await prisma.adminSettings.deleteMany({ where: { companyId } });
  await prisma.usagePolicy.deleteMany({ where: { companyId } });
  await prisma.user.deleteMany({ where: { companyId } });
  await prisma.company.deleteMany({ where: { id: companyId } });
}

beforeAll(purgeTestData);

beforeEach(async () => {
  operatorEmail = `operator-${Date.now()}-${seq++}@architect.internal`;
  process.env.PROVISIONING_OPERATOR_EMAILS = operatorEmail;
  operator = await makeOperator(operatorEmail);
  createdCompanyIds.add(operator.companyId);
});

afterEach(async () => {
  delete process.env.PROVISIONING_OPERATOR_EMAILS;
  const provisioned = await prisma.company.findMany({
    where: { name: { startsWith: "__provtest__" } },
    select: { id: true },
  });
  for (const c of provisioned) createdCompanyIds.add(c.id);
  // Delete client workspaces (whose invitations reference the operator via
  // invitedById) BEFORE the operator's own company, or the operator user's
  // delete would hit a foreign-key constraint.
  const opId = operator?.companyId;
  const clientIds = [...createdCompanyIds].filter((id) => id !== opId);
  for (const id of clientIds) await deleteCompanyCascade(id);
  if (opId) await deleteCompanyCascade(opId);
  createdCompanyIds.clear();
});

const validInput = () => ({
  companyName: `__provtest__Acme ${Date.now()}-${Math.random()}`,
  adminEmail: `founder-${Date.now()}-${Math.random()}@acme.test`,
  adminName: "Ada Admin",
});

describe("operator authorization", () => {
  it("isProvisioningOperator honors the allowlist (case-insensitive, comma/space separated)", () => {
    const env = { PROVISIONING_OPERATOR_EMAILS: "A@x.com, b@y.com" } as NodeJS.ProcessEnv;
    expect(isProvisioningOperator("a@x.com", env)).toBe(true);
    expect(isProvisioningOperator("B@Y.COM", env)).toBe(true);
    expect(isProvisioningOperator("c@z.com", env)).toBe(false);
    expect(isProvisioningOperator("a@x.com", {} as NodeJS.ProcessEnv)).toBe(false);
  });

  it("refuses provisioning by a non-operator (unauthorized provisioning prevented)", async () => {
    const nonOperator: SessionUser = { ...operator, email: "randomadmin@acme.test" };
    await expect(provisionClientWorkspace(nonOperator, validInput())).rejects.toBeInstanceOf(
      ProvisioningForbiddenError,
    );
  });

  it("refuses when the allowlist is empty (fail closed)", async () => {
    delete process.env.PROVISIONING_OPERATOR_EMAILS;
    await expect(provisionClientWorkspace(operator, validInput())).rejects.toBeInstanceOf(
      ProvisioningForbiddenError,
    );
  });
});

describe("provisionClientWorkspace", () => {
  it("creates an isolated workspace + a pending admin invite, and stores NO password", async () => {
    const input = validInput();
    const result = await provisionClientWorkspace(operator, input);
    createdCompanyIds.add(result.companyId);

    // Company exists with default settings; NO user yet (admin sets own password).
    const company = await prisma.company.findUnique({ where: { id: result.companyId } });
    expect(company?.name).toBe(input.companyName);
    expect(await prisma.user.count({ where: { companyId: result.companyId } })).toBe(0);
    expect(await prisma.adminSettings.count({ where: { companyId: result.companyId } })).toBe(1);
    expect(await prisma.usagePolicy.count({ where: { companyId: result.companyId } })).toBe(1);

    // Invitation stores only the token HASH, never the raw token or a password.
    const invite = await prisma.invitation.findUnique({
      where: { id: result.invitation.id },
    });
    expect(invite?.role).toBe("admin");
    expect(invite?.email).toBe(input.adminEmail.toLowerCase());
    expect(invite?.tokenHash).toBeTruthy();
    expect(invite?.tokenHash).not.toBe(result.token);
    expect(JSON.stringify(invite)).not.toContain(result.token);

    // Audit event recorded on the new workspace.
    const audit = await prisma.auditLog.findFirst({
      where: { companyId: result.companyId, eventType: "company.provisioned" },
    });
    expect(audit).not.toBeNull();
    expect(JSON.stringify(audit!.eventPayload)).not.toContain(result.token);
  });

  it("prevents duplicate workspaces (case-insensitive name)", async () => {
    const input = validInput();
    const first = await provisionClientWorkspace(operator, input);
    createdCompanyIds.add(first.companyId);
    await expect(
      provisionClientWorkspace(operator, {
        ...validInput(),
        companyName: input.companyName.toUpperCase(),
      }),
    ).rejects.toBeInstanceOf(DuplicateWorkspaceError);
  });

  it("rejects an admin email that already has an account", async () => {
    const input = validInput();
    const first = await provisionClientWorkspace(operator, input);
    createdCompanyIds.add(first.companyId);
    // Accept it so a real user exists with that email.
    await acceptInvitation({ token: first.token, password: "a-strong-password-123" });
    await expect(
      provisionClientWorkspace(operator, { ...validInput(), adminEmail: input.adminEmail }),
    ).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
  });

  it("the invited admin accepts by setting their own password and lands ONLY in the new tenant", async () => {
    const a = await provisionClientWorkspace(operator, validInput());
    const b = await provisionClientWorkspace(operator, validInput());
    createdCompanyIds.add(a.companyId);
    createdCompanyIds.add(b.companyId);

    const adminA = await acceptInvitation({ token: a.token, password: "password-for-a-1" });
    expect(adminA.companyId).toBe(a.companyId);
    expect(adminA.role).toBe("admin");

    // Cross-tenant: the admin of A is not a member of B.
    expect(await prisma.user.count({ where: { companyId: a.companyId } })).toBe(1);
    expect(await prisma.user.count({ where: { companyId: b.companyId } })).toBe(0);
    const userA = await prisma.user.findFirst({ where: { companyId: a.companyId } });
    expect(userA?.companyId).not.toBe(b.companyId);
    // Password was set by the admin (a bcrypt hash is stored), never generated.
    expect(userA?.passwordHash.startsWith("$2")).toBe(true);
  });
});

describe("invitation lifecycle: expired, reused, revoked, wrong-recipient", () => {
  it("rejects an EXPIRED invitation token", async () => {
    const past = new Date(Date.now() - 60_000);
    const r = await provisionClientWorkspace(operator, validInput(), past);
    createdCompanyIds.add(r.companyId);
    // Force expiry.
    await prisma.invitation.update({
      where: { id: r.invitation.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await expect(
      acceptInvitation({ token: r.token, password: "password-123456" }),
    ).rejects.toBeInstanceOf(InvalidInvitationError);
    expect(await prisma.user.count({ where: { companyId: r.companyId } })).toBe(0);
  });

  it("rejects a REUSED token (single-use)", async () => {
    const r = await provisionClientWorkspace(operator, validInput());
    createdCompanyIds.add(r.companyId);
    await acceptInvitation({ token: r.token, password: "password-123456" });
    // Second use of the same token must fail.
    await expect(
      acceptInvitation({ token: r.token, password: "password-999999" }),
    ).rejects.toThrow();
    expect(await prisma.user.count({ where: { companyId: r.companyId } })).toBe(1);
  });

  it("rejects a REVOKED invitation token", async () => {
    const r = await provisionClientWorkspace(operator, validInput());
    createdCompanyIds.add(r.companyId);
    await revokeClientAdminInvitation(operator, r.companyId);
    await expect(
      acceptInvitation({ token: r.token, password: "password-123456" }),
    ).rejects.toBeInstanceOf(InvalidInvitationError);
    expect(await prisma.user.count({ where: { companyId: r.companyId } })).toBe(0);
  });

  it("wrong-recipient cannot escalate: role and email come from the stored invite, not the accepter", async () => {
    const input = validInput();
    const r = await provisionClientWorkspace(operator, input);
    createdCompanyIds.add(r.companyId);
    // Whoever holds the token can accept, but the created account always uses
    // the invited email + role — the accepter chooses only a password.
    const created = await acceptInvitation({ token: r.token, password: "password-123456" });
    expect(created.email).toBe(input.adminEmail.toLowerCase());
    expect(created.role).toBe("admin");
  });
});

describe("resend & revoke (operator)", () => {
  it("resend supersedes the old token and only the new one works", async () => {
    const r = await provisionClientWorkspace(operator, validInput());
    createdCompanyIds.add(r.companyId);
    const resent = await resendClientAdminInvitation(operator, r.companyId);
    expect(resent.token).not.toBe(r.token);

    // Old token is now revoked.
    await expect(
      acceptInvitation({ token: r.token, password: "password-123456" }),
    ).rejects.toBeInstanceOf(InvalidInvitationError);
    // New token works.
    const created = await acceptInvitation({ token: resent.token, password: "password-123456" });
    expect(created.companyId).toBe(r.companyId);
  });

  it("resend/revoke refuse once the workspace has an active admin", async () => {
    const r = await provisionClientWorkspace(operator, validInput());
    createdCompanyIds.add(r.companyId);
    await acceptInvitation({ token: r.token, password: "password-123456" });
    await expect(resendClientAdminInvitation(operator, r.companyId)).rejects.toBeInstanceOf(
      NoPendingAdminInviteError,
    );
    await expect(revokeClientAdminInvitation(operator, r.companyId)).rejects.toBeInstanceOf(
      NoPendingAdminInviteError,
    );
  });

  it("non-operators cannot resend or revoke", async () => {
    const r = await provisionClientWorkspace(operator, validInput());
    createdCompanyIds.add(r.companyId);
    const nonOperator: SessionUser = { ...operator, email: "nope@acme.test" };
    await expect(resendClientAdminInvitation(nonOperator, r.companyId)).rejects.toBeInstanceOf(
      ProvisioningForbiddenError,
    );
    await expect(revokeClientAdminInvitation(nonOperator, r.companyId)).rejects.toBeInstanceOf(
      ProvisioningForbiddenError,
    );
  });
});

describe("listClientWorkspaces", () => {
  it("reports pending vs activated workspaces to operators only", async () => {
    const pending = await provisionClientWorkspace(operator, validInput());
    const active = await provisionClientWorkspace(operator, validInput());
    createdCompanyIds.add(pending.companyId);
    createdCompanyIds.add(active.companyId);
    await acceptInvitation({ token: active.token, password: "password-123456" });

    const list = await listClientWorkspaces(operator);
    const pendingRow = list.find((w) => w.companyId === pending.companyId);
    const activeRow = list.find((w) => w.companyId === active.companyId);
    expect(pendingRow?.activated).toBe(false);
    expect(pendingRow?.pendingAdminInvite?.email).toBe(pending.invitation.email);
    expect(activeRow?.activated).toBe(true);
    expect(activeRow?.pendingAdminInvite).toBeNull();

    // Non-operator is refused.
    const nonOperator: SessionUser = { ...operator, email: "nope@acme.test" };
    await expect(listClientWorkspaces(nonOperator)).rejects.toBeInstanceOf(
      ProvisioningForbiddenError,
    );
  });
});
