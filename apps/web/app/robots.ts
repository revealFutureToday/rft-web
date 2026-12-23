import type { MetadataRoute } from "next";

/** SEO foundation pack (2026-12-23): allow everything, point crawlers at
 *  the sitemap. The site serves on www — the apex 308-redirects to www —
 *  so all absolute SEO URLs use the www host. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://www.revealFutureToday.com/sitemap.xml",
  };
}
