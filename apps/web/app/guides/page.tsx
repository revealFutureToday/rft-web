import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "../../components/SiteFooter";

export const metadata: Metadata = {
  title: "Guides · Reveal Future Today",
  description:
    "Technical companions to Reveal Future Today videos — install guides and reference material you can copy, paste and keep.",
  alternates: { canonical: "/guides" },
  openGraph: {
    type: "website",
    siteName: "Reveal Future Today",
    url: "/guides",
    title: "Guides · Reveal Future Today",
    description:
      "Technical companions to Reveal Future Today videos — install guides and reference material you can copy, paste and keep.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Guides · Reveal Future Today",
    description:
      "Technical companions to Reveal Future Today videos — install guides and reference material you can copy, paste and keep.",
  },
};

export default function GuidesPage() {
  return (
    <div className="app">
      <main className="guide guides-page" id="main-content">
        <p className="guide-kicker">REFERENCE · COPY-PASTEABLE · EVERGREEN</p>
        <h1 className="guide-title">Guides</h1>
        <p className="guide-lede">Technical companions to Reveal Future Today videos.</p>

        <table className="guides-table">
          <thead>
            <tr>
              <th scope="col">Guide</th>
              <th scope="col">Type</th>
              <th scope="col">Updated</th>
              <th scope="col">Video</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <Link href="/guides/freefall">Freefall Install Guide</Link>
              </td>
              <td>Install Guide</td>
              <td>Dec 2026</td>
              <td>
                <a href="https://www.youtube.com/@revealFutureToday" target="_blank" rel="noopener">
                  Channel ↗
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </main>

      <SiteFooter />
    </div>
  );
}
