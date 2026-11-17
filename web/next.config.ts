import path from "node:path";
import type { NextConfig } from "next";

const repoRoot = path.join(__dirname, "..");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The question bank lives outside web/ (../questions, checked against ../schema).
  // Trace from the repository root and include exactly those folders, so a
  // deployment has them if a cached page is ever regenerated on the server.
  outputFileTracingRoot: repoRoot,
  outputFileTracingIncludes: {
    "/*": ["../questions/*.md", "../schema/*.json"],
  },
};

export default nextConfig;
