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
    return [
      { source: "/freefall", destination: "/guides/freefall", permanent: true },
      // Vanity short links for the YouTube channel (added 2026-12-24).
      // permanent: false = 307, temporary on purpose: the targets can be
      // re-pointed later without browsers/CDNs having cached a permanent 308.
      {
        source: "/yt",
        destination:
          "https://www.revealFutureToday.com/?utm_source=youtube&utm_medium=profile&utm_campaign=channel_link",
        permanent: false,
      },
      {
        source: "/guide",
        destination:
          "https://www.revealFutureToday.com/guides/freefall?utm_source=youtube&utm_medium=description&utm_campaign=freefall_guide",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
