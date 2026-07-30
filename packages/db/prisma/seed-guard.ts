/**
 * The demo seed performs a destructive reset of ALL tenants and must never run
 * against staging or production. It aborts when any deployed-environment
 * marker is present unless SEED_ALLOW_DESTRUCTIVE=yes is set explicitly, and
 * independently aborts when DATABASE_URL points at a non-local host unless
 * SEED_ALLOW_REMOTE=yes is set explicitly.
 */

const LOCAL_DB_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "host.docker.internal"]);

/**
 * Returns a blocker string when DATABASE_URL does not verifiably point at a
 * local database host. Fails closed: an unparseable URL is treated as remote.
 */
function remoteDatabaseBlocker(databaseUrl: string): string | null {
  let hostname: string;
  try {
    hostname = new URL(databaseUrl).hostname;
  } catch {
    return "DATABASE_URL is not a parseable URL, so the database host cannot be verified as local";
  }
  // WHATWG URL keeps brackets around IPv6 hosts ("[::1]"); strip them.
  const host = hostname.replace(/^\[/, "").replace(/\]$/, "").toLowerCase();
  if (!LOCAL_DB_HOSTS.has(host)) {
    return `DATABASE_URL points at non-local host "${host}"`;
  }
  return null;
}

export function assertSeedAllowed(env: NodeJS.ProcessEnv = process.env): void {
  const blockers: string[] = [];
  if (env.SEED_ALLOW_DESTRUCTIVE !== "yes") {
    if (env.NODE_ENV === "production") {
      blockers.push('NODE_ENV="production"');
    }
    if (env.RAILWAY_ENVIRONMENT_NAME || env.RAILWAY_PROJECT_ID) {
      blockers.push("Railway environment detected (RAILWAY_* variables set)");
    }
    if (env.APP_ENV === "staging" || env.APP_ENV === "production") {
      blockers.push(`APP_ENV="${env.APP_ENV}"`);
    }
  }
  if (env.SEED_ALLOW_REMOTE !== "yes" && env.DATABASE_URL) {
    const blocker = remoteDatabaseBlocker(env.DATABASE_URL);
    if (blocker) {
      blockers.push(blocker);
    }
  }
  if (blockers.length > 0) {
    throw new Error(
      "Refusing to run the destructive demo seed: " +
        blockers.join("; ") +
        ".\nThis script wipes every tenant and is for LOCAL DEVELOPMENT ONLY.\n" +
        "Use the provisioning script for real tenants. If you are absolutely sure\n" +
        "(disposable database only), set SEED_ALLOW_DESTRUCTIVE=yes — and, for a\n" +
        "non-local DATABASE_URL host, additionally SEED_ALLOW_REMOTE=yes.",
    );
  }
}
