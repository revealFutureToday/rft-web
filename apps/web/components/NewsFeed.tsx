"use client";

import { useEffect, useMemo, useState } from "react";
import { relativeTime, type NewsCategory, type NewsItem } from "../lib/news";

const FILTERS: ("All" | NewsCategory)[] = ["All", "Labs", "Papers", "HN"];

export function NewsFeed({
  items,
  limit = 7,
  showFilters = true,
}: {
  items: NewsItem[];
  limit?: number;
  showFilters?: boolean;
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

  if (items.length === 0) {
    return (
      <div className="news-empty">
        <p>The AI news feed is temporarily unavailable — the sources did not respond on the last sync.</p>
        <p className="news-empty-sub">This page refreshes automatically every ~15 minutes. Please check back shortly.</p>
      </div>
    );
  }

  return (
    <div>
      {showFilters && (
        <div className="news-filters" role="tablist" aria-label="Filter news by source type">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={`news-filter-pill${filter === f ? " is-active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      )}
      <ul className="news-list">
        {visible.map((item) => (
          <li key={item.url}>
            <a className="news-row" href={item.url} target="_blank" rel="noopener">
              <span className={`news-source news-source-${item.category.toLowerCase()}`}>{item.source}</span>
              <span className="news-main">
                <span className="news-title">{item.title}</span>
                {item.snippet ? <span className="news-snippet">{item.snippet}</span> : null}
              </span>
              <span className="news-age">{relativeTime(item.publishedAt, now)}</span>
              <span className="news-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="news-empty-sub">No items in this category in the current sync.</p>}
    </div>
  );
}
