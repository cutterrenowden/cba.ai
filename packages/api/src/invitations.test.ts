import { prisma } from "@cba/db";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  acceptInvitation,
  createInvitation,
  EmailAlreadyRegisteredError,
  InvalidInvitationError,
  listInvitations,
  listTeamMembers,
  previewInvitation,
  revokeInvitation,
} from "./invitations";
import type { SessionUser } from "./rbac";
import { hashToken } from "./tokens";

let companyId: string;
let otherCompanyId: string;
let admin: SessionUser;
let manager: SessionUser;
let otherAdmin: SessionUser;

/** Unique per run so repeated local runs do not collide on the email unique index. */
const suffix = `${Date.now()}`;
const invitedEmails: string[] = [];

function invitee(label: string): string {
  const email = `invite-${label}-${suffix}@test.local`;
  invitedEmails.push(email);
  return email;
}

async function makeUser(
  targetCompanyId: string,
  role: SessionUser["role"],
  label: string,
): Promise<SessionUser> {
  const email = `${label}-${suffix}@test.local`;
  invitedEmails.push(email);
  const dbUser = await prisma.user.create({
    data: {
      companyId: targetCompanyId,
      email,
      name: `${label} user`,
      passwordHash: await bcrypt.hash("seeded-password-123", 10),
      role,
    },
  });
  return {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    role,
    companyId: targetCompanyId,
  };
}

beforeAll(async () => {
  const company = await prisma.company.create({
    data: { name: `Invites ${suffix}`, jurisdictionPolicy: { US: true } as object },
  });
  companyId = company.id;
  const other = await prisma.company.create({
    data: { name: `Other ${suffix}`, jurisdictionPolicy: { US: true } as object },
  });
  otherCompanyId = other.id;

  admin = await makeUser(companyId, "admin", "admin");
  manager = await makeUser(companyId, "manager", "manager");
  otherAdmin = await makeUser(otherCompanyId, "admin", "otheradmin");
});

afterAll(async () => {
  for (const id of [companyId, otherCompanyId]) {
    await prisma.invitation.deleteMany({ where: { companyId: id } });
    await prisma.auditLog.deleteMany({ where: { companyId: id } });
    await prisma.user.deleteMany({ where: { companyId: id } });
    await prisma.company.deleteMany({ where: { id } });
  }
  await prisma.$disconnect();
});

describe("createInvitation", () => {
  it("refuses a non-admin", async () => {
    await expect(
      createInvitation(manager, {
        email: invitee("nonadmin"),
        name: "Nope",
        role: "manager",
      }),
    ).rejects.toThrow(/Forbidden/);
  });

  it("refuses an address that already has an account", async () => {
    await expect(
      createInvitation(admin, {
        email: manager.email,
        name: "Duplicate",
        role: "reviewer",
      }),
    ).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
  });

  it("stores only the hash of the emailed token", async () => {
    const grant = await createInvitation(admin, {
      email: invitee("hashed"),
      name: "Hash Check",
      role: "manager",
    });
    const raw = await prisma.invitation.findFirst({
      where: { tokenHash: grant.token },
    });
    expect(raw).toBeNull();
    const hashed = await prisma.invitation.findUnique({
      where: { tokenHash: hashToken(grant.token) },
    });
    expect(hashed).not.toBeNull();
  });

  it("normalizes the address and records the invited role", async () => {
    const email = invitee("normalized");
    const grant = await createInvitation(admin, {
      email: email.toUpperCase(),
      name: "  Spaced Name  ",
      role: "reviewer",
    });
    expect(grant.invitation.email).toBe(email);
    expect(grant.invitation.name).toBe("Spaced Name");
    expect(grant.invitation.role).toBe("reviewer");
    expect(grant.invitation.status).toBe("pending");
  });

  it("supersedes an earlier pending invitation for the same address", async () => {
    const email = invitee("resend");
    const first = await createInvitation(admin, {
      email,
      name: "Resend Target",
      role: "manager",
    });
    const second = await createInvitation(admin, {
      email,
      name: "Resend Target",
      role: "manager",
    });

    expect(await previewInvitation(first.token)).toBeNull();
    expect(await previewInvitation(second.token)).not.toBeNull();
  });
});

describe("previewInvitation", () => {
  it("returns the invited address and company for a live token", async () => {
    const email = invitee("preview");
    const grant = await createInvitation(admin, {
      email,
      name: "Preview Target",
      role: "manager",
    });
    const preview = await previewInvitation(grant.token);
    expect(preview).toEqual({
      email,
      name: "Preview Target",
      companyName: `Invites ${suffix}`,
    });
  });

  it("returns null for an unknown token", async () => {
    expect(await previewInvitation("not-a-real-token")).toBeNull();
  });

  it("returns null once the invitation has expired", async () => {
    const issuedAt = new Date();
    const grant = await createInvitation(
      admin,
      { email: invitee("preview-expired"), name: "Expired", role: "manager" },
      issuedAt,
    );
    const pastExpiry = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60_000);
    expect(await previewInvitation(grant.token, pastExpiry)).toBeNull();
  });
});

describe("acceptInvitation", () => {
  it("creates the user with the invited role and marks the invitation accepted", async () => {
    const email = invitee("accept");
    const grant = await createInvitation(admin, {
      email,
      name: "Accept Target",
      role: "reviewer",
    });

    const created = await acceptInvitation({
      token: grant.token,
      password: "chosen-password-123",
    });

    expect(created.email).toBe(email);
    expect(created.role).toBe("reviewer");
    expect(created.companyId).toBe(companyId);

    const dbUser = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(await bcrypt.compare("chosen-password-123", dbUser.passwordHash)).toBe(true);

    const row = await prisma.invitation.findUniqueOrThrow({
      where: { tokenHash: hashToken(grant.token) },
    });
    expect(row.acceptedAt).not.toBeNull();
  });

  it("rejects a token that was already accepted", async () => {
    const grant = await createInvitation(admin, {
      email: invitee("accept-twice"),
      name: "Twice",
      role: "manager",
    });
    await acceptInvitation({ token: grant.token, password: "first-password-123" });

    await expect(
      acceptInvitation({ token: grant.token, password: "second-password-123" }),
    ).rejects.toBeInstanceOf(InvalidInvitationError);
  });

  it("rejects a revoked token", async () => {
    const grant = await createInvitation(admin, {
      email: invitee("revoked"),
      name: "Revoked",
      role: "manager",
    });
    await revokeInvitation(admin, grant.invitation.id);

    await expect(
      acceptInvitation({ token: grant.token, password: "too-late-password-123" }),
    ).rejects.toBeInstanceOf(InvalidInvitationError);
  });

  it("rejects an expired token", async () => {
    const issuedAt = new Date();
    const grant = await createInvitation(
      admin,
      { email: invitee("accept-expired"), name: "Expired", role: "manager" },
      issuedAt,
    );
    const pastExpiry = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60_000);

    await expect(
      acceptInvitation(
        { token: grant.token, password: "too-late-password-123" },
        pastExpiry,
      ),
    ).rejects.toBeInstanceOf(InvalidInvitationError);
  });

  it("rejects an unknown token", async () => {
    await expect(
      acceptInvitation({ token: "not-a-real-token", password: "whatever-password-123" }),
    ).rejects.toBeInstanceOf(InvalidInvitationError);
  });

  it("creates exactly one user when the same token is accepted concurrently", async () => {
    const email = invitee("race");
    const grant = await createInvitation(admin, {
      email,
      name: "Race Target",
      role: "manager",
    });

    const results = await Promise.allSettled([
      acceptInvitation({ token: grant.token, password: "racer-one-password" }),
      acceptInvitation({ token: grant.token, password: "racer-two-password" }),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);

    const users = await prisma.user.findMany({ where: { email } });
    expect(users).toHaveLength(1);
  });

  it("takes the role from the invitation, not from the accepting request", async () => {
    const email = invitee("no-escalation");
    const grant = await createInvitation(admin, {
      email,
      name: "Low Privilege",
      role: "reviewer",
    });

    // Extra fields on the accept payload must not influence the created role.
    const created = await acceptInvitation({
      token: grant.token,
      password: "chosen-password-123",
      ...({ role: "admin", companyId: otherCompanyId } as object),
    });

    expect(created.role).toBe("reviewer");
    expect(created.companyId).toBe(companyId);
  });
});

describe("revokeInvitation", () => {
  it("refuses a non-admin", async () => {
    const grant = await createInvitation(admin, {
      email: invitee("revoke-nonadmin"),
      name: "Target",
      role: "manager",
    });
    await expect(revokeInvitation(manager, grant.invitation.id)).rejects.toThrow(
      /Forbidden/,
    );
  });

  it("cannot reach another tenant's invitation", async () => {
    const grant = await createInvitation(admin, {
      email: invitee("cross-tenant"),
      name: "Target",
      role: "manager",
    });
    await expect(revokeInvitation(otherAdmin, grant.invitation.id)).rejects.toThrow(
      /NotFound/,
    );
    expect(await previewInvitation(grant.token)).not.toBeNull();
  });
});

describe("listing", () => {
  it("refuses a non-admin", async () => {
    await expect(listInvitations(manager)).rejects.toThrow(/Forbidden/);
    await expect(listTeamMembers(manager)).rejects.toThrow(/Forbidden/);
  });

  it("returns only this company's invitations", async () => {
    await createInvitation(otherAdmin, {
      email: invitee("other-tenant"),
      name: "Other Tenant",
      role: "manager",
    });
    const mine = await listInvitations(admin);
    const theirs = await listInvitations(otherAdmin);

    expect(mine.length).toBeGreaterThan(0);
    expect(theirs).toHaveLength(1);
    expect(mine.map((row) => row.email)).not.toContain(theirs[0].email);
  });

  it("marks the calling admin as themselves in the member list", async () => {
    const members = await listTeamMembers(admin);
    const self = members.find((member) => member.id === admin.id);
    expect(self?.isSelf).toBe(true);
    expect(members.every((member) => member.email.includes(suffix))).toBe(true);
  });
});
