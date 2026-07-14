import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ORIGINAL_DATABASE_URL = process.env.DATABASE_URL;

function clearPrismaGlobal() {
  delete (globalThis as { prisma?: unknown }).prisma;
}

beforeEach(() => {
  vi.resetModules();
  clearPrismaGlobal();
});

afterEach(() => {
  if (ORIGINAL_DATABASE_URL === undefined) {
    delete process.env.DATABASE_URL;
  } else {
    process.env.DATABASE_URL = ORIGINAL_DATABASE_URL;
  }
  clearPrismaGlobal();
});

describe("@cba/db lazy DATABASE_URL validation", () => {
  it("imports without DATABASE_URL set (no throw at module load)", async () => {
    delete process.env.DATABASE_URL;
    await expect(import("./index")).resolves.toBeDefined();
  });

  it("throws a helpful error on first client use when DATABASE_URL is missing", async () => {
    delete process.env.DATABASE_URL;
    const { prisma } = await import("./index");
    expect(() => prisma.user).toThrowError(/DATABASE_URL is not set/);
  });

  it("rejects SQLite file: URLs on first client use", async () => {
    process.env.DATABASE_URL = "file:./dev.db";
    const { prisma } = await import("./index");
    expect(() => prisma.user).toThrowError(/SQLite was retired in Phase 2/);
  });

  it("creates the client on first access with a PostgreSQL URL (no connection needed)", async () => {
    process.env.DATABASE_URL =
      "postgresql://cba:cba@localhost:5432/cba?schema=public";
    const { prisma } = await import("./index");
    // Property access instantiates the client; constructing PrismaClient does
    // not open a connection, so this works without a live database.
    expect(prisma.user).toBeDefined();
    expect(typeof prisma.$transaction).toBe("function");
  });

  it("requireDatabaseUrl returns the configured URL", async () => {
    process.env.DATABASE_URL =
      "postgresql://cba:cba@localhost:5432/cba?schema=public";
    const { requireDatabaseUrl } = await import("./index");
    expect(requireDatabaseUrl()).toBe(process.env.DATABASE_URL);
  });
});
