"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fitAll, formatCompact, MODEL_IDS, type FitResult, type ModelId, type Point } from "@rft/trend-math";
import { getDataset } from "../lib/datasets";
import {
  fetchMarketSeries,
  formatXDate,
  getMarketMeta,
  isMarketId,
  type MarketSeries,
} from "../lib/markets";
import { LiveMarketsPill } from "./LiveMarketsPill";
import { track } from "../lib/track";
import { MethodPopover } from "./MethodPopover";

const PRESET_IDS = ["solar", "ai-compute", "us-ev"] as const;

const MODEL_LABEL: Record<ModelId, string> = {
  linear: "LINEAR",
  exponential: "EXPONENTIAL",
  logistic: "S-CURVE",
  power: "POWER LAW",
};

const MODEL_COLOR: Record<ModelId, string> = {
  linear: "#8B9BB4",
  exponential: "#FF2E97",
  logistic: "#00E5FF",
  power: "#FFB800",
};

const W = 640;
const H = 248;
const PAD = { l: 10, r: 10, t: 14, b: 10 };

interface SourceData {
  name: string;
  unit: string;
  source: string;
  points: readonly Point[];
  tail: readonly Point[];
  market: boolean;
}

/** Ticking "updated Ns ago" for a live market in the preview (1s counter). */
function LiveAge({ fetchedAt }: { fetchedAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.max(0, Math.round((now - fetchedAt) / 1000));
  return <span className="preview-live-age"> · ● LIVE · updated {s}s ago</span>;
}

export function SandboxPreview() {
  const [presetId, setPresetId] = useState<string>("solar");
  const [hidden, setHidden] = useState<ModelId[]>([]);
  const [focusId, setFocusId] = useState<ModelId | null>(null);
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const [marketCache, setMarketCache] = useState<Record<string, MarketSeries>>({});

  // Command palette (Stage 4): dataset switch events while on the landing.
  useEffect(() => {
    const onEvt = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (PRESET_IDS.includes(id as (typeof PRESET_IDS)[number]) || isMarketId(id)) setPresetId(id);
    };
    window.addEventListener("rft:sandbox-dataset", onEvt);
    return () => window.removeEventListener("rft:sandbox-dataset", onEvt);
  }, []);

  // Fetch the selected market series (our own /api/markets route).
  useEffect(() => {
    if (!isMarketId(presetId) || marketCache[presetId]) return;
    let stop = false;
    fetchMarketSeries(presetId)
      .then((s) => {
        if (!stop) setMarketCache((c) => ({ ...c, [presetId]: s }));
      })
      .catch(() => {
        // Leave uncached — the plot area shows a loading note; reselecting retries.
      });
    return () => {
      stop = true;
    };
  }, [presetId, marketCache]);

  // Keep the active live market fresh on the same 60s poll as the Sandbox.
  useEffect(() => {
    const meta = getMarketMeta(presetId);
    if (!meta || meta.kind !== "live") return;
    const id = presetId;
    const t = setInterval(() => {
      fetchMarketSeries(id)
        .then((s) => setMarketCache((c) => ({ ...c, [id]: s })))
        .catch(() => {});
    }, 60_000);
    return () => clearInterval(t);
  }, [presetId]);

  const marketSeries = isMarketId(presetId) ? marketCache[presetId] : undefined;
  const marketLoading = isMarketId(presetId) && !marketSeries;

  const view = useMemo(() => {
    let src: SourceData | null = null;
    if (isMarketId(presetId)) {
      if (!marketSeries) return null;
      const meta = getMarketMeta(presetId)!;
      src = {
        name: meta.name,
        unit: meta.unit,
        source: marketSeries.source,
        points: marketSeries.points,
        tail: marketSeries.kind === "live" ? marketSeries.tail : [],
        market: true,
      };
    } else {
      const ds = getDataset(presetId);
      if (!ds) return null;
      src = { name: ds.name, unit: ds.unit, source: ds.source, points: ds.points, tail: [], market: false };
    }
    const fits = fitAll(src.points);
    const ok = (Object.values(fits) as { ok: boolean }[]).filter((f) => f.ok) as FitResult[];
    if (ok.length === 0) return null;
    const best = ok.reduce((a, b) => (b.r2 > a.r2 ? b : a));
    const visible = ok.filter((f) => !hidden.includes(f.model));
    const focusPool = visible.length > 0 ? visible : ok;
    const focus =
      (focusId && focusPool.find((f) => f.model === focusId)) ||
      (focusPool.includes(best) ? best : focusPool.reduce((a, b) => (b.r2 > a.r2 ? b : a)));
    const firstX = src.points[0].x;
    const lastX = src.points[src.points.length - 1].x;
    const horizonX = lastX + Math.max(5, Math.round((lastX - firstX) * 0.45));
    const defaultYear = Math.min(lastX + 6, horizonX);
    const useLog = src.points[src.points.length - 1].y / Math.max(src.points[0].y, 1e-9) > 50 || src.points[0].y / Math.max(src.points[src.points.length - 1].y, 1e-9) > 50;
    const yOf = (y: number) => (useLog ? Math.log10(Math.max(y, 1e-9)) : y);
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of src.points) {
      minY = Math.min(minY, yOf(p.y));
      maxY = Math.max(maxY, yOf(p.y));
    }
    for (const fit of focusPool) {
      for (let i = 0; i <= 24; i++) {
        const x = lastX + ((horizonX - lastX) * i) / 24;
        const v = yOf(fit.predict(x));
        if (Number.isFinite(v)) {
          minY = Math.min(minY, v);
          maxY = Math.max(maxY, v);
        }
      }
    }
    const padY = (maxY - minY) * 0.08 || 1;
    minY -= padY;
    maxY += padY;
    const sx = (x: number) => PAD.l + ((x - firstX) / (horizonX - firstX)) * (W - PAD.l - PAD.r);
    const sy = (y: number) => H - PAD.b - ((yOf(y) - minY) / (maxY - minY)) * (H - PAD.t - PAD.b);
    const pathFor = (fit: FitResult) => {
      let path = "";
      for (let i = 0; i <= 48; i++) {
        const x = firstX + ((horizonX - firstX) * i) / 48;
        const v = fit.predict(x);
        if (!Number.isFinite(v)) continue;
        path += `${path === "" ? "M" : "L"}${sx(x).toFixed(1)},${sy(v).toFixed(1)} `;
      }
      return path;
    };
    const paths = focusPool.map((fit) => ({ fit, d: pathFor(fit) }));
    const lastY = src.points[src.points.length - 1].y;
    // Market actuals: history as a line (thousands of daily closes — dots
    // would be a solid mass), intraday tail + end point.
    const lineFor = (pts: readonly Point[]) =>
      pts.map((p, i) => `${i === 0 ? "M" : "L"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
    const histD = src.market ? lineFor(src.points) : "";
    const tailD = src.market && src.tail.length ? lineFor([src.points[src.points.length - 1], ...src.tail]) : "";
    const endPt = src.tail.length
      ? { cx: sx(src.tail[src.tail.length - 1].x), cy: sy(src.tail[src.tail.length - 1].y) }
      : { cx: sx(lastX), cy: sy(lastY) };
    return { src, ok, best, visible, focus, paths, sx, sy, firstX, lastX, horizonX, defaultYear, lastY, histD, tailD, endPt };
  }, [presetId, marketSeries, hidden, focusId]);

  const marketMeta = getMarketMeta(presetId);

  // Expand icon at the chart's top-right: opens the full Sandbox with the
  // dataset active in this preview right now (static or market). The preview
  // has no single-model state to carry — its model toggles hide/focus curves
  // around a computed best fit — so the link carries the dataset only; the
  // Sandbox's own model selection starts from its defaults there.
  const expandLink = (
    <Link
      href={`/sandbox?dataset=${presetId}`}
      className="preview-expand"
      aria-label="Open in Sandbox"
      title="Open in Sandbox"
      onClick={() => track("expand-sandbox", { dataset: presetId })}
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M15 3h6v6" />
        <path d="M9 21H3v-6" />
        <path d="M21 3l-7 7" />
        <path d="M3 21l7-7" />
      </svg>
    </Link>
  );

  const leftColumn = (
    <div className="preview-left">
      <span className="preview-pill">INTERACTIVE ENGINE</span>
      <h2 className="preview-title">Trend Extrapolation Sandbox</h2>
      <LiveMarketsPill
        activeId={isMarketId(presetId) ? presetId : null}
        onSelect={(id) => setPresetId(id)}
      />
      <p className="preview-copy">
        &ldquo;What if this continues?&rdquo; Fit linear, exponential, S-curve, and power-law models to real
        datasets and project them forward.
      </p>
      <div className="preview-group-label">Markets</div>
      <div className="preview-chips" aria-label="Live market datasets">
        {MARKET_CHIP_IDS.map((id) => {
          const m = getMarketMeta(id)!;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={presetId === id}
              className={`preview-chip preview-chip-market${m.kind === "daily" ? " preview-chip-market-daily" : ""}${presetId === id ? " is-active" : ""}`}
              onClick={() => setPresetId(id)}
            >
              {m.kind === "live" ? (
                <span className="chip-live-dot" aria-hidden="true" />
              ) : (
                <span className="chip-daily-ring" aria-hidden="true">
                  ◷
                </span>
              )}{" "}
              {m.chipLabel}
            </button>
          );
        })}
      </div>
      <div className="preview-group-label">Historical</div>
      <div className="preview-chips" role="tablist" aria-label="Dataset presets">
        {PRESET_IDS.map((id) => {
          const d = getDataset(id);
          if (!d) return null;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={presetId === id}
              className={`preview-chip${presetId === id ? " is-active" : ""}`}
              onClick={() => setPresetId(id)}
            >
              {d.name}
            </button>
          );
        })}
      </div>
      {view && (
        <div className="preview-legend preview-legend-toggles" role="group" aria-label="Toggle fitted models">
          {MODEL_IDS.map((id) => {
            const fit = view.ok.find((f) => f.model === id);
            const isHidden = hidden.includes(id);
            return (
              <button
                key={id}
                type="button"
                className={`model-toggle${isHidden ? " is-off" : ""}${view.focus.model === id && !isHidden ? " is-focus" : ""}`}
                style={{ color: MODEL_COLOR[id] }}
                aria-pressed={!isHidden}
                disabled={!fit}
                title={fit ? `Toggle the ${MODEL_LABEL[id].toLowerCase()} curve` : "Not fittable for this dataset"}
                onClick={() => toggleModel(id)}
              >
                — {MODEL_LABEL[id]}
              </button>
            );
          })}
        </div>
      )}
      <Link href={`/sandbox?dataset=${presetId}`} className="preview-cta">
        Launch Full Sandbox →
      </Link>
    </div>
  );

  if (!view) {
    return (
      <section className="preview-card" id="sandbox-preview" aria-label="Trend Extrapolation Sandbox preview">
        <div className="preview-grid">
          {leftColumn}
          <div className="preview-plot">
            {expandLink}
            <p className="preview-loading">{marketLoading ? "Loading live market data…" : "Loading…"}</p>
          </div>
        </div>
      </section>
    );
  }

  const { src, focus } = view;
  const readoutYear = hoverYear ?? view.defaultYear;
  const readoutValue = focus.predict(readoutYear);
  const multiple = view.lastY !== 0 ? readoutValue / view.lastY : null;
  const fmtYear = (x: number) => (src.market ? formatXDate(x) : String(Math.round(x)));

  const toggleModel = (id: ModelId) => {
    if (hidden.includes(id)) {
      setHidden(hidden.filter((m) => m !== id));
      setFocusId(id);
    } else {
      if (view.visible.length <= 1) {
        setFocusId(id);
        return;
      }
      setHidden([...hidden, id]);
      if (focus.model === id) setFocusId(null);
    }
  };

  const onPlotMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const vbX = ((e.clientX - rect.left) / rect.width) * W;
    const frac = (vbX - PAD.l) / (W - PAD.l - PAD.r);
    const year = view.firstX + frac * (view.horizonX - view.firstX);
    setHoverYear(Math.max(view.firstX, Math.min(view.horizonX, src.market ? year : Math.round(year))));
  };

  const hoverValue = hoverYear !== null ? focus.predict(hoverYear) : NaN;

  return (
    <section className="preview-card" id="sandbox-preview" aria-label="Trend Extrapolation Sandbox preview">
      <div className="preview-grid">
        {leftColumn}
        <div className="preview-plot">
          {expandLink}
          <div className="preview-readout">
            {fmtYear(readoutYear)} {MODEL_LABEL[focus.model]}: {formatCompact(readoutValue)} {src.unit}
            {multiple !== null && Number.isFinite(multiple) && multiple > 0
              ? ` · ${multiple.toFixed(1)}× vs ${fmtYear(view.lastX)}`
              : ""}
            {` · R² ${focus.r2.toFixed(3)}`}{" "}
            <MethodPopover label="What the R² figure means" title="R² — fit quality">
              <p>
                R² is the coefficient of determination of the curve fit against the historical points,
                computed in original value space: 1.000 is a perfect fit. Linear, exponential and
                power-law models are fitted by least squares in log space; the logistic fit is a bounded
                grid search.
              </p>
              <p>The headline figure is the focus model&apos;s projection. Source data: {src.source}.</p>
            </MethodPopover>
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="preview-svg"
            role="img"
            aria-label={`${src.name} fitted trend preview`}
            onMouseMove={onPlotMove}
            onMouseLeave={() => setHoverYear(null)}
          >
            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} x1={PAD.l} x2={W - PAD.r} y1={H * f} y2={H * f} stroke="#161E31" strokeWidth="1" />
            ))}
            <line
              x1={view.sx(view.lastX)}
              x2={view.sx(view.lastX)}
              y1={PAD.t}
              y2={H - PAD.b}
              stroke="#2E3B59"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            {view.paths.map(({ fit, d }) =>
              fit.model === focus.model ? null : (
                <path
                  key={fit.model}
                  d={d}
                  fill="none"
                  stroke={MODEL_COLOR[fit.model]}
                  strokeWidth="1.5"
                  opacity="0.45"
                />
              ),
            )}
            <path
              d={view.paths.find((p) => p.fit.model === focus.model)?.d ?? ""}
              fill="none"
              stroke={MODEL_COLOR[focus.model]}
              strokeWidth="2"
              className="preview-curve"
            />
            {src.market ? (
              <>
                <path d={view.histD} fill="none" stroke="#E2E8F0" strokeWidth="1.5" opacity="0.85" />
                {view.tailD && <path d={view.tailD} fill="none" stroke="#FFFFFF" strokeWidth="2" />}
                <circle
                  cx={view.endPt.cx}
                  cy={view.endPt.cy}
                  r="4"
                  fill={marketMeta?.kind === "live" ? "#FF3B30" : "#E2E8F0"}
                />
              </>
            ) : (
              src.points.map((p) => (
                <circle key={p.x} cx={view.sx(p.x)} cy={view.sy(p.y)} r="3" fill="#F1F5F9" />
              ))
            )}
            {hoverYear !== null && Number.isFinite(hoverValue) && (
              <g className="preview-crosshair">
                <line
                  x1={view.sx(hoverYear)}
                  x2={view.sx(hoverYear)}
                  y1={PAD.t}
                  y2={H - PAD.b}
                  stroke="#00E5FF"
                  strokeWidth="1"
                  opacity="0.65"
                />
                <circle cx={view.sx(hoverYear)} cy={view.sy(hoverValue)} r="4" fill="#00E5FF" />
              </g>
            )}
          </svg>
          <p className="preview-source">
            {src.name} · source: {src.source}
            {src.market && marketSeries ? (
              marketSeries.kind === "live" ? (
                <LiveAge fetchedAt={marketSeries.fetchedAt} />
              ) : (
                <span> · ◷ DAILY CLOSE · as of {marketSeries.asOf}</span>
              )
            ) : (
              <> · toggle a model to compare fits, hover the plot to scrub years</>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

const MARKET_CHIP_IDS = ["btc-usd", "eth-usd", "xau-usd"] as const;
