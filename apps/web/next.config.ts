import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@rft/trend-math", "@rft/ui"],
  reactStrictMode: true,
  poweredByHeader: false,
  // Don't generate AGENTS.md / upgrade notes into the workspace on `next dev`.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
