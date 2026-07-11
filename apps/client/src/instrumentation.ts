/**
 * Next.js instrumentation hook — runs once when the server bootstraps
 * (dev server or `next start`), never during `next build`.
 * Hard-fails production startup on missing or unsafe configuration.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertProductionEnv } = await import("./lib/env");
    assertProductionEnv();
  }
}
