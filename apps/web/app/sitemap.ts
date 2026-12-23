import type { MetadataRoute } from "next";

/** Sitemap: the 5 core public routes plus the Guides section (added
 *  2026-12-23 when the Freefall guide moved from the unlinked /freefall
 *  orphan to /guides/freefall — footer-linked and meant to be found).
 *  /freefall itself is NOT listed: it 308-redirects to /guides/freefall.
 *  All URLs use the www host the site actually serves on. */
const SITE = "https://www.revealFutureToday.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/sandbox`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE}/can-i-run-it`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE}/news`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE}/population`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE}/guides`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE}/guides/freefall`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];
}
