"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { abbrevPrice, fetchMarketSummary, formatPrice, type MarketSummary } from "../lib/markets";

/**
 * Homepage LIVE pill (Gemini Rank 1): static side-by-side BTC · ETH prices in
 * the Trend Extrapolation preview card header. Broadcast red, only the dot
 * pulses; split click targets deep-link into the Sandbox datasets. Prices
 * refresh on the same 60s poll as the charts (via our own /api/markets
 * summary route — never the exchange directly). Gold is deliberately NOT in
 * this pill: it is a daily close, not a live feed.
 */
export function LiveMarketsPill() {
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

  const seg = (s: MarketSummary | null, sym: string, href: string) => (
    <Link href={href} className="live-pill-seg" aria-label={`${sym} live price — open in the Sandbox`}>
      <span className="live-pill-sym">{sym}</span>{" "}
      <span className="live-pill-price">{s ? formatPrice(s.lastPrice) : "…"}</span>
      <span className="live-pill-price-abbr">{s ? abbrevPrice(s.lastPrice) : "…"}</span>
    </Link>
  );

  return (
    <div className="live-pill" role="group" aria-label="Live market prices">
      <Link href="/sandbox?dataset=btc-usd" className="live-pill-head" aria-label="Live markets — open Bitcoin in the Sandbox">
        <span className="live-pill-dot" aria-hidden="true" />
        <span className="live-pill-word">LIVE</span>
      </Link>
      {seg(btc, "BTC", "/sandbox?dataset=btc-usd")}
      <span className="live-pill-sep" aria-hidden="true">
        ·
      </span>
      {seg(eth, "ETH", "/sandbox?dataset=eth-usd")}
    </div>
  );
}
