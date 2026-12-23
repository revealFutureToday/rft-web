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

function linkDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * Readability pass row: three zones on desktop — left index (category dot +
 * label, source · time), centre reading column (headline + description),
 * right zone (external-link arrow; cross-link pills are positioned into it
 * from the sibling .news-pills block). On mobile the zones collapse to a
 * compact meta line (rendered separately, .news-mmeta) above the headline.
 * Paper-source rows carry a subtle PAPER tag so readers shift mode.
 * Snippets arrive pre-sanitized from the ingest layer (lib/news.ts).
 */
function NewsRow({ item, now }: { item: NewsItem; now: number }) {
  const snippet = item.snippet ?? "";
  const hasDesc = snippet.length > 0;
  const domain = hasDesc ? "" : linkDomain(item.url);
  const isPaper = item.category === "Papers";
  const cat = item.category.toLowerCase();
  const when = new Date(item.publishedAt);
  const age = compactTime(item.publishedAt, now);
  return (
    <a
      className={`news-row${isPaper ? " news-row-paper" : ""}`}
      href={item.url}
      target="_blank"
      rel="noopener"
    >
      <span className="news-mmeta" aria-hidden="true">
        <span className="news-mmeta-left">
          <span className={`news-catdot news-catdot-${cat}`} />
          <span className="news-mmeta-cat">{item.category}</span>
          <span className="news-mmeta-sep">·</span>
          <span className="news-mmeta-source">{item.source}</span>
          {isPaper ? <span className="news-papertag">Paper</span> : null}
        </span>
        <span className="news-age">{age}</span>
      </span>
      <span className="news-zone-meta">
        <span className="news-catline">
          <span className={`news-catdot news-catdot-${cat}`} aria-hidden="true" />
          <span className="news-catlabel">{item.category}</span>
          {isPaper ? <span className="news-papertag">Paper</span> : null}
        </span>
        <span className="news-srcline">
          <span className="news-source-name">
            {item.source}
            {domain ? <span className="news-domain"> · {domain}</span> : null}
          </span>
          <span className="news-srsep" aria-hidden="true">
            ·
          </span>
          <time className="news-age" dateTime={when.toISOString()} title={when.toLocaleString("en-US")}>
            {age}
          </time>
        </span>
      </span>
      <span className="news-zone-main">
        <span className="news-title">{item.title}</span>
        {hasDesc ? <span className="news-snippet">{snippet}</span> : null}
      </span>
      <span className="news-zone-side">
        <span className="news-arrow" aria-hidden="true">
          ↗
        </span>
      </span>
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

type BandLabel = "TODAY" | "YESTERDAY" | "EARLIER THIS WEEK";
const BAND_ORDER: BandLabel[] = ["TODAY", "YESTERDAY", "EARLIER THIS WEEK"];

/** Local-calendar-day banding for the /news river (readability pass). */
function bandFor(publishedAt: number, nowMs: number): BandLabel {
  const startOfDay = (t: number) => {
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };
  const days = Math.round((startOfDay(nowMs) - startOfDay(publishedAt)) / 86_400_000);
  if (days <= 0) return "TODAY";
  if (days === 1) return "YESTERDAY";
  return "EARLIER THIS WEEK";
}

type Entry =
  | { kind: "band"; label: BandLabel }
  | { kind: "item"; item: NewsItem; storyIdx: number };

export function NewsFeed({
  items,
  limit = 7,
  showFilters = true,
  card = false,
  timeBands = false,
}: {
  items: NewsItem[];
  limit?: number;
  showFilters?: boolean;
  /** Landing-page card mode: spec header (live dot, filter row) + mobile foot bar. */
  card?: boolean;
  /** /news only: group the river under TODAY / YESTERDAY / EARLIER THIS WEEK bars. */
  timeBands?: boolean;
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

  // Render sequence: with time bands, stories keep their balanced order
  // inside each band; band bars are markers, never story rows (sponsored
  // interstitial counting below uses storyIdx only).
  const entries = useMemo<Entry[]>(() => {
    if (!timeBands) return visible.map((item, i) => ({ kind: "item", item, storyIdx: i }));
    const buckets = new Map<BandLabel, NewsItem[]>(BAND_ORDER.map((b) => [b, []]));
    for (const item of visible) buckets.get(bandFor(item.publishedAt, now))?.push(item);
    const out: Entry[] = [];
    let story = 0;
    for (const label of BAND_ORDER) {
      const bucket = buckets.get(label) ?? [];
      if (bucket.length === 0) continue;
      out.push({ kind: "band", label });
      for (const item of bucket) out.push({ kind: "item", item, storyIdx: story++ });
    }
    return out;
  }, [visible, timeBands, now]);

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
          {entries.map((entry) => {
            if (entry.kind === "band") {
              return (
                <li key={`band-${entry.label}`} className="news-band">
                  <span className="news-band-bar">{entry.label}</span>
                </li>
              );
            }
            const { item, storyIdx } = entry;
            // Sponsored interstitial (Warm Ember card, never a news row):
            // homepage card after row 3; full feed after rows 3, 13, 23
            // (capped at 3). Only between rows, never after the last one.
            const after = storyIdx + 1;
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
                    <SponsorFeedCard placement={card ? "feed-home" : "feed-news"} />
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
