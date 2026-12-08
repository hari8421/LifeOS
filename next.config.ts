import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a fully static site in ./out for Capacitor and Tauri.
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  reactStrictMode: true,
  // Keep build tracing inside this project even when a parent folder also has
  // a lockfile (a common source of noisy Next.js workspace warnings).
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
