"use client";

import { useEffect, useState } from "react";
import { formatDateFull, formatPrice, getMarketMeta, type MarketSeries } from "../lib/markets";

interface Props {
  series: MarketSeries | null;
  /** Client-side epoch ms of the last successful poll. */
  lastOkAt: number | null;
  error: boolean;
  onRetry: () => void;
}

/**
 * Freshness HUD for market datasets (Gemini Rank 1): live feeds show a
 * ticking "updated Ns ago" counter and flip to a solid-orange FEED DELAYED
 * state past 120s; gold (daily) shows its EOD as-of line instead.
 */
export function MarketHud({ series, lastOkAt, error, onRetry }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!series) return null;
  const meta = getMarketMeta(series.id);
  const price = formatPrice(series.lastPrice);

  if (series.kind === "daily") {
    return (
      <div className="market-hud market-hud-daily" role="status">
        <span className="market-hud-main">
          <span className="market-hud-ring" aria-hidden="true">
            ◷
          </span>
          DAILY CLOSE · as of {series.asOf ?? ""} (EOD)
        </span>
        <span className="market-hud-price">
          {meta?.shortName} {price}
          <span className="market-hud-src"> · {series.source}</span>
        </span>
      </div>
    );
  }

  const ageS = lastOkAt ? Math.max(0, Math.round((now - lastOkAt) / 1000)) : 0;
  const stale = error || (lastOkAt !== null && now - lastOkAt > 120_000);

  if (stale) {
    const ageM = lastOkAt ? Math.max(1, Math.round((now - lastOkAt) / 60_000)) : null;
    return (
      <div className="market-hud market-hud-stale" role="status">
        <span className="market-hud-main">
          <span className="market-hud-tri" aria-hidden="true">
            ▲
          </span>
          FEED DELAYED{ageM !== null ? ` · last tick ${ageM}m ago` : ""}
        </span>
        <button type="button" className="market-hud-retry" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="market-hud market-hud-live" role="status">
      <span className="market-hud-main">
        <span className="market-hud-dot" aria-hidden="true" />
        LIVE · updated {ageS}s ago
      </span>
      <span className="market-hud-price">
        {meta?.shortName} {price}
        <span className="market-hud-src">
          {" "}
          · last daily close {formatDateFull(series.points[series.points.length - 1]?.x ?? 0)} · {series.source}
        </span>
      </span>
    </div>
  );
}
