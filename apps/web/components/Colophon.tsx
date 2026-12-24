"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Telemetry Colophon — the site footer (2026-12-24, Gemini Neon spec #1,
 * FOOTER-GEMINI-NEON.md). Two bands on --bg-surface: Band 1 is an identity
 * & directory grid (brand lockup + tagline + mono microline, TOOLS and
 * INDEX columns); Band 2 is a mono colophon bar (copyright left, YouTube
 * text link right). No glow, no status dot, no card boxes — accent colour
 * appears only in the logo mark's static geometry.
 *
 * Rendered by SiteFooter (which passes the live news freshness line into
 * Band 2) and by Footer (Sandbox shell + Freefall guide, no freshness).
 */
const TOOLS = [
  { href: "/sandbox", label: "Sandbox" },
  { href: "/news", label: "AI News" },
  { href: "/can-i-run-it", label: "Can I Run It?" },
] as const;

const INDEX_LINKS = [
  { href: "/population", label: "Population" },
  { href: "/guides", label: "Guides" },
] as const;

type FooterLink = { href: string; label: string };

export function Colophon({ freshness }: { freshness?: ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href || (href === "/guides" && pathname.startsWith("/guides/"));

  const renderLinks = (links: readonly FooterLink[]) => (
    <ul className="colophon-links">
      {links.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className={isActive(l.href) ? "is-active" : undefined}
            aria-current={isActive(l.href) ? "page" : undefined}
          >
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <footer className="colophon">
      <div className="colophon-inner">
        <div className="colophon-band1">
          <div className="colophon-brand">
            <Link href="/" className="colophon-lockup" aria-label="revealFutureToday home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-mark.svg" alt="" width={20} height={20} aria-hidden="true" />
              <span className="colophon-wordmark">revealFutureToday</span>
            </Link>
            <p className="colophon-tagline">The future, shown in numbers</p>
            <p className="colophon-microline">Client-side models · Public data feeds</p>
          </div>
          <nav className="colophon-col" aria-label="Tools">
            <h2 className="colophon-colhead">Tools</h2>
            {renderLinks(TOOLS)}
          </nav>
          <nav className="colophon-col" aria-label="Index">
            <h2 className="colophon-colhead">Index</h2>
            {renderLinks(INDEX_LINKS)}
          </nav>
        </div>
        <div className="colophon-band2">
          <div className="colophon-bar">
            <span className="colophon-copy">© 2026 revealFutureToday.com</span>
            <a
              className="colophon-yt"
              href="https://www.youtube.com/@revealFutureToday"
              target="_blank"
              rel="noopener noreferrer"
            >
              YouTube · @revealFutureToday{" "}
              <span className="colophon-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
          </div>
          {freshness}
        </div>
      </div>
    </footer>
  );
}
