import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: ["@cba/core", "@cba/ui"],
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
