"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { abbrevPrice, fetchMarketSummary, formatPrice, type MarketSummary } from "../lib/markets";
import { track } from "../lib/track";

interface Props {
  /** Currently selected market dataset in the homepage preview (for highlight). */
  activeId?: string | null;
  /**
   * When provided (homepage preview), pill segments switch the preview chart
   * in place instead of navigating to the Sandbox (Ankit's override,
   * 2026-12-23). Without it, segments deep-link to /sandbox?dataset=…
   */
  onSelect?: (id: string) => void;
}

/**
 * Homepage LIVE pill (Gemini Rank 1 + Ankit override): static side-by-side
 * BTC · ETH prices in the Trend Extrapolation preview card header. Broadcast
 * red, only the dot pulses. Prices refresh on the same 60s poll as the
 * charts (via our own /api/markets summary route — never the exchange
 * directly). Gold is deliberately NOT in this pill: it is a daily close,
 * not a live feed.
 */
export function LiveMarketsPill({ activeId, onSelect }: Props) {
  // In-place preview switch (homepage) — counted for Umami when it exists.
  const select = (id: string) => {
    track("pill-dataset", { dataset: id });
    onSelect?.(id);
  };
  const [btc, setBtc] = useState<MarketSummary | null>(null);
  const [eth, setEth] = useState<MarketSummary | null>(null);

  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const [b, e] = await Promise.all([fetchMarketSummary("btc-usd"), fetchMarketSummary("eth-usd")]);
        if (!stop) {
          setBtc(b);
          setEth(e);
        }
      } catch {
        // Keep the last good prices; the next poll retries.
      }
    };
    load();
    const id = setInterval(load, 60_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, []);

  const segInner = (s: MarketSummary | null, sym: string) => (
    <>
      <span className="mk-pill-sym">{sym}</span>{" "}
      <span className="mk-pill-price">{s ? formatPrice(s.lastPrice) : "…"}</span>
      <span className="mk-pill-price-abbr">{s ? abbrevPrice(s.lastPrice) : "…"}</span>
    </>
  );

  const seg = (s: MarketSummary | null, sym: string, id: string) => {
    const label = `${sym} live price${onSelect ? " — show in the preview chart" : " — open in the Sandbox"}`;
    if (onSelect) {
      return (
        <button
          type="button"
          className={`mk-pill-seg${activeId === id ? " is-active" : ""}`}
          aria-label={label}
          aria-pressed={activeId === id}
          onClick={() => select(id)}
        >
          {segInner(s, sym)}
        </button>
      );
    }
    return (
      <Link href={`/sandbox?dataset=${id}`} className="mk-pill-seg" aria-label={label}>
        {segInner(s, sym)}
      </Link>
    );
  };

  const head = (
    <>
      <span className="mk-pill-dot" aria-hidden="true" />
      <span className="mk-pill-word">LIVE</span>
    </>
  );

  return (
    <div className="mk-pill" role="group" aria-label="Live market prices">
      {onSelect ? (
        <button
          type="button"
          className="mk-pill-head"
          aria-label="Live markets — show Bitcoin in the preview chart"
          onClick={() => select("btc-usd")}
        >
          {head}
        </button>
      ) : (
        <Link href="/sandbox?dataset=btc-usd" className="mk-pill-head" aria-label="Live markets — open Bitcoin in the Sandbox">
          {head}
        </Link>
      )}
      {seg(btc, "BTC", "btc-usd")}
      <span className="mk-pill-sep" aria-hidden="true">
        ·
      </span>
      {seg(eth, "ETH", "eth-usd")}
    </div>
  );
}
