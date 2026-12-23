"use client";

import { useEffect, useState } from "react";

/**
 * Global freshness line (Stage 3 Phase B) — one line in the footer carrying
 * the news sync time. Ages on the client: past 20 minutes it flags STALE in
 * warning orange, replacing the old per-card SYNCED indicators.
 */
export function FreshnessLine({ fetchedAt }: { fetchedAt: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const stale = now - fetchedAt > 20 * 60_000;
  const time = new Date(fetchedAt).toISOString().slice(11, 16);

  return (
    <p className="sitefooter-fresh">
      Data last synced {time} UTC · News: 8 sources · Population: UN WPP 2024 model · Specs: vendor
      pages · Markets: Coinbase, 60s · Gold: PAXG (Coinbase), daily
      {stale && <span className="sitefooter-stale"> · STALE</span>}
    </p>
  );
}
