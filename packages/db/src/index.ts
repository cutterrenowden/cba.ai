import { PrismaClient } from "@prisma/client";
import { existsSync } from "node:fs";
import path from "node:path";

function resolveDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL;
  if (configured && !configured.startsWith("file:")) {
    return configured;
  }

  const candidates = [
    path.resolve(process.cwd(), "packages/db/prisma/dev.db"),
    path.resolve(process.cwd(), "../../packages/db/prisma/dev.db"),
    path.resolve(process.cwd(), "prisma/dev.db"),
    path.resolve(process.cwd(), "../db/prisma/dev.db"),
  ];

  const sqliteFile =
    candidates.find((candidate) => existsSync(candidate)) ?? candidates[0];
  return `file:${sqliteFile}`;
}

process.env.DATABASE_URL = resolveDatabaseUrl();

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
