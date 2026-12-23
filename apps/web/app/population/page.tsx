import type { Metadata } from "next";
import { SiteNav } from "../../components/SiteNav";
import { SiteFooter } from "../../components/SiteFooter";
import { PopulationFull } from "../../components/PopulationClock";

export const metadata: Metadata = {
  title: "World Population Counter — Live UN WPP 2024 Estimate",
  description:
    "Watch the live global population estimate modelled on official UN World Population Prospects 2024 data, including real-time growth and projections.",
  alternates: { canonical: "/population" },
  openGraph: {
    type: "website",
    siteName: "Reveal Future Today",
    url: "/population",
    title: "World Population Counter — Live UN WPP 2024 Estimate",
    description:
      "Watch the live global population estimate modelled on official UN World Population Prospects 2024 data, including real-time growth and projections.",
  },
  twitter: {
    card: "summary_large_image",
    title: "World Population Counter — Live UN WPP 2024 Estimate",
    description:
      "Watch the live global population estimate modelled on official UN World Population Prospects 2024 data, including real-time growth and projections.",
  },
};

const MILESTONES = [
  { value: "8 billion", when: "15 Nov 2022", note: "Passed — the UN's Day of Eight Billion." },
  { value: "8.33 billion", when: "Right now", note: "Where the counter stands today (modelled estimate)." },
  { value: "9 billion", when: "~May 2037", note: "UN WPP 2024 medium projection for the next billion." },
  { value: "~10.29 billion peak", when: "2080s", note: "Projected peak, after which the UN expects a slow decline." },
  { value: "~10.19 billion", when: "2100", note: "End-of-century projection, medium variant." },
];

export default function PopulationPage() {
  return (
    <div className="app">
      <SiteNav />
      <main className="guide pop-page">
        <p className="guide-kicker">LIVE · UN WPP 2024 MODEL</p>
        <h1 className="guide-title">World Population Clock</h1>
        <p className="guide-lede">
          How many people are alive right now? Nobody counts them one by one — this is the UN&rsquo;s best
          modelled estimate, carried forward second by second.
        </p>

        <PopulationFull />

        <section className="guide-sec">
          <h2>Milestones</h2>
          <div className="milestone-grid">
            {MILESTONES.map((m) => (
              <div key={m.value} className="milestone-card">
                <p className="milestone-value">{m.value}</p>
                <p className="milestone-when">{m.when}</p>
                <p className="milestone-note">{m.note}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="guide-sec">
          <h2>How this number is made</h2>
          <p>
            The UN Population Division publishes one projected total per year in World Population Prospects. This
            clock takes the two published 1-January anchors and interpolates linearly between them:
          </p>
          <ul>
            <li>
              <strong>1 January 2026:</strong> 8,266,245,291 people
            </li>
            <li>
              <strong>1 January 2027:</strong> 8,335,111,500 people
            </li>
            <li>
              <strong>2026 flows:</strong> 132,503,469 births (about 4.20 per second) against 63,637,314 deaths
              (about 2.02 per second) — a net gain of about 2.18 people per second, roughly 189,000 a day.
            </li>
          </ul>
          <p>
            The today and this-year counters spread those annual flows evenly across the seconds of the year and
            reset at 00:00 UTC. Outside 2026, the counter extrapolates at the 2026 net rate until the next UN
            revision publishes new anchors.
          </p>
          <p>
            <strong>Honest note:</strong> this is a modelled estimate, not a count. No global register records
            births and deaths in real time; the UN itself publishes annual figures, and every population clock —
            this one included — is arithmetic between those anchors, not observation.
          </p>
        </section>

        <section className="guide-sec guide-sources">
          <h2>Sources</h2>
          <ul>
            <li>UN DESA Population Division — World Population Prospects 2024, medium variant.</li>
            <li>Anchors and flows as published for 1 Jan 2026 / 1 Jan 2027 and calendar 2026.</li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
