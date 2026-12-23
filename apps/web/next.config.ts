import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@rft/trend-math", "@rft/ui"],
  reactStrictMode: true,
  poweredByHeader: false,
  // Don't generate AGENTS.md / upgrade notes into the workspace on `next dev`.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The Freefall guide moved from the unlinked /freefall orphan into the
  // Guides section (2026-12-23). permanent: true = 308, so any copy of the
  // old URL (testing, drafts, early shares) lands on the guide's new home.
  async redirects() {
    return [{ source: "/freefall", destination: "/guides/freefall", permanent: true }];
  },
};

export default nextConfig;
