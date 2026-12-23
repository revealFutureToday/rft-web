import { formatCompact, type Point } from "@rft/trend-math";

/**
 * Live Markets (2026-12-23) — BTC/ETH (live, Coinbase) and Gold via PAXG
 * (daily close, Coinbase). Market series are fetched from our own
 * /api/markets route; x values are fractional years (UTC) so the existing
 * trend-math fits, horizon logic and chart geometry work unchanged.
 */

export type MarketKind = "live" | "daily";

export interface MarketMeta {
  id: string;
  /** Exchange product / instrument label. */
  symbol: string;
  name: string;
  shortName: string;
  chipLabel: string;
  unit: string;
  kind: MarketKind;
  source: string;
  /** Longer source note for the methodology/source line. */
  sourceDetail: string;
}

export const MARKET_DATASETS: MarketMeta[] = [
  {
    id: "btc-usd",
    symbol: "BTC-USD",
    name: "Bitcoin (BTC/USD)",
    shortName: "BTC",
    chipLabel: "Bitcoin",
    unit: "USD",
    kind: "live",
    source: "Coinbase Exchange",
    sourceDetail: "Coinbase Exchange public candles — daily closes for the fit, 15-minute intraday tail, polled every 60s via revealFutureToday.com.",
  },
  {
    id: "eth-usd",
    symbol: "ETH-USD",
    name: "Ethereum (ETH/USD)",
    shortName: "ETH",
    chipLabel: "Ethereum",
    unit: "USD",
    kind: "live",
    source: "Coinbase Exchange",
    sourceDetail: "Coinbase Exchange public candles — daily closes for the fit, 15-minute intraday tail, polled every 60s via revealFutureToday.com.",
  },
  {
    id: "xau-usd",
    symbol: "PAXG-USD",
    name: "Gold (PAXG/USD)",
    shortName: "XAU",
    chipLabel: "Gold",
    unit: "USD / oz",
    kind: "daily",
    source: "Coinbase · PAXG (tokenized gold)",
    sourceDetail:
      "PAXG (Paxos Gold) on Coinbase Exchange — a tokenized gold instrument, 1 PAXG = 1 fine troy ounce of LBMA gold. Daily closes only; this is a token price tracking spot gold, not the LBMA fix.",
  },
];

export function getMarketMeta(id: string | null | undefined): MarketMeta | undefined {
  return MARKET_DATASETS.find((m) => m.id === id);
}

export function isMarketId(id: string | null | undefined): boolean {
  return !!getMarketMeta(id);
}

export interface MarketSeries {
  id: string;
  kind: MarketKind;
  source: string;
  /** Daily closes (the fit input), x = fractional year UTC. */
  points: Point[];
  /** Intraday tail points for today (live markets only). */
  tail: Point[];
  lastPrice: number;
  /** Epoch ms of the last price observation. */
  lastTimeMs: number;
  /** Human date for the last close, e.g. "22 Dec 2026" (daily markets). */
  asOf: string | null;
  /** Epoch ms when our server fetched upstream. */
  fetchedAt: number;
  firstDate: string;
  lastDate: string;
}

export async function fetchMarketSeries(id: string): Promise<MarketSeries> {
  const res = await fetch(`/api/markets/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`markets ${id}: ${res.status}`);
  return (await res.json()) as MarketSeries;
}

export interface MarketSummary {
  id: string;
  kind: MarketKind;
  lastPrice: number;
  lastTimeMs: number;
  fetchedAt: number;
}

export async function fetchMarketSummary(id: string): Promise<MarketSummary> {
  const res = await fetch(`/api/markets/${id}?summary=1`, { cache: "no-store" });
  if (!res.ok) throw new Error(`markets ${id}: ${res.status}`);
  return (await res.json()) as MarketSummary;
}

/** Fractional-year x → UTC Date. Inverse of the server's encoding.
 *  +1s epsilon: exact-midnight points (daily closes) can land a hair before
 *  midnight in floating point and would otherwise read as the previous day. */
export function xToDate(x: number): Date {
  const year = Math.floor(x);
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  return new Date(start + (x - year) * (end - start) + 1000);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Axis/tooltip label for a fractional-year x, e.g. "Mar 2025". */
export function formatXDate(x: number): string {
  const d = xToDate(x);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Full date label, e.g. "22 Dec 2026". */
export function formatDateFull(x: number): string {
  const d = xToDate(x);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** $ price with full precision grouping, e.g. $97,240 or $3,420.55. */
export function formatPrice(v: number): string {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: a < 100 ? 2 : 0, maximumFractionDigits: a < 100 ? 2 : 0 })}`;
}

/** Abbreviated pill price, e.g. $97.2K / $3.42K. */
export function abbrevPrice(v: number): string {
  return `$${formatCompact(v)}`;
}

/** Textarea contents for a market series (the raw series is far too long to paste-edit). */
export function marketNoteText(meta: MarketMeta, count: number): string {
  return [
    `# ${meta.name} — live market series`,
    `# ${count} daily closes · source: ${meta.source}`,
    "# Fetched from revealFutureToday.com/api/markets — refreshes automatically.",
    "# Paste your own data here to switch to a custom series.",
  ].join("\n");
}
