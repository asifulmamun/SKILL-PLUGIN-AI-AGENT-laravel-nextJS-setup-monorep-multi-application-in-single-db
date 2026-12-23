import os from "node:os";
import type { NextConfig } from "next";

// LAN IPv4 addresses of this PC, so `next dev` accepts requests from
// http://<PC-IP>:3000 (phones/other PCs on the same network).
const lanHosts = Object.values(os.networkInterfaces())
  .flat()
  .filter((a): a is os.NetworkInterfaceInfo => !!a && a.family === "IPv4" && !a.internal)
  .map((a) => a.address);

const extraDevOrigins = (process.env.DEV_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// Frontend mode, chosen once at setup (ask the user; see nextjs-page-standard):
// - "export": static export. Plain HTML/JS on Cloudflare Pages or any static host, no Node server.
//   Data and per-record titles come from the API on the client. Cheapest and simplest.
// - "server": next build + next start (Node, PM2 on a VPS). Pages can fetch the API on the server
//   and use generateMetadata, so search engines see per-record titles. Needs a running Node process.
// Replaces the next.config.ts that create-next-app wrote: keep its Tailwind loader (below). In
// "export" mode do NOT keep cacheComponents / partialPrefetching: they fail with output "export".
const FRONTEND_MODE = "export" as "export" | "server";
const isExport = FRONTEND_MODE === "export";

const nextConfig: NextConfig = {
  ...(isExport
    ? { output: "export" as const, images: { unoptimized: true } }
    : { images: { formats: ["image/avif", "image/webp"] } }),
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  // Smaller bundles for icon/util libraries that export hundreds of modules.
  experimental: { agentUpgrade: false, optimizePackageImports: ["lucide-react", "date-fns", "lodash-es"] },
  allowedDevOrigins: [...lanHosts, ...extraDevOrigins],
  // Agent docs live only at the repo root (AGENTS.md). Stop `next dev` from
  // writing its own frontend/AGENTS.md.
  agentRules: false,
  // Tailwind 4 runs as a Turbopack CSS loader (this is what create-next-app writes).
  // Dropping this block builds without error but ships CSS with no Tailwind utilities.
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
