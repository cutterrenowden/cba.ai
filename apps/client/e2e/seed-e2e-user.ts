/**
 * Provisions the browser-test login: a manager in the seeded Acme company
 * with a KNOWN password (the main seed generates a random one on purpose).
 * Idempotent upsert; run via `npx tsx` from global-setup with DATABASE_URL
 * set. E2E-only credentials in a local dev database — not a secret.
 */
import { prisma } from "@cba/db";
import bcrypt from "bcryptjs";

export const E2E_EMAIL = "e2e-manager@acme.test";
export const E2E_PASSWORD = "e2e-password-123!";

async function main() {
  const company = await prisma.company.findFirst({ orderBy: { createdAt: "asc" } });
  if (!company) {
    throw new Error("No company found. Run the database seed first (pnpm db:seed).");
  }
  const passwordHash = await bcrypt.hash(E2E_PASSWORD, 10);
  await prisma.user.upsert({
    where: { email: E2E_EMAIL },
    update: { passwordHash, role: "manager", companyId: company.id },
    create: {
      companyId: company.id,
      email: E2E_EMAIL,
      name: "E2E Manager",
      passwordHash,
      role: "manager",
    },
  });
  // An AI-agent resource profile, guaranteed rather than assumed.
  //
  // Without one the engine staffs no agents, every candidate plan is
  // all-human, and the AI section simply does not render — so every browser
  // assertion about the forecast fails with "element not found", which reads
  // exactly like a product regression and is not one. That happened here: a
  // second `pnpm db:seed` created a second company, this seed picks the
  // OLDEST, and the agent profile was on the other one.
  //
  // The suite must not depend on a hand-added database row. Upserted by
  // (company, label) so re-running changes nothing.
  const existingAgent = await prisma.resourceProfile.findFirst({
    where: { companyId: company.id, resourceType: "ai_agent" },
  });
  if (!existingAgent) {
    await prisma.resourceProfile.create({
      data: {
        companyId: company.id,
        label: "Coding agents",
        resourceType: "ai_agent",
        roleLevel: "na",
        headcount: 4,
        availabilityPct: 1,
        allocationPct: 0,
        maxConcurrency: 4,
        skillsJson: [],
        aiModelJson: {
          id: "anthropic/claude-sonnet-5",
          capabilityTags: ["coding"],
          reliability: 0.9,
        },
      },
    });
    console.log(`e2e: added an ai_agent profile to ${company.name}`);
  }

  console.log(`e2e user ready: ${E2E_EMAIL} in company ${company.name}`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
