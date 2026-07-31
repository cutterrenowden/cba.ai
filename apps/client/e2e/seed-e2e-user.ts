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
  console.log(`e2e user ready: ${E2E_EMAIL} in company ${company.name}`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
