import { execSync } from "node:child_process";
import path from "node:path";

/** Seeds the known e2e login before any server/browser work begins. */
export default function globalSetup(): void {
  const dbUrl =
    process.env.DATABASE_URL ?? "postgresql://cba:cba@localhost:5432/cba?schema=public";
  execSync(`npx tsx "${path.join(__dirname, "seed-e2e-user.ts")}"`, {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: dbUrl },
    cwd: path.join(__dirname, ".."),
  });
}
