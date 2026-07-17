/**
 * Operator-run user creation for an existing company (NON-destructive).
 *
 * Usage (repo root, DATABASE_URL pointing at the target environment):
 *   npx pnpm --filter @cba/db add-user -- \
 *     --company-id <company-id> \
 *     --email admin2@example.com \
 *     --name "Second Admin" \
 *     --role admin
 *
 * If --department-id is omitted, the company's first department is used.
 * The generated temporary password is shown once and stored only as a hash.
 */
import { createHash, randomBytes } from "node:crypto";
import { parseArgs } from "node:util";

import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

function fail(message: string): never {
  console.error(`add-user: ${message}`);
  process.exit(1);
}

function generateTempPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(24);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

const argv = process.argv.slice(2);
if (argv[0] === "--") argv.shift();

const { values } = parseArgs({
  args: argv,
  options: {
    "company-id": { type: "string" },
    "department-id": { type: "string" },
    email: { type: "string" },
    name: { type: "string" },
    role: { type: "string", default: "admin" },
  },
});

const companyId = values["company-id"]?.trim();
const departmentId = values["department-id"]?.trim();
const email = values.email?.trim().toLowerCase();
const name = values.name?.trim();
const role = values.role?.trim() as Role | undefined;
const validRoles = Object.values(Role);

if (!companyId) fail("--company-id is required");
if (!email || !email.includes("@")) fail("--email is required and must be an email");
if (!name) fail("--name is required");
if (!role || !validRoles.includes(role)) {
  fail(`--role must be one of: ${validRoles.join(", ")}`);
}

const prisma = new PrismaClient();

async function main() {
  const [company, existing] = await Promise.all([
    prisma.company.findUnique({
      where: { id: companyId! },
      select: { id: true, name: true },
    }),
    prisma.user.findUnique({ where: { email: email! }, select: { id: true } }),
  ]);

  if (!company) fail(`company ${companyId} was not found`);
  if (existing) fail(`a user with email ${email} already exists; refusing to continue`);

  const department = departmentId
    ? await prisma.department.findFirst({
        where: { id: departmentId, companyId: company.id },
        select: { id: true, name: true },
      })
    : await prisma.department.findFirst({
        where: { companyId: company.id },
        orderBy: { id: "asc" },
        select: { id: true, name: true },
      });

  if (departmentId && !department) {
    fail(`department ${departmentId} was not found in company ${company.id}`);
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        companyId: company.id,
        departmentId: department?.id ?? null,
        email: email!,
        name: name!,
        passwordHash,
        role: role!,
      },
    });

    const eventPayload = {
      eventType: "user.created",
      email,
      name,
      role,
      departmentId: department?.id ?? null,
      at: new Date().toISOString(),
    };
    await tx.auditLog.create({
      data: {
        companyId: company.id,
        actorId: null,
        eventType: "user.created",
        targetId: created.id,
        payloadHash: createHash("sha256").update(JSON.stringify(eventPayload)).digest("hex"),
        eventPayload,
      },
    });

    return created;
  });

  console.log("");
  console.log("User created successfully.");
  console.log(`  Company:      ${company.name} (${company.id})`);
  console.log(`  Department:   ${department ? `${department.name} (${department.id})` : "none"}`);
  console.log(`  Role:         ${user.role}`);
  console.log(`  Login:        ${user.email}`);
  console.log("  Temp password (shown ONCE, not stored in plaintext anywhere):");
  console.log(`    ${tempPassword}`);
  console.log("");
  console.log("Have the user sign in and immediately change the temporary password.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
