"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { confidenceBand, formatCompact, formatExact, formatX, type Fit, type ModelId, type Point } from "@rft/trend-math";
import { bandPath, buildChartModel, pathFrom, snapX } from "./chartModel";
import { MODEL_META } from "./models";

export interface TrendChartProps {
  points: readonly Point[];
  fits: Partial<Record<ModelId, Fit>>;
  activeModel: ModelId;
  targetX: number;
  showBand?: boolean;
  logScale?: boolean;
  compareAll?: boolean;
  /** True while the horizon is being dragged — disables transitions. */
  scrubbing?: boolean;
  /** Changing this replays the draw-in animation (e.g. dataset id). */
  animateKey?: string | number;
  /** Optional unit label shown in the tooltip (e.g. "GW"). */
  unit?: string;
  ariaLabel?: string;
  className?: string;
  /** Override x labels (axis + tooltip), e.g. dates for market series. */
  xFormat?: (x: number) => string;
  /** Label for the last-actual split rule (default "LAST ACTUAL"), e.g. "NOW" / "LAST CLOSE". */
  splitLabel?: string;
  /** Tooltip label for the fitted/projected row (default "Fitted"/"Projected"), e.g. "Model fit". */
  fitLabel?: string;
  /** In-plot note at the top of the projected zone, e.g. "CURVE EXTRAPOLATION · NOT A FORECAST". */
  projectionNote?: string;
  /**
   * Actual-data overlay for market series: draws the raw history as an
   * off-white line (replacing the dots), an optional intraday tail in white,
   * a beacon at the latest point, and a last-price Y-axis pin badge.
   */
  actualLine?: {
    tail: readonly Point[];
    beacon: "live" | "static" | null;
    priceY?: number;
    priceLabel?: string;
    priceTone?: "live" | "daily";
  };
}

const FALLBACK = { w: 800, h: 420 };

export function TrendChart({
  points,
  fits,
  activeModel,
  targetX,
  showBand = true,
  logScale = false,
  compareAll = false,
  scrubbing = false,
  animateKey = 0,
  unit,
  ariaLabel,
  className,
  xFormat,
  splitLabel,
  fitLabel,
  projectionNote,
  actualLine,
}: TrendChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(FALLBACK);
  // Data layers render only once the real size is known, so the first paint
  // draws in at the right geometry instead of morphing from the fallback size.
  const [measured, setMeasured] = useState(false);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setSize((s) => (Math.abs(s.w - r.width) < 0.5 && Math.abs(s.h - r.height) < 0.5 ? s : { w: r.width, h: r.height }));
        setMeasured(true);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const narrow = size.w < 520;
  const model = useMemo(
    () =>
      buildChartModel({
        points,
        fits,
        activeModel,
        targetX,
        showBand,
        logScale,
        compareAll,
        width: size.w,
        height: size.h,
        padding: actualLine
          ? { left: narrow ? 68 : 80, right: 14, top: 18, bottom: 26 }
          : narrow
            ? { left: 46, right: 14, top: 18, bottom: 26 }
            : undefined,
        xFormat,
      }),
    [points, fits, activeModel, targetX, showBand, logScale, compareAll, size.w, size.h, narrow, xFormat, actualLine],
  );

  const { plot, activeFit } = model;
  const active = measured ? model.active : null;
  const maxX = model.xDomain[1];

  const pointAt = useCallback(
    (clientX: number) => {
      const el = wrapRef.current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const px = clientX - r.left;
      if (px < plot.x - 12 || px > plot.x + plot.w + 12) return null;
      return snapX(model.invertX(px), model.firstX, maxX, model.step);
    },
    [model, plot.x, plot.w, maxX],
  );

  const onPointerMove = (e: PointerEvent<SVGRectElement>) => setHoverX(pointAt(e.clientX));
  const onPointerLeave = (e: PointerEvent<SVGRectElement>) => {
    if (e.pointerType === "mouse") setHoverX(null);
  };
  const onPointerUp = (e: PointerEvent<SVGRectElement>) => {
    if (e.pointerType !== "mouse") setHoverX(null);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Escape") return;
    e.preventDefault();
    if (e.key === "Escape") return setHoverX(null);
    const base = hoverX ?? model.lastX;
    const next = base + (e.key === "ArrowRight" ? model.step : -model.step);
    setHoverX(snapX(next, model.firstX, maxX, model.step));
  };

  // Hover readout
  const hover = useMemo(() => {
    if (hoverX === null || !activeFit) return null;
    const actual = points.find((p) => Math.abs(p.x - hoverX) < model.step * 1e-6);
    const fitted = activeFit.predict(hoverX);
    const band = showBand ? confidenceBand(activeFit, points, hoverX) : null;
    const yForNode = actual ? actual.y : fitted;
    return {
      x: hoverX,
      px: model.sx(hoverX),
      py: model.sy(yForNode),
      fittedPy: model.sy(fitted),
      actual,
      fitted,
      band,
      projected: hoverX > model.lastX,
    };
  }, [hoverX, activeFit, points, showBand, model]);

  const histD = active ? pathFrom(active.hist) : "";
  const projD = active ? pathFrom(active.proj) : "";
  const bandD = active?.band ? bandPath(active.band.upper, active.band.lower) : "";
  const clipId = `rft-clip-${uid}`;
  const maskId = `rft-mask-${uid}`;
  const plotBottom = plot.y + plot.h;
  const plotRight = plot.x + plot.w;

  const tooltipW = 176;
  const tipLeft = hover ? (hover.px + 14 + tooltipW > size.w ? hover.px - 14 - tooltipW : hover.px + 14) : 0;
  const tipTop = hover ? Math.max(4, Math.min(size.h - 104, hover.py - 52)) : 0;

  const summary =
    ariaLabel ??
    (activeFit
      ? `${MODEL_META[activeModel].label} fit of ${points.length} points projected to ${formatX(targetX)}: ${formatCompact(activeFit.predict(targetX))}`
      : "Trend chart");

  return (
    <div
      ref={wrapRef}
      className={`rft-chart${scrubbing ? " is-scrubbing" : ""}${className ? ` ${className}` : ""}`}
      tabIndex={0}
      role="group"
      aria-label={`${summary}. Use left and right arrow keys to inspect values.`}
      onKeyDown={onKeyDown}
      onBlur={() => setHoverX(null)}
    >
      <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} className="rft-chart-svg" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <rect x={plot.x} y={plot.y - 8} width={plot.w + 8} height={plot.h + 16} />
          </clipPath>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={size.w} height={size.h}>
            <path key={`m-${animateKey}`} d={projD} style={{ d: projD ? `path("${projD}")` : undefined }} pathLength={1} className="rft-proj-mask" />
          </mask>
        </defs>

        {/* 1. gridlines */}
        <g className="rft-grid">
          {model.yTicks.map((t) => (
            <line key={`y${t.value}`} x1={plot.x} x2={plotRight} y1={t.px} y2={t.px} />
          ))}
          {model.xTicks.map((t) => (
            <line key={`x${t.value}`} x1={t.px} x2={t.px} y1={plot.y} y2={plotBottom} />
          ))}
        </g>
        <g className="rft-axis">
          {model.yTicks.map((t) => (
            <text key={`yl${t.value}`} x={plot.x - 8} y={t.px} dy="0.35em" textAnchor="end">
              {t.label}
            </text>
          ))}
          {model.xTicks.map((t) => (
            <text key={`xl${t.value}`} x={t.px} y={plotBottom + 18} textAnchor="middle">
              {t.label}
            </text>
          ))}
        </g>

        {/* 2. LAST ACTUAL split */}
        <g className="rft-split">
          <line x1={model.lastXpx} x2={model.lastXpx} y1={plot.y - 6} y2={plotBottom} />
          {splitLabel ? (
            <>
              <rect
                className="rft-split-pill"
                x={model.lastXpx - 11 - (splitLabel.length * 5.7 + 10)}
                y={plot.y - 7}
                width={splitLabel.length * 5.7 + 10}
                height={15}
                rx={3}
              />
              <text x={model.lastXpx - 11} y={plot.y + 4} textAnchor="end" className="rft-split-pill-text">
                {splitLabel}
              </text>
            </>
          ) : (
            <text x={model.lastXpx - 6} y={plot.y + 4} textAnchor="end">
              LAST ACTUAL
            </text>
          )}
        </g>
        {projectionNote && (
          <>
            <rect x={model.lastXpx} y={plot.y} width={Math.max(0, plotRight - model.lastXpx)} height={plot.h} className="rft-proj-tint" />
            <text
              x={narrow ? plotRight - 4 : model.lastXpx + 10}
              y={plot.y + 14}
              textAnchor={narrow ? "end" : "start"}
              className="rft-proj-note"
            >
              {narrow && projectionNote.length > 28 ? "EXTRAPOLATION · NOT A FORECAST" : projectionNote}
            </text>
          </>
        )}

        <g clipPath={`url(#${clipId})`} key={`layers-${animateKey}`}>
          {/* ghosted comparison curves */}
          {measured && model.others.map((c) => {
            const h = pathFrom(c.hist);
            const p = pathFrom(c.proj);
            return (
              <g key={c.model} className="rft-ghost" style={{ stroke: MODEL_META[c.model].cssVar }}>
                <path d={h} style={{ d: `path("${h}")` }} />
                <path d={p} style={{ d: `path("${p}")` }} className="rft-ghost-proj" />
              </g>
            );
          })}

          {/* market actuals: raw history line + intraday tail (spec zones 1–2) */}
          {actualLine && measured && (
            <>
              <path
                className="rft-actual-line"
                d={pathFrom(points.map((p) => [model.sx(p.x), model.sy(p.y)]))}
                style={{ d: `path("${pathFrom(points.map((p) => [model.sx(p.x), model.sy(p.y)]))}")` }}
              />
              {actualLine.tail.length > 0 && points.length > 0 && (
                <path
                  className="rft-tail-line"
                  d={pathFrom([points[points.length - 1], ...actualLine.tail].map((p) => [model.sx(p.x), model.sy(p.y)]))}
                  style={{
                    d: `path("${pathFrom([points[points.length - 1], ...actualLine.tail].map((p) => [model.sx(p.x), model.sy(p.y)]))}")`,
                  }}
                />
              )}
            </>
          )}

          {/* 3. confidence cone */}
          {bandD && <path className="rft-band" d={bandD} style={{ d: `path("${bandD}")` }} />}

          {/* 4. fitted line (historical) */}
          {histD && <path className="rft-line rft-line-hist" d={histD} style={{ d: `path("${histD}")` }} pathLength={1} />}

          {/* 5. projection */}
          {projD && <path className="rft-line rft-line-proj" d={projD} style={{ d: `path("${projD}")` }} mask={`url(#${maskId})`} />}
        </g>

        {/* 6. historical dots (suppressed in market mode — the actual line replaces them) */}
        <g className="rft-dots" key={`dots-${animateKey}`}>
          {measured && !actualLine && model.dots.map((d, i) => {
            const hovered = hover?.actual && hover.actual.x === d.x;
            return (
              <circle
                key={`${d.x}-${i}`}
                cx={d.px}
                cy={d.py}
                r={hovered ? 7 : 4}
                className={`rft-dot${hovered ? " is-hovered" : ""}`}
                style={{ animationDelay: `${Math.min(i * 28, 500)}ms` }}
              />
            );
          })}
        </g>

        {/* 7. endpoint node + scrubber */}
        {active && (
          <g className="rft-endpoint">
            <circle cx={active.end.px} cy={active.end.py} r={9} className="rft-endpoint-ring" />
            <circle cx={active.end.px} cy={active.end.py} r={4.5} className="rft-endpoint-core" />
          </g>
        )}

        {/* market beacon + last-price Y-axis pin badge */}
        {actualLine && measured && points.length > 0 && (() => {
          const tailLast = actualLine.tail.length ? actualLine.tail[actualLine.tail.length - 1] : null;
          const bp = tailLast ?? points[points.length - 1];
          const bx = model.sx(bp.x);
          const by = model.sy(bp.y);
          const label = actualLine.priceLabel;
          const bw = label ? label.length * 6.6 + 10 : 0;
          const badgeY = actualLine.priceY !== undefined ? Math.max(plot.y + 10, Math.min(plotBottom - 10, model.sy(actualLine.priceY))) : by;
          return (
            <g className="rft-market-marks">
              {actualLine.beacon === "live" && (
                <>
                  <circle cx={bx} cy={by} r={5} className="rft-beacon-halo" />
                  <circle cx={bx} cy={by} r={5} className="rft-beacon-live" />
                </>
              )}
              {actualLine.beacon === "static" && <circle cx={bx} cy={by} r={4} className="rft-beacon-static" />}
              {label && (
                <g className={`rft-price-badge rft-price-badge-${actualLine.priceTone ?? "live"}`}>
                  <rect x={plot.x - bw - 2} y={badgeY - 9} width={bw} height={18} rx={3} />
                  <text x={plot.x - 7} y={badgeY + 4} textAnchor="end">
                    {label}
                  </text>
                </g>
              )}
            </g>
          );
        })()}

        {hover && (
          <g className="rft-scrub" pointerEvents="none">
            <line x1={hover.px} x2={hover.px} y1={plot.y} y2={plotBottom} className="rft-scanline" />
            {!hover.actual && <circle cx={hover.px} cy={hover.fittedPy} r={7} className="rft-scrub-node" />}
            {hover.actual && <circle cx={hover.px} cy={hover.py} r={11} className="rft-scrub-ring" />}
          </g>
        )}

        <text x={plotRight - 4} y={plotBottom - 8} textAnchor="end" className="rft-watermark">
          REVEAL FUTURE TODAY
        </text>

        <rect
          x={plot.x}
          y={0}
          width={plot.w}
          height={size.h}
          fill="transparent"
          className="rft-hit"
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          onPointerLeave={onPointerLeave}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setHoverX(null)}
        />
      </svg>

      {hover && (
        <div className="rft-tooltip" style={{ left: tipLeft, top: tipTop, width: tooltipW }} role="status">
          <div className="rft-tooltip-x">
            {(xFormat ?? formatX)(hover.x)}
            <span>{hover.projected ? "PROJECTED" : hover.actual ? "ACTUAL" : "FITTED"}</span>
          </div>
          {hover.actual && (
            <div className="rft-tooltip-row">
              <span>Actual</span>
              <b title={formatExact(hover.actual.y)}>
                {formatCompact(hover.actual.y)}
                {unit ? ` ${unit}` : ""}
              </b>
            </div>
          )}
          <div className="rft-tooltip-row">
            <span>{fitLabel ?? (hover.projected ? "Projected" : "Fitted")}</span>
            <b title={formatExact(hover.fitted)}>
              {formatCompact(hover.fitted)}
              {unit ? ` ${unit}` : ""}
            </b>
          </div>
          {hover.band && (
            <div className="rft-tooltip-row is-band">
              <span>95% band</span>
              <b>
                {formatCompact(hover.band.low)}–{formatCompact(hover.band.high)}
              </b>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
