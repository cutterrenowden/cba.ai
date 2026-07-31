import { Prisma, PrismaClient } from "@prisma/client";

const LOCAL_DEV_HINT =
  "DATABASE_URL is not set. @cba/db requires a PostgreSQL connection string.\n" +
  "Local development: run `docker compose up -d postgres` from the repo root and set\n" +
  '  DATABASE_URL="postgresql://cba:cba@localhost:5432/cba?schema=public"';

/**
 * Validates DATABASE_URL and returns it. Called lazily on first Prisma client
 * use (not at module import) so that builds and tooling that never touch the
 * database (e.g. `next build`) do not require a live connection string.
 */
export function requireDatabaseUrl(): string {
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

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  requireDatabaseUrl();
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

let cachedClient: PrismaClient | undefined;

function getPrismaClient(): PrismaClient {
  if (cachedClient) {
    return cachedClient;
  }
  if (process.env.NODE_ENV !== "production" && globalForPrisma.prisma) {
    cachedClient = globalForPrisma.prisma;
    return cachedClient;
  }
  cachedClient = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = cachedClient;
  }
  return cachedClient;
}

/**
 * Lazy singleton PrismaClient. The underlying client (and DATABASE_URL
 * validation) is created on first property access, preserving the previous
 * singleton and dev hot-reload semantics.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    const value = Reflect.get(client as object, prop, client);
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(client)
      : value;
  },
  has(_target, prop) {
    return Reflect.has(getPrismaClient() as object, prop);
  },
});

/**
 * True when the error is Prisma's P2002 unique-constraint violation — the
 * signature of a lost check-then-write race. Callers that can prove the
 * winning row is equivalent (idempotent caches, sync upserts) may treat it
 * as success; everyone else should map it to a retryable conflict, never a
 * generic 500.
 */
export function isUniqueConstraintViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

export * from "@prisma/client";
export { prisma as db };

/**
 * SQL-NULL sentinel for nullable Json columns, exported from the SAME
 * module instance as the client above. Importing Prisma.DbNull through a
 * bundler that duplicates @prisma/client breaks the sentinel's class
 * identity — the client then treats it as plain data and stores `{}`
 * (observed under next dev: completed analyses carried progress:{} that
 * failed response validation and 500'd the page).
 */
export const JSON_DB_NULL = Prisma.DbNull;
