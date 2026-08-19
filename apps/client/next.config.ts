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
  // NEXT_DIST_DIR lets CONCURRENT dev servers (browser-test servers, a
  // second verification instance) isolate too — two `next dev` processes
  // sharing one distDir clobber each other's compiled routes (verified:
  // ENOENT on route.js → bare 404/500 on an already-working endpoint).
  distDir:
    process.env.NEXT_DIST_DIR ??
    (process.env.NODE_ENV === "production" ? ".next-build" : ".next"),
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
  // Baseline security headers on every response. The CSP intentionally sets
  // only frame-ancestors/base-uri/object-src (no default-src/script-src) so it
  // hardens clickjacking and base-tag/plugin abuse without risking Next's
  // inline bootstrap scripts. A nonce-based script-src CSP is a follow-up.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // strict-origin-when-cross-origin sends only the origin (never the
          // path/query) cross-site, so ?token= on /reset-password is not
          // leaked to third-party resources.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
