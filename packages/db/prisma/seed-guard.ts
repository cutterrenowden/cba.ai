/**
 * The demo seed performs a destructive reset of ALL tenants and must never run
 * against staging or production. It aborts when any deployed-environment
 * marker is present unless SEED_ALLOW_DESTRUCTIVE=yes is set explicitly.
 */
export function assertSeedAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (env.SEED_ALLOW_DESTRUCTIVE === "yes") {
    return;
  }
  const blockers: string[] = [];
  if (env.NODE_ENV === "production") {
    blockers.push('NODE_ENV="production"');
  }
  if (env.RAILWAY_ENVIRONMENT_NAME || env.RAILWAY_PROJECT_ID) {
    blockers.push("Railway environment detected (RAILWAY_* variables set)");
  }
  if (env.APP_ENV === "staging" || env.APP_ENV === "production") {
    blockers.push(`APP_ENV="${env.APP_ENV}"`);
  }
  if (blockers.length > 0) {
    throw new Error(
      "Refusing to run the destructive demo seed: " +
        blockers.join("; ") +
        ".\nThis script wipes every tenant and is for LOCAL DEVELOPMENT ONLY.\n" +
        "Use the provisioning script for real tenants. If you are absolutely sure\n" +
        "(disposable database only), set SEED_ALLOW_DESTRUCTIVE=yes.",
    );
  }
}
