"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { type NewsCategory, type NewsItem } from "../lib/news";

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

function SyncIndicator({ fetchedAt, now }: { fetchedAt: number; now: number }) {
  const age = Math.max(0, now - fetchedAt);
  const mins = Math.floor(age / 60_000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  const rel = mins < 1 ? "<1M" : mins < 60 ? `${mins}M` : hrs < 24 ? `${hrs}H` : `${days}D`;
  const relShort = mins < 1 ? "<1m" : mins < 60 ? `${mins}m` : hrs < 24 ? `${hrs}h` : `${days}d`;
  const stale = age > 20 * 60_000;
  return (
    <span className={`newscard-sync${stale ? " is-stale" : ""}`}>
      <span className="newscard-sync-full">{stale ? `STALE ${rel}` : `SYNCED ${rel} AGO`}</span>
      <span className="newscard-sync-short">{stale ? `stale ${relShort}` : `${relShort} ago`}</span>
    </span>
  );
}

export function NewsFeed({
  items,
  limit = 7,
  showFilters = true,
  card = false,
  fetchedAt,
}: {
  items: NewsItem[];
  limit?: number;
  showFilters?: boolean;
  /** Landing-page card mode: spec header (live dot, sync state, filter row) + mobile foot bar. */
  card?: boolean;
  /** Server fetch time (epoch ms) driving the header sync indicator in card mode. */
  fetchedAt?: number;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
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
          {visible.map((item) => (
            <li key={item.url}>
              <NewsRow item={item} now={now} />
            </li>
          ))}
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
              <span className="newscard-vdivider" aria-hidden="true" />
              {fetchedAt ? <SyncIndicator fetchedAt={fetchedAt} now={now} /> : null}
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
