import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Self-contained server bundle for Docker/Railway deploys (Phase 3).
  // Gated behind NEXT_STANDALONE (set in the Dockerfile) because tracing the
  // pnpm store into .next/standalone requires symlink support that Windows
  // dev machines typically lack.
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  // Same split the marketing app uses: `next build` while a dev server is
  // running corrupts a shared .next (verified twice: login 500s with
  // "Cannot find module './NNN.js'"). Production builds get their own dir.
  distDir: process.env.NODE_ENV === "production" ? ".next-build" : ".next",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: [
    "@cba/api",
    "@cba/ai",
    "@cba/core",
    "@cba/db",
    "@cba/integrations",
    "@cba/pricing",
  ],
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
};

export default nextConfig;
