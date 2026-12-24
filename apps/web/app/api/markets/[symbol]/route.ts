import { NextResponse } from "next/server";

/**
 * Live Markets data route (2026-12-23).
 * BTC-USD / ETH-USD: Coinbase Exchange public candles (daily closes for the
 * fit + 15-minute intraday tail), Kraken public OHLC as fallback.
 * XAU-USD: gold via PAXG (Paxos Gold, tokenized gold — 1 PAXG = 1 fine troy
 * oz) daily closes on Coinbase; Stooq's free CSV is behind a JS challenge
 * and the LBMA JSON feed returns 403 to server fetches, so PAXG is the
 * free no-key source that actually returns data. Labelled as such in the UI.
 * The browser only ever polls this route; upstream is cached server-side
 * (~55s crypto, ~1h gold).
 * History starts (verified against the Coinbase API 2026-12-23): BTC-USD
 * first daily candle 2015-07-20 (zero gaps since), ETH-USD 2016-05-18
 * (source itself is missing 2016-05-21/22), PAXG-USD 2025-05-08 — the
 * fromMs values below sit just before each pair's first candle; the API
 * simply returns nothing earlier.
 */

export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const UA = { "User-Agent": "rft-web/1.0 (+https://revealfuturetoday.com)", Accept: "application/json" };

type Kind = "live" | "daily";

interface Config {
  product: string;
  krakenPair: string;
  kind: Kind;
  source: string;
  fromMs: number;
}

const CONFIG: Record<string, Config> = {
  "btc-usd": { product: "BTC-USD", krakenPair: "XBTUSD", kind: "live", source: "Coinbase Exchange", fromMs: Date.UTC(2015, 0, 1) },
  "eth-usd": { product: "ETH-USD", krakenPair: "ETHUSD", kind: "live", source: "Coinbase Exchange", fromMs: Date.UTC(2016, 0, 1) },
  "xau-usd": {
    product: "PAXG-USD",
    krakenPair: "PAXGUSD",
    kind: "daily",
    source: "Coinbase · PAXG (tokenized gold)",
    fromMs: Date.UTC(2020, 0, 1),
  },
};

interface Candle {
  t: number; // epoch ms (UTC day start for daily)
  y: number; // close
}

function fracYear(ms: number): number {
  const y = new Date(ms).getUTCFullYear();
  const start = Date.UTC(y, 0, 1);
  const end = Date.UTC(y + 1, 0, 1);
  return y + (ms - start) / (end - start);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dateLabel(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

async function coinbaseDaily(product: string, fromMs: number): Promise<Candle[]> {
  const byTime = new Map<number, number>();
  let end = Date.now();
  for (let page = 0; page < 24 && end > fromMs; page++) {
    const start = Math.max(fromMs, end - 300 * DAY);
    const url =
      `https://api.exchange.coinbase.com/products/${product}/candles?granularity=86400` +
      `&start=${new Date(start).toISOString()}&end=${new Date(end).toISOString()}`;
    const res = await fetch(url, { headers: UA, cache: "no-store" });
    if (!res.ok) throw new Error(`coinbase ${product} daily: HTTP ${res.status}`);
    const rows = (await res.json()) as number[][];
    if (!Array.isArray(rows) || rows.length === 0) break;
    let oldest = Infinity;
    for (const r of rows) {
      if (typeof r[0] === "number" && typeof r[4] === "number") {
        byTime.set(r[0] * 1000, r[4]);
        oldest = Math.min(oldest, r[0] * 1000);
      }
    }
    if (!Number.isFinite(oldest) || oldest <= fromMs) break;
    end = oldest - DAY;
  }
  return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([t, y]) => ({ t, y }));
}

async function coinbaseTail(product: string, dayStartMs: number): Promise<Candle[]> {
  const res = await fetch(`https://api.exchange.coinbase.com/products/${product}/candles?granularity=900`, {
    headers: UA,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`coinbase ${product} tail: HTTP ${res.status}`);
  const rows = (await res.json()) as number[][];
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((r) => typeof r[0] === "number" && r[0] * 1000 >= dayStartMs && typeof r[4] === "number")
    .map((r) => ({ t: r[0] * 1000, y: r[4] }))
    .sort((a, b) => a.t - b.t);
}

async function krakenDaily(pair: string, fromMs: number): Promise<Candle[]> {
  const byTime = new Map<number, number>();
  let since = Math.floor(fromMs / 1000);
  for (let i = 0; i < 9; i++) {
    const res = await fetch(`https://api.kraken.com/0/public/OHLC?pair=${pair}&interval=1440&since=${since}`, {
      headers: UA,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`kraken ${pair}: HTTP ${res.status}`);
    const j = (await res.json()) as { error?: string[]; result?: Record<string, unknown> };
    if (j.error && j.error.length) throw new Error(`kraken ${pair}: ${j.error[0]}`);
    const result = j.result ?? {};
    const key = Object.keys(result).find((k) => k !== "last");
    const rows = key ? (result[key] as unknown[][]) : [];
    if (!Array.isArray(rows) || rows.length === 0) break;
    for (const r of rows) byTime.set(Number(r[0]) * 1000, parseFloat(String(r[4])));
    const last = Number(result.last);
    if (!Number.isFinite(last) || last <= since || rows.length < 720) break;
    since = last;
  }
  return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([t, y]) => ({ t, y }));
}

interface Payload {
  id: string;
  kind: Kind;
  source: string;
  points: { x: number; y: number }[];
  tail: { x: number; y: number }[];
  lastPrice: number;
  lastTimeMs: number;
  asOf: string | null;
  fetchedAt: number;
  firstDate: string;
  lastDate: string;
}

async function buildSeries(id: string, cfg: Config): Promise<Payload> {
  const now = Date.now();
  const todayStart = Math.floor(now / DAY) * DAY;
  let daily: Candle[];
  let source = cfg.source;
  try {
    daily = await coinbaseDaily(cfg.product, cfg.fromMs);
    if (daily.length < 30) throw new Error("coinbase daily too short");
  } catch {
    daily = await krakenDaily(cfg.krakenPair, cfg.fromMs);
    source = "Kraken (fallback)";
    if (daily.length < 30) throw new Error(`no daily data for ${id}`);
  }
  // Completed days only — today's in-progress candle is represented by the tail.
  const completed = daily.filter((c) => c.t < todayStart && c.y > 0);
  if (completed.length < 30) throw new Error(`insufficient history for ${id}`);
  const points = completed.map((c) => ({ x: fracYear(c.t), y: c.y }));

  let tail: { x: number; y: number }[] = [];
  let lastPrice = completed[completed.length - 1].y;
  let lastTimeMs = completed[completed.length - 1].t;
  if (cfg.kind === "live") {
    try {
      const t = await coinbaseTail(cfg.product, todayStart);
      if (t.length) {
        tail = t.map((c) => ({ x: fracYear(c.t), y: c.y }));
        lastPrice = t[t.length - 1].y;
        lastTimeMs = t[t.length - 1].t;
      }
    } catch {
      // Tail is best-effort; the daily series still stands.
    }
  }

  return {
    id,
    kind: cfg.kind,
    source,
    points,
    tail,
    lastPrice,
    lastTimeMs,
    asOf: cfg.kind === "daily" ? dateLabel(lastTimeMs) : null,
    fetchedAt: now,
    firstDate: dateLabel(completed[0].t),
    lastDate: dateLabel(completed[completed.length - 1].t),
  };
}

interface CacheEntry {
  at: number;
  ttl: number;
  data: Payload;
}
const cache = new Map<string, CacheEntry>();

async function getSeries(id: string, cfg: Config): Promise<Payload> {
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.data;
  try {
    const data = await buildSeries(id, cfg);
    cache.set(id, { at: Date.now(), ttl: cfg.kind === "live" ? 55_000 : 3_600_000, data });
    return data;
  } catch (err) {
    if (hit) return hit.data; // serve stale rather than fail the chart
    throw err;
  }
}

export async function GET(req: Request, ctx: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await ctx.params;
  const cfg = CONFIG[symbol];
  if (!cfg) return NextResponse.json({ error: `unknown market ${symbol}` }, { status: 404 });
  try {
    const data = await getSeries(symbol, cfg);
    const summary = new URL(req.url).searchParams.get("summary") === "1";
    const body = summary
      ? { id: data.id, kind: data.kind, lastPrice: data.lastPrice, lastTimeMs: data.lastTimeMs, fetchedAt: data.fetchedAt }
      : data;
    return NextResponse.json(body, {
      headers: {
        "Cache-Control":
          cfg.kind === "live" ? "public, s-maxage=30, stale-while-revalidate=60" : "public, s-maxage=3600, stale-while-revalidate=3600",
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "market fetch failed" }, { status: 502 });
  }
}
