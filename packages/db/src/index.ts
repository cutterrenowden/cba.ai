import { PrismaClient } from "@prisma/client";

const LOCAL_DEV_HINT =
  "DATABASE_URL is not set. @cba/db requires a PostgreSQL connection string.\n" +
  "Local development: run `docker compose up -d postgres` from the repo root and set\n" +
  '  DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"';

function requireDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL;
  if (!configured) {
    throw new Error(LOCAL_DEV_HINT);
  }
  if (configured.startsWith("file:")) {
    throw new Error(
      `DATABASE_URL points at a SQLite file (${configured}), but SQLite was retired in Phase 2.\n${LOCAL_DEV_HINT}`,
    );
  }
  return configured;
}

requireDatabaseUrl();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export * from "@prisma/client";
export { prisma as db };
