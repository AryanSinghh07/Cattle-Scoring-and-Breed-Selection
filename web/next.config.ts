import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // AVIF is much smaller than WebP for photos; browsers without it get WebP (#80).
  images: { formats: ["image/avif", "image/webp"] },
  turbopack: {
    // The v1 site (with its own lock file and PostCSS config) lives in the parent
    // folder; keep this app self-contained.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
