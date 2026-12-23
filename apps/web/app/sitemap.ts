import type { MetadataRoute } from "next";

/** SEO foundation pack (2026-12-23): exactly the 5 core public routes.
 *  /freefall is deliberately excluded — it is an unlinked page reached
 *  only from a video description (owner's standing intent). All URLs use
 *  the www host the site actually serves on. */
const SITE = "https://www.revealFutureToday.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/sandbox`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE}/can-i-run-it`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE}/news`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE}/population`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
  ];
}
