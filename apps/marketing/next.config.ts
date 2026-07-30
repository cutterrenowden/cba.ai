import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Production builds write to their own directory so `next build` can
  // never corrupt a running `next dev` server's .next cache. That exact
  // collision took every non-warm route down with "Cannot find module
  // './NNN.js'" (webpack-runtime chunk map replaced under the dev server)
  // and was reported as a release blocker. `next start` and Vercel both
  // read distDir from this config.
  distDir: process.env.NODE_ENV === "production" ? ".next-build" : ".next",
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
};

export default nextConfig;
