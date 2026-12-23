"use client";

import { useRef, useState } from "react";
import { NET_PER_SEC, populationSnapshot } from "../lib/population";
import { relativeTime } from "../lib/news";
import { useNow } from "./PopulationClock";

const fmt = new Intl.NumberFormat("en-US");

export interface PulseLatest {
  title: string;
  url: string;
  source: string;
  publishedAt: number;
}

export interface PulseForecast {
  year: number;
  modelLabel: string;
  valueText: string;
  unit: string;
  multipleText: string;
  r2Text: string;
  datasetName: string;
}

type TabId = "population" | "ai" | "forecast";

const TABS: { id: TabId; label: string }[] = [
  { id: "population", label: "POPULATION" },
  { id: "ai", label: "AI SIGNAL" },
  { id: "forecast", label: "2030 FORECAST" },
];

function jumpTo(selector: string) {
  const el = document.querySelector(selector);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.classList.add("flash-target");
  window.setTimeout(() => el.classList.remove("flash-target"), 900);
}

/**
 * Desktop masthead telemetry switcher (redesign Band 1). One strip, three
 * channels; the matching full module lives below. Hidden below 1024px —
 * the stacked pulse panel serves small screens instead.
 */
export function PulseSwitcher({
  latest,
  fetchedAt,
  forecast,
}: {
  latest: PulseLatest | null;
  fetchedAt: number;
  forecast: PulseForecast;
}) {
  const [tab, setTab] = useState<TabId>("ai");
  const now = useNow();
  const s = populationSnapshot(now);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onTabKey = (e: React.KeyboardEvent, idx: number) => {
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (idx + 1) % TABS.length;
    if (e.key === "ArrowLeft") next = (idx - 1 + TABS.length) % TABS.length;
    if (next === null) return;
    e.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="pulse-switcher">
      <div className="ps-tabs" role="tablist" aria-label="Live telemetry channel">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`ps-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`ps-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className={`ps-tab${tab === t.id ? " is-active" : ""}`}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
          >
            {t.label}
          </button>
        ))}
        <span className="sitenav-dot sitenav-dot-green ps-dot" aria-hidden="true" />
      </div>

      {tab === "population" && (
        <div className="ps-body" role="tabpanel" id="ps-panel-population" aria-labelledby="ps-tab-population">
          <span className="pulse-meta">
            <span>WORLD POPULATION</span>
            <span className="pulse-meta-right">UN WPP 2024</span>
          </span>
          <span className="pulse-value-row">
            <span className="pulse-pop-value">{fmt.format(Math.floor(s.total))}</span>
            <span className="pulse-rate-badge">+{NET_PER_SEC.toFixed(2)}/s</span>
            <button type="button" className="ps-jump" aria-label="Jump to the population clock" onClick={() => jumpTo("#population-card")}>
              ↓
            </button>
          </span>
        </div>
      )}

      {tab === "ai" && (
        <div className="ps-body" role="tabpanel" id="ps-panel-ai" aria-labelledby="ps-tab-ai">
          {latest ? (
            <a className="ps-strip-link" href={latest.url} target="_blank" rel="noopener">
              <span className="pulse-meta">
                <span>LATEST AI SIGNAL</span>
                <span className="pulse-meta-right pulse-meta-cyan">
                  UPDATED {relativeTime(latest.publishedAt, fetchedAt)}
                </span>
              </span>
              <span className="pulse-headline-row">
                <span className="pulse-headline">{latest.title}</span>
                <span className="pulse-source-pill">{latest.source}</span>
                <span className="pulse-arrow" aria-hidden="true">
                  ↗
                </span>
              </span>
            </a>
          ) : (
            <>
              <span className="pulse-meta">
                <span>LATEST AI SIGNAL</span>
              </span>
              <span className="pulse-headline-row">
                <span className="pulse-headline">Feed temporarily unavailable — retrying on the next 15-minute sync.</span>
              </span>
            </>
          )}
        </div>
      )}

      {tab === "forecast" && (
        <div className="ps-body" role="tabpanel" id="ps-panel-forecast" aria-labelledby="ps-tab-forecast">
          <span className="pulse-meta">
            <span>
              {forecast.year} FORECAST · {forecast.datasetName.toUpperCase()}
            </span>
            <span className="pulse-meta-right">SANDBOX PREVIEW</span>
          </span>
          <span className="pulse-value-row">
            <span className="ps-forecast-value">
              {forecast.year} {forecast.modelLabel}: {forecast.valueText} {forecast.unit}
              <span className="ps-forecast-sub">
                {" "}
                · {forecast.multipleText}× vs 2024 · R² {forecast.r2Text}
              </span>
            </span>
            <button type="button" className="ps-jump" aria-label="Jump to the sandbox preview" onClick={() => jumpTo("#sandbox-preview")}>
              ↓
            </button>
          </span>
        </div>
      )}
    </div>
  );
}
