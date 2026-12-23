"use client";

import { useEffect, useRef, useState } from "react";
import { AD_SLOT } from "../lib/ad-slot";
import { track } from "../lib/track";

/**
 * Warm Ember sponsored placements (see lib/ad-slot.ts). Two variants share
 * the .partner-dispatch surface so the sponsor never reads as a site tool
 * card or a news row:
 *  - SponsorStrip: the above-fold rail strip on the homepage.
 *  - SponsorFeedCard: the in-feed interstitial (homepage news card, /news,
 *    /freefall). Slides in once via IntersectionObserver; the entrance is
 *    disabled under prefers-reduced-motion (CSS).
 * Both render nothing while the slot is disabled in the config.
 */

export function SponsorStrip() {
  if (!AD_SLOT.enabled) return null;
  const s = AD_SLOT.strip;
  return (
    <aside className="partner-dispatch partner-strip" aria-label="Sponsored">
      <span className="partner-logo partner-logo-strip" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={AD_SLOT.logoSrc} alt="" width={24} height={24} />
      </span>
      <span className="partner-badge">{AD_SLOT.label}</span>
      <span className="partner-strip-title">{s.title}</span>
      <span className="partner-strip-line">{s.line}</span>
      <span className="partner-strip-mobileline">{s.mobileLine}</span>
      <a
        className="partner-cta partner-strip-cta"
        href={AD_SLOT.href}
        target="_blank"
        rel="noopener sponsored"
        onClick={() => track("sponsor-cta-click", { placement: "strip" })}
      >
        <span className="partner-cta-full">{s.ctaText}</span>
        <span className="partner-cta-short">{s.mobileCtaText}</span>
      </a>
    </aside>
  );
}

export type SponsorPlacement = "feed-home" | "feed-news" | "freefall";

export function SponsorFeedCard({ placement = "feed-news" }: { placement?: SponsorPlacement }) {
  const ref = useRef<HTMLElement | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      // No observer support: show the card rather than leaving it hidden.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEntered(true);
      return;
    }
    const ob = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setEntered(true);
            ob.disconnect();
          }
        }
      },
      { threshold: 0.25 },
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);

  if (!AD_SLOT.enabled) return null;
  const f = AD_SLOT.feed;
  return (
    <aside
      ref={ref}
      className={`partner-dispatch partner-feed${entered ? " is-in" : ""}`}
      aria-label="Sponsored"
    >
      <span className="partner-logo partner-logo-feed" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={AD_SLOT.logoSrc} alt="" width={32} height={32} />
      </span>
      <div className="partner-feed-body">
        <span className="partner-badge">{AD_SLOT.label}</span>
        <p className="partner-feed-headline">{f.headline}</p>
        <p className="partner-feed-line">{f.line}</p>
        <div className="partner-feed-actions">
          <a
            className="partner-cta"
            href={AD_SLOT.href}
            target="_blank"
            rel="noopener sponsored"
            onClick={() => track("sponsor-cta-click", { placement })}
          >
            {f.ctaText}
          </a>
          <span className="partner-domain">{AD_SLOT.domain} ↗</span>
        </div>
      </div>
    </aside>
  );
}
