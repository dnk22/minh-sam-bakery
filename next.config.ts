import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  allowedDevOrigins: ['192.154.19.102'],
  turbopack: {
    rules: {
      // Tailwind is authored only in the app-level global stylesheet. Running
      // its loader over `*.module.css` changes the resource to `.css.css`, so
      // Turbopack no longer recognizes CSS Modules and exports an empty object.
      "*.css": {
        condition: {
          all: [
            { not: { path: /\.module\.css$/ } },
            { content: /@import\s+["']tailwindcss["']/ },
          ],
        },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default function config(phase: string): NextConfig {
  const upstream = process.env.DEV_BACKEND_ORIGIN?.trim();
  if (phase !== PHASE_DEVELOPMENT_SERVER || !upstream) return nextConfig;

  const backend = new URL(upstream);
  if (!["http:", "https:"].includes(backend.protocol) || backend.username || backend.password ||
      backend.pathname !== "/" || backend.search || backend.hash) {
    throw new Error("DEV_BACKEND_ORIGIN must be an HTTP(S) origin.");
  }

  return {
    ...nextConfig,
    output: undefined,
    // API requests use exact paths and reject redirects in the browser transport.
    skipTrailingSlashRedirect: true,
    async rewrites() {
      return [
        { source: "/api/v1/:path*", destination: `${backend.origin}/api/v1/:path*` },
        { source: "/uploads/:path*", destination: `${backend.origin}/uploads/:path*` },
      ];
    },
  };
}
