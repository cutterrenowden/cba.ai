/**
 * Operator-run tenant provisioning (staging/production safe, NON-destructive).
 *
 * Creates a company with a department, an admin user with a generated
 * temporary password (printed once — deliver securely and have the admin
 * change it via POST /api/v1/auth/password), default admin settings, and a
 * UsagePolicy with conservative pilot AI-spend limits.
 *
 * Usage (repo root, DATABASE_URL pointing at the target environment):
 *   npx pnpm --filter @cba/db provision -- \
 *     --name "Acme Corp" --admin-email admin@acme.com --admin-name "Ada Admin"
 *
 * Options:
 *   --name             Company name (required)
 *   --admin-email      Admin login email (required, must not exist yet)
 *   --admin-name       Admin display name (default "Administrator")
 *   --department       First department name (default "General")
 *   --hard-cap-usd     UsagePolicy.hardCapUsd    (default env PILOT_HARD_CAP_USD or 25)
 *   --included-usd     UsagePolicy.monthlyIncludedUsd — the warning threshold
 *                      (default env PILOT_INCLUDED_USD or 20)
 *   --rate-per-minute  UsagePolicy.ratePerMinute (default env PILOT_RATE_PER_MINUTE or 30;
 *                      one pasted backlog costs 1 normalizer + 1 profiler call
 *                      per item in a single request, so 10/min failed any
 *                      >=10-item backlog wholesale)
 *   --no-overages      Block spend at the included amount instead of warning
 *                      and continuing to the hard cap (default: overages on,
 *                      so $included acts as the warning threshold and
 *                      $hard-cap is the monthly stop)
 */
import { parseArgs } from "node:util";
import { createHash, randomBytes } from "node:crypto";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

function fail(message: string): never {
  console.error(`provision-company: ${message}`);
  process.exit(1);
}

function numberOption(raw: string | undefined, envName: string, fallback: number): number {
  const value = raw ?? process.env[envName];
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) fail(`invalid number for ${envName}: ${value}`);
  return parsed;
}

/** URL-safe temporary password, 24 chars, no ambiguous characters. */
function generateTempPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(24);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

// pnpm forwards a literal "--" separator; drop it before parsing.
const argv = process.argv.slice(2);
if (argv[0] === "--") argv.shift();

const { values } = parseArgs({
  args: argv,
  options: {
    name: { type: "string" },
    "admin-email": { type: "string" },
    "admin-name": { type: "string", default: "Administrator" },
    department: { type: "string", default: "General" },
    "hard-cap-usd": { type: "string" },
    "included-usd": { type: "string" },
    "rate-per-minute": { type: "string" },
    "no-overages": { type: "boolean", default: false },
  },
});

const companyName = values.name?.trim();
const adminEmail = values["admin-email"]?.trim().toLowerCase();
if (!companyName) fail("--name is required");
if (!adminEmail || !adminEmail.includes("@")) fail("--admin-email is required and must be an email");

const hardCapUsd = numberOption(values["hard-cap-usd"], "PILOT_HARD_CAP_USD", 25);
const includedUsd = numberOption(values["included-usd"], "PILOT_INCLUDED_USD", 20);
const ratePerMinute = Math.trunc(numberOption(values["rate-per-minute"], "PILOT_RATE_PER_MINUTE", 30));
if (includedUsd > hardCapUsd) fail(`--included-usd (${includedUsd}) must not exceed --hard-cap-usd (${hardCapUsd})`);

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: adminEmail! } });
  if (existing) fail(`a user with email ${adminEmail} already exists; refusing to continue`);

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const company = await prisma.$transaction(async (tx) => {
    const created = await tx.company.create({
      data: { name: companyName!, jurisdictionPolicy: { US: true } as object },
    });
    const department = await tx.department.create({
      data: { companyId: created.id, name: values.department! },
    });
    await tx.user.create({
      data: {
        companyId: created.id,
        departmentId: department.id,
        email: adminEmail!,
        name: values["admin-name"]!,
        passwordHash,
        role: "admin",
      },
    });
    await tx.adminSettings.create({
      data: {
        companyId: created.id,
        scoringWeights: {
          cost: 0.25,
          speed: 0.15,
          quality: 0.2,
          risk: 0.2,
          strategic: 0.1,
          learning: 0.05,
          confidence: 0.05,
        },
        providerAllowlist: ["anthropic", "mock"],
        confidenceReviewThreshold: 0.7,
        deadlineMissPolicyThreshold: 0.85,
        strategicOffsetCap: 50_000,
      },
    });
    await tx.usagePolicy.create({
      data: {
        companyId: created.id,
        monthlyIncludedUsd: includedUsd,
        hardCapUsd,
        ratePerMinute,
        overagesEnabled: !values["no-overages"],
      },
    });
    const eventPayload = {
      eventType: "company.provisioned",
      companyName: companyName!,
      adminEmail: adminEmail!,
      usagePolicy: { includedUsd, hardCapUsd, ratePerMinute },
      at: new Date().toISOString(),
    };
    await tx.auditLog.create({
      data: {
        companyId: created.id,
        actorId: null,
        eventType: "company.provisioned",
        targetId: created.id,
        payloadHash: createHash("sha256").update(JSON.stringify(eventPayload)).digest("hex"),
        eventPayload,
      },
    });
    return created;
  });

  console.log("");
  console.log("Company provisioned successfully.");
  console.log(`  Company:      ${company.name} (${company.id})`);
  console.log(`  Admin login:  ${adminEmail}`);
  console.log(`  Temp password (shown ONCE, not stored in plaintext anywhere):`);
  console.log(`    ${tempPassword}`);
  console.log(`  Usage policy: warn at $${includedUsd}/mo, hard cap $${hardCapUsd}/mo, ${ratePerMinute} LLM calls/min`);
  console.log("");
  console.log("Next steps:");
  console.log("  1. Deliver the temp password over a secure channel.");
  console.log("  2. Have the admin sign in and change it (POST /api/v1/auth/password).");
  console.log("  3. Admin connects Jira and imports company context.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
