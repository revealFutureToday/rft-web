import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "../components/SiteNav";
import { SiteFooter } from "../components/SiteFooter";
import { ShareRedirect } from "../components/ShareRedirect";
import { PopulationStrip, PopulationCard } from "../components/PopulationClock";
import { NewsFeed } from "../components/NewsFeed";
import { SandboxPreview } from "../components/SandboxPreview";
import { getNewsFeed, relativeTime } from "../lib/news";

export const revalidate = 900;

export const metadata: Metadata = {
  title: "Reveal Future Today — the future, shown in numbers",
  description:
    "Live global counters, a 15-minute AI news feed, a curve-fitting trend sandbox, and open-source install guides. The future, shown in numbers.",
};

export default async function LandingPage() {
  const { items, fetchedAt } = await getNewsFeed(60);
  const latest = items[0];

  return (
    <div className="app">
      <ShareRedirect />
      <SiteNav />
      <header className="hero">
        <div className="hero-left">
          <span className="hero-eyebrow">
            <span className="sitenav-dot sitenav-dot-green" aria-hidden="true" />
            LIVE TELEMETRY &amp; UTILITY SUITE
          </span>
          <h1 className="hero-title">The future, shown in numbers.</h1>
          <p className="hero-sub">
            Live global counters, 15-minute AI research feeds, and a curve-fitting sandbox — free tools that put
            the numbers on the table.
          </p>
        </div>
        <div className="pulse-panel">
          <PopulationStrip />
          <div className="pulse-divider" />
          {latest ? (
            <a className="pulse-strip" href={latest.url} target="_blank" rel="noopener">
              <span className="pulse-meta">
                <span>LATEST AI SIGNAL</span>
                <span className="pulse-meta-right pulse-meta-cyan">
                  UPDATED {relativeTime(latest.publishedAt, fetchedAt)}
                </span>
              </span>
              <span className="pulse-headline-row">
                <span className="pulse-headline">{latest.title}</span>
                <span className="pulse-source-pill">{latest.source}</span>
                <span className="pulse-arrow" aria-hidden="true">
                  ↗
                </span>
              </span>
            </a>
          ) : (
            <div className="pulse-strip">
              <span className="pulse-meta">
                <span>LATEST AI SIGNAL</span>
              </span>
              <span className="pulse-headline-row">
                <span className="pulse-headline">Feed temporarily unavailable — retrying on the next 15-minute sync.</span>
              </span>
            </div>
          )}
        </div>
      </header>

      <main className="landing-main">
        <div className="tele-row">
          <section className="tele-card" id="ai-news-card" aria-label="Live AI News">
            <div className="tele-card-head">
              <h2 className="tele-card-title">
                Live AI News <span className="sync-note">SYNC ~15M</span>
              </h2>
              <Link href="/news" className="tele-card-link">
                Full Feed →
              </Link>
            </div>
            <NewsFeed items={items} limit={7} />
          </section>
          <PopulationCard />
        </div>

        <SandboxPreview />
      </main>

      <SiteFooter />
    </div>
  );
}
