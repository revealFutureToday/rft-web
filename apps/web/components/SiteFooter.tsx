import { getNewsFeed } from "../lib/news";
import { FreshnessLine } from "./FreshnessLine";
import { Colophon } from "./Colophon";

export async function SiteFooter() {
  // The freshness line needs the news sync time; the fetch layer caches the
  // underlying source fetches (revalidate 900), so this is a cheap read.
  // It is preserved from the previous footer and rides in the colophon's
  // Band 2, under the copyright / YouTube bar.
  let fetchedAt: number | null = null;
  try {
    fetchedAt = (await getNewsFeed(1)).fetchedAt;
  } catch {
    fetchedAt = null;
  }
  return (
    <Colophon freshness={fetchedAt !== null ? <FreshnessLine fetchedAt={fetchedAt} /> : null} />
  );
}
