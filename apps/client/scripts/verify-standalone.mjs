// Verifies the production standalone bundle exists where the configured
// distDir puts it. The expected path is derived from next.config.ts itself,
// loaded under the same env `next build` uses (NODE_ENV=production,
// NEXT_STANDALONE=1), so this check cannot drift from the config. The CI
// step this replaces hardcoded `.next/standalone/...` and went stale when
// the distDir split moved production output to `.next-build`.
//
// Requires Node >= 22.18 (native type stripping to import next.config.ts);
// CI and the Dockerfile both run Node 22.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.NODE_ENV = "production";
process.env.NEXT_STANDALONE = "1";

const { default: nextConfig } = await import("../next.config.ts");

if (nextConfig.output !== "standalone") {
  console.error(
    "next.config.ts did not resolve to standalone output under NEXT_STANDALONE=1",
  );
  process.exit(1);
}

const clientDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = nextConfig.distDir ?? ".next";
// Standalone output mirrors the app's path relative to the tracing root
// (the repo root), so the server entry lands at <standalone>/apps/client/.
const relFromRoot = path.relative(nextConfig.outputFileTracingRoot, clientDir);
const serverEntry = path.join(
  clientDir,
  distDir,
  "standalone",
  relFromRoot,
  "server.js",
);

if (!existsSync(serverEntry)) {
  console.error(`Missing standalone server entry: ${serverEntry}`);
  process.exit(1);
}
console.log(`Standalone server entry present: ${serverEntry}`);
