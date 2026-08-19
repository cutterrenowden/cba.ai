import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Local production builds write to `.next-build` so `next build` cannot
  // corrupt a running `next dev` server's `.next` cache (that collision
  // took non-warm routes down with "Cannot find module './NNN.js'").
  // On Vercel always use `.next`: the platform looks for
  // `.next/routes-manifest.json` and does not reliably honor a
  // NODE_ENV-conditional distDir after a custom monorepo buildCommand.
  distDir:
    process.env.VERCEL === "1"
      ? ".next"
      : process.env.NODE_ENV === "production"
        ? ".next-build"
        : ".next",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  async redirects() {
    return [
      {
        source: "/use-cases",
        destination: "/product",
        permanent: true,
      },
    ];
  },
  // Baseline security headers. CSP sets only frame-ancestors/base-uri/
  // object-src so it does not block the reCAPTCHA script/frame (which are
  // governed by script-src/frame-src, left unset here).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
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
