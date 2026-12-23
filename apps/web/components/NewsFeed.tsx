"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { type NewsCategory, type NewsItem } from "../lib/news";
import { AD_SLOT } from "../lib/ad-slot";
import { SponsorFeedCard } from "./PartnerDispatch";

const FILTERS: ("All" | NewsCategory)[] = ["All", "Labs", "Papers", "HN"];

/** Gemini card spec §5: compact relative time — <1m, 4m, 2h, 1d; >= 7d falls back to a date. */
function compactTime(publishedAt: number, nowMs: number): string {
  const diff = Math.max(0, nowMs - publishedAt);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "<1m";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Strip the arXiv feed preamble ("arXiv:<id> Announce Type: new Abstract:") from snippets. */
function cleanSnippet(raw: string): string {
  return raw
    .replace(/^arXiv:\S+\s*/i, "")
    .replace(/^Announce Type:\s*\w+\s*/i, "")
    .replace(/^Abstract:\s*/i, "")
    .trim();
}

function linkDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function NewsRow({ item, now }: { item: NewsItem; now: number }) {
  const snippet = item.snippet ? cleanSnippet(item.snippet) : "";
  const hasDesc = snippet.length > 0;
  const domain = hasDesc ? "" : linkDomain(item.url);
  const when = new Date(item.publishedAt);
  return (
    <a
      className={`news-row${hasDesc ? "" : " news-row-nodesc"}`}
      href={item.url}
      target="_blank"
      rel="noopener"
    >
      <span className="news-meta">
        <span className={`news-cat news-cat-${item.category.toLowerCase()}`}>{item.category}</span>
        <span className="news-source-name">
          {item.source}
          {domain ? <span className="news-domain"> · {domain}</span> : null}
        </span>
        <span className="news-meta-right">
          <time className="news-age" dateTime={when.toISOString()} title={when.toLocaleString("en-US")}>
            {compactTime(item.publishedAt, now)}
          </time>
          <span className="news-arrow" aria-hidden="true">
            ↗
          </span>
        </span>
      </span>
      <span className="news-title">{item.title}</span>
      {hasDesc ? <span className="news-snippet">{snippet}</span> : null}
    </a>
  );
}

/** Stage 3 cross-link pills — siblings of the row link, inside the same <li>. */
function NewsPills({ item }: { item: NewsItem }) {
  if (!item.modelSlug && !item.datasetId) return null;
  return (
    <span className="news-pills">
      {item.modelSlug && (
        <Link href={`/can-i-run-it?model=${item.modelSlug}`} className="news-pill news-pill-vram">
          Check VRAM →
        </Link>
      )}
      {item.datasetId && (
        <Link href={`/sandbox?dataset=${item.datasetId}`} className="news-pill news-pill-trend">
          See Trend →
        </Link>
      )}
    </span>
  );
}

export function NewsFeed({
  items,
  limit = 7,
  showFilters = true,
  card = false,
}: {
  items: NewsItem[];
  limit?: number;
  showFilters?: boolean;
  /** Landing-page card mode: spec header (live dot, filter row) + mobile foot bar. */
  card?: boolean;
  /** Accepted for call-site compatibility; sync state now lives in the footer freshness line. */
  fetchedAt?: number;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Command palette (Stage 4): a pending filter set from another page, and
  // live filter events while on the landing.
  useEffect(() => {
    try {
      const pending = window.sessionStorage.getItem("rft-pending-news-filter");
      if (pending && (FILTERS as readonly string[]).includes(pending)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFilter(pending as (typeof FILTERS)[number]);
        window.sessionStorage.removeItem("rft-pending-news-filter");
      }
    } catch {
      /* ignore */
    }
    const onEvt = (e: Event) => {
      const f = (e as CustomEvent<string>).detail;
      if ((FILTERS as readonly string[]).includes(f)) setFilter(f as (typeof FILTERS)[number]);
    };
    window.addEventListener("rft:news-filter", onEvt);
    return () => window.removeEventListener("rft:news-filter", onEvt);
  }, []);

  const visible = useMemo(() => {
    const filtered = filter === "All" ? items : items.filter((i) => i.category === filter);
    return filtered.slice(0, limit);
  }, [items, filter, limit]);

  const pills = showFilters ? (
    <div className="news-filters" role="tablist" aria-label="Filter news by source type">
      {FILTERS.map((f) => (
        <button
          key={f}
          type="button"
          role="tab"
          aria-selected={filter === f}
          className={`news-filter-pill news-filter-${f.toLowerCase()}${filter === f ? " is-active" : ""}`}
          onClick={() => setFilter(f)}
        >
          {f}
        </button>
      ))}
    </div>
  ) : null;

  const list =
    items.length === 0 ? (
      <div className="news-empty">
        <p>The AI news feed is temporarily unavailable — the sources did not respond on the last sync.</p>
        <p className="news-empty-sub">This page refreshes automatically every ~15 minutes. Please check back shortly.</p>
      </div>
    ) : (
      <>
        <ul className="news-list">
          {visible.map((item, idx) => {
            // Sponsored interstitial (Warm Ember card, never a news row):
            // homepage card after row 3; full feed after rows 3, 13, 23
            // (capped at 3). Only between rows, never after the last one.
            const after = idx + 1;
            const showAd =
              AD_SLOT.enabled &&
              visible.length > after &&
              (card ? after === 3 : after === 3 || after === 13 || after === 23);
            return (
              <Fragment key={item.url}>
                <li>
                  <NewsRow item={item} now={now} />
                  <NewsPills item={item} />
                </li>
                {showAd ? (
                  <li className="news-feed-ad">
                    <SponsorFeedCard />
                  </li>
                ) : null}
              </Fragment>
            );
          })}
        </ul>
        {visible.length === 0 && <p className="news-empty-sub">No items in this category in the current sync.</p>}
      </>
    );

  if (card) {
    return (
      <div className="newscard">
        <div className="newscard-head">
          <div className="newscard-head-row1">
            <div className="newscard-title-cluster">
              <span className="newscard-live-dot" aria-hidden="true" />
              <h2 className="newscard-title">Live AI News</h2>
              {/* Sync state moved to the global footer freshness line (Stage 3). */}
            </div>
            <Link href="/news" className="newscard-fullfeed">
              Full Feed{" "}
              <span className="newscard-fullfeed-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </div>
          <div className="newscard-head-row2">
            {pills}
            {/* Reserved slot for the buffered-refresh "N NEW" pill. The feed is
                ISR-only (no client polling yet), so the slot stays empty and
                the header never shifts when the pill lands. */}
            <div className="newscard-newslot" aria-hidden="true" />
          </div>
        </div>
        {list}
        <Link href="/news" className="newscard-footbar">
          View Full Feed →
        </Link>
      </div>
    );
  }

  return (
    <div>
      {pills}
      {list}
    </div>
  );
}
