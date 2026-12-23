import Link from "next/link";
import { getNewsFeed } from "../lib/news";
import { FreshnessLine } from "./FreshnessLine";

export async function SiteFooter() {
  // The freshness line needs the news sync time; the fetch layer caches the
  // underlying source fetches (revalidate 900), so this is a cheap read.
  let fetchedAt: number | null = null;
  try {
    fetchedAt = (await getNewsFeed(1)).fetchedAt;
  } catch {
    fetchedAt = null;
  }
  return (
    <footer className="sitefooter">
      <div className="sitefooter-inner">
        <div className="sitefooter-brand">
          <span className="sitefooter-name">Reveal Future Today</span>
          <span className="sitefooter-tag"> — the future, shown in numbers.</span>
        </div>
        <nav className="sitefooter-links" aria-label="Utilities">
          <Link href="/sandbox">Sandbox</Link>
          <Link href="/news">AI News</Link>
          <Link href="/can-i-run-it">Can I Run It?</Link>
          <Link href="/population">Population</Link>
          <Link href="/guides">Guides</Link>
        </nav>
        <a
          className="sitefooter-yt"
          href="https://youtube.com/@revealfuturetoday"
          target="_blank"
          rel="noopener"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"
            />
          </svg>
          YouTube · @revealfuturetoday ↗
        </a>
        {fetchedAt !== null && <FreshnessLine fetchedAt={fetchedAt} />}
      </div>
    </footer>
  );
}
