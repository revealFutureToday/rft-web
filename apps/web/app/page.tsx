import type { Metadata } from "next";
import { fitAll, formatCompact, type FitResult, type ModelId } from "@rft/trend-math";
import { SiteNav } from "../components/SiteNav";
import { FeaturedBadge } from "../components/FeaturedBadge";
import { SiteFooter } from "../components/SiteFooter";
import { ShareRedirect } from "../components/ShareRedirect";
import { PopulationCard } from "../components/PopulationClock";
import { PulseSwitcher, type PulseForecast } from "../components/PulseSwitcher";
import { NewsFeed } from "../components/NewsFeed";
import { SandboxPreview } from "../components/SandboxPreview";
import { CanIRunItPreview } from "../components/CanIRunItPreview";
import { SponsorStrip } from "../components/PartnerDispatch";
import { getNewsFeed } from "../lib/news";
import { getDataset } from "../lib/datasets";

export const revalidate = 900;

export const metadata: Metadata = {
  title: "Reveal Future Today — the future, shown in numbers",
  description:
    "Live global counters, a 15-minute AI news feed, a curve-fitting trend sandbox, and open-source install guides. The future, shown in numbers.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Reveal Future Today",
    url: "/",
    title: "Reveal Future Today — the future, shown in numbers",
    description:
      "Live global counters, a 15-minute AI news feed, a curve-fitting trend sandbox, and open-source install guides. The future, shown in numbers.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Reveal Future Today — the future, shown in numbers",
    description:
      "Live global counters, a 15-minute AI news feed, a curve-fitting trend sandbox, and open-source install guides. The future, shown in numbers.",
  },
};

const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Reveal Future Today",
  url: "https://www.revealFutureToday.com/",
};

const MODEL_LABEL: Record<ModelId, string> = {
  linear: "LINEAR",
  exponential: "EXPONENTIAL",
  logistic: "S-CURVE",
  power: "POWER LAW",
};

/** Headline projection for the masthead FORECAST channel: best fit of the
 *  solar dataset at 2030 — the same maths the Sandbox preview runs. */
function solarForecast(): PulseForecast {
  const ds = getDataset("solar")!;
  const fits = fitAll(ds.points);
  const ok = (Object.values(fits) as { ok: boolean }[]).filter((f) => f.ok) as FitResult[];
  const best = ok.reduce((a, b) => (b.r2 > a.r2 ? b : a));
  const year = 2030;
  const value = best.predict(year);
  const last = ds.points[ds.points.length - 1];
  return {
    year,
    modelLabel: MODEL_LABEL[best.model],
    valueText: formatCompact(value),
    unit: ds.unit,
    multipleText: (value / last.y).toFixed(1),
    r2Text: best.r2.toFixed(3),
    datasetName: ds.name,
  };
}

export default async function LandingPage() {
  const { items, fetchedAt } = await getNewsFeed(60);
  const latest = items[0];
  const forecast = solarForecast();

  return (
    <div className="app">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
      />
      <ShareRedirect />
      <SiteNav />
      <FeaturedBadge />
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
      </header>

      <main className="landing-main">
        <PulseSwitcher
          latest={
            latest
              ? { title: latest.title, url: latest.url, source: latest.source, publishedAt: latest.publishedAt }
              : null
          }
          fetchedAt={fetchedAt}
          forecast={forecast}
        />

        <SponsorStrip />

        <div className="workbench">
          <SandboxPreview />
          <CanIRunItPreview />
        </div>

        <section className="tele-card tele-card-news" id="ai-news-card" aria-label="Live AI News">
          <NewsFeed items={items} limit={7} card fetchedAt={fetchedAt} />
        </section>

        <PopulationCard />
      </main>

      <SiteFooter />
    </div>
  );
}
