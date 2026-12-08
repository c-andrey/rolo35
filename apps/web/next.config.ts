import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // imagem Docker enxuta (server.js + node_modules mínimos)
  output: "standalone",
  outputFileTracingRoot: new URL("../../", import.meta.url).pathname,
  transpilePackages: ["@claquete/shared"],
  serverExternalPackages: ["postgres"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org" }],
  },
  poweredByHeader: false,
  turbopack: {
    root: new URL("../../", import.meta.url).pathname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
