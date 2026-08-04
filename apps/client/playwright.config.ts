import { defineConfig, devices } from "@playwright/test";

/**
 * Browser-level tests for the planning experience. Two dedicated keyless
 * dev servers (the mock LLM provider is selected automatically when
 * ANTHROPIC_API_KEY is absent):
 *
 *  - :3105  LLM_MOCK_FIXTURES=planning — deterministic scripted normalizer
 *           and profiler responses, paced by LLM_MOCK_DELAY_MS so the
 *           staged progress UI is actually observable.
 *  - :3106  no fixtures — the default mock returns schema-invalid output,
 *           which exercises the genuine analysis-failure + retry UX.
 *
 * Both share the local dev database; e2e/seed-e2e-user.ts provisions the
 * known login. APP_URL is set per server so server-side self-calls target
 * the right port (the .env.local APP_URL points elsewhere).
 */

const DB_URL = process.env.DATABASE_URL ?? "postgresql://cba:cba@localhost:5432/cba?schema=public";

const sharedEnv = {
  DATABASE_URL: DB_URL,
  ANTHROPIC_API_KEY: "",
  INTEGRATION_CREDENTIALS_KEY: "e2e-only-key-with-enough-length",
};

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  /**
   * 90s was not enough on a cold dev compile. The first test through a route
   * pays for compiling it, and the result page is large; after this pass's
   * restructuring the first `createStructuredAnalysis` compiles both the
   * composer and the analysis route before it can navigate, and exceeded the
   * budget while the product was working correctly.
   *
   * The previous pass hit the same wall from the other side and fixed the
   * `load`-event half of it (a Next dev page holds the HMR socket open, so
   * `load` may never fire — `auth.setup.ts` and now every `waitForURL` in
   * `helpers.ts` wait for `domcontentloaded` instead). This is the remaining
   * half: compilation time, not event semantics. Raised rather than worked
   * around, because a timeout that fires on a healthy product teaches nothing
   * and costs a whole serial run.
   */
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
      use: { baseURL: "http://localhost:3105" },
    },
    {
      name: "structured",
      testMatch: /structured-.*\.spec\.ts/,
      dependencies: ["setup"],
      use: {
        baseURL: "http://localhost:3105",
        storageState: "e2e/.auth/user.json",
      },
    },
    {
      name: "llm-fixture",
      testMatch: /llm-(progress|pass2)\.spec\.ts/,
      dependencies: ["setup"],
      use: {
        baseURL: "http://localhost:3105",
        storageState: "e2e/.auth/user.json",
      },
    },
    {
      name: "llm-error",
      testMatch: /llm-error\.spec\.ts/,
      dependencies: ["setup"],
      use: {
        baseURL: "http://localhost:3106",
        storageState: "e2e/.auth/user.json",
      },
    },
  ],
  webServer: [
    {
      command: "pnpm exec next dev -p 3105",
      url: "http://localhost:3105/login",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        ...sharedEnv,
        PORT: "3105",
        APP_URL: "http://localhost:3105",
        NEXT_DIST_DIR: ".next-e2e-fixture",
        LLM_MOCK_FIXTURES: "planning",
        // Long enough that the staged progress UI is reliably observable
        // before the ~4-call fixture pipeline finishes.
        LLM_MOCK_DELAY_MS: "2500",
      },
    },
    {
      command: "pnpm exec next dev -p 3106",
      url: "http://localhost:3106/login",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        ...sharedEnv,
        PORT: "3106",
        APP_URL: "http://localhost:3106",
        NEXT_DIST_DIR: ".next-e2e-error",
      },
    },
  ],
});
