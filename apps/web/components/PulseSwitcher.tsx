"use client";

import { useRef, useState } from "react";
import { BIRTHS_PER_SEC, DEATHS_PER_SEC, populationSnapshot } from "../lib/population";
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

/**
 * Live telemetry strip (Rank 2, 2026-12-23) — a full-width bar directly
 * under the masthead on every viewport, replacing the old top-right
 * masthead card (desktop) and the stacked pulse panel (mobile). The
 * strip's height is FIXED (52px desktop single row, 88px mobile two
 * rows) and the three channel panels are stacked in a single grid cell
 * and cross-fade, so switching tabs can never change the strip's height
 * or move anything below it. Data logic is unchanged from the masthead
 * switcher it replaces: population snapshot tick, latest AI headline,
 * solar 2030 forecast.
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
    <div className="pulse-switcher telemetry-strip">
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
      </div>

      <div className="ts-panels">
        <div
          className={`ts-panel${tab === "population" ? " is-active" : ""}`}
          role="tabpanel"
          id="ps-panel-population"
          aria-labelledby="ps-tab-population"
          aria-hidden={tab !== "population"}
        >
          <span className="ts-readout">
            <span className="ts-pop-value">{fmt.format(Math.floor(s.total))}</span>
            <span className="ts-rates">
              +{BIRTHS_PER_SEC.toFixed(2)}/s births ·{" "}
              <span className="ts-deaths">−{DEATHS_PER_SEC.toFixed(2)}/s deaths</span>
            </span>
          </span>
          <span className="ts-meta">
            <span className="sitenav-dot sitenav-dot-green" aria-hidden="true" />
            LIVE · UN WPP 2024
          </span>
        </div>

        <div
          className={`ts-panel${tab === "ai" ? " is-active" : ""}`}
          role="tabpanel"
          id="ps-panel-ai"
          aria-labelledby="ps-tab-ai"
          aria-hidden={tab !== "ai"}
        >
          {latest ? (
            <>
              <a className="ts-readout ts-link" href={latest.url} target="_blank" rel="noopener">
                <span className="ts-headline">{latest.title}</span>
                <span className="pulse-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
              <span className="ts-meta">
                <span className="pulse-source-pill">{latest.source}</span>
                UPDATED {relativeTime(latest.publishedAt, fetchedAt)}
              </span>
            </>
          ) : (
            <span className="ts-readout">
              <span className="ts-headline">
                Feed temporarily unavailable — retrying on the next 15-minute sync.
              </span>
            </span>
          )}
        </div>

        <div
          className={`ts-panel${tab === "forecast" ? " is-active" : ""}`}
          role="tabpanel"
          id="ps-panel-forecast"
          aria-labelledby="ps-tab-forecast"
          aria-hidden={tab !== "forecast"}
        >
          <span className="ts-readout">
            <span className="ts-forecast">
              {forecast.year} {forecast.modelLabel}: {forecast.valueText} {forecast.unit} ·{" "}
              {forecast.multipleText}× vs 2024 · R² {forecast.r2Text}
            </span>
          </span>
          <span className="ts-meta">{forecast.datasetName.toUpperCase()} · SANDBOX PREVIEW</span>
        </div>
      </div>
    </div>
  );
}
