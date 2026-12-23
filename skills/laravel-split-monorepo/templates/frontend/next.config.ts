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

// Static export: the site is plain HTML/JS served from any static host/CDN.
// Replaces the next.config.ts that create-next-app wrote: keep its Tailwind loader (below) and
// do NOT keep cacheComponents / partialPrefetching: they fail with output "export".
// All data is fetched client-side from the Laravel API (app/).
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  allowedDevOrigins: [...lanHosts, ...extraDevOrigins],
  // Agent docs live only at the repo root (AGENTS.md). Stop `next dev` from
  // writing its own frontend/AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Tailwind 4 runs as a Turbopack CSS loader (this is what create-next-app writes).
  // Dropping this block builds without error but ships CSS with no Tailwind utilities.
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
