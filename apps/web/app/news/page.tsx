import type { Metadata } from "next";
import { SiteNav } from "../../components/SiteNav";
import { SiteFooter } from "../../components/SiteFooter";
import { NewsFeed } from "../../components/NewsFeed";
import { getNews } from "../../lib/news";

export const revalidate = 900;

export const metadata: Metadata = {
  title: "Live AI News Feed — Lab Blogs, arXiv & Hacker News",
  description:
    "Real-time AI news aggregated every 15 minutes from major AI labs, Hacker News, arXiv, and Hugging Face papers. No fluff—just primary sources and papers.",
  alternates: { canonical: "/news" },
  openGraph: {
    type: "website",
    siteName: "Reveal Future Today",
    url: "/news",
    title: "Live AI News Feed — Lab Blogs, arXiv & Hacker News",
    description:
      "Real-time AI news aggregated every 15 minutes from major AI labs, Hacker News, arXiv, and Hugging Face papers. No fluff—just primary sources and papers.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Live AI News Feed — Lab Blogs, arXiv & Hacker News",
    description:
      "Real-time AI news aggregated every 15 minutes from major AI labs, Hacker News, arXiv, and Hugging Face papers. No fluff—just primary sources and papers.",
  },
};

export default async function NewsPage() {
  const items = await getNews(60);
  return (
    <div className="app">
      <SiteNav />
      <main className="guide news-page">
        <p className="guide-kicker">LIVE · SYNC ~15 MIN · FREE SOURCES ONLY</p>
        <h1 className="guide-title">Live AI News</h1>
        <p className="guide-lede">
          AI headlines as they land — from the labs&rsquo; own blogs (OpenAI, DeepMind, Google AI, Hugging Face,
          Mistral), the day&rsquo;s research papers (arXiv, HF Daily Papers), and Hacker News. Headline, source
          and time only; every row links out to the original.
        </p>
        <NewsFeed items={items} limit={40} timeBands />
        <p className="guide-note news-footnote">
          Aggregated server-side every ~15 minutes from public RSS feeds, the Hacker News Algolia API, the arXiv
          RSS feeds and the Hugging Face Daily Papers API. No commercial news APIs, no API keys, no full article
          text republished.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
