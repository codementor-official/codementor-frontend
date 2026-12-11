import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workspace packages ship raw TypeScript from src/index.ts.
  transpilePackages: [
    "@codementor/ui",
    "@codementor/editor",
  ],
  images: {
    remotePatterns: [
      // Workspace covers are persisted in the configured S3 bucket. Bucket names vary
      // per environment, so allow AWS image hosts without coupling UI code to one bucket.
      { protocol: "https", hostname: "**.amazonaws.com" },
    ],
    // 90 is for the landing page's product screenshots, where UI text must stay crisp.
    qualities: [75, 90],
  },
};

export default nextConfig;
