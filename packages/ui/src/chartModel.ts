import { confidenceBand, formatCompact, formatX, inferStep, type Fit, type FitResult, type ModelId, type Point } from "@rft/trend-math";

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ChartInput {
  points: readonly Point[];
  fits: Partial<Record<ModelId, Fit>>;
  activeModel: ModelId;
  targetX: number;
  showBand: boolean;
  logScale: boolean;
  compareAll: boolean;
  width: number;
  height: number;
  padding?: Partial<Padding>;
  /** Override x tick labels (e.g. dates for market series). Defaults to formatX. */
  xFormat?: (x: number) => string;
}

export interface Tick {
  value: number;
  px: number;
  label: string;
}

export type XY = [number, number];

export interface CurveGeometry {
  model: ModelId;
  hist: XY[];
  proj: XY[];
}

export interface ChartModel {
  width: number;
  height: number;
  plot: { x: number; y: number; w: number; h: number };
  xDomain: [number, number];
  yDomain: [number, number];
  logScale: boolean;
  sx: (x: number) => number;
  sy: (y: number) => number;
  invertX: (px: number) => number;
  xTicks: Tick[];
  yTicks: Tick[];
  firstX: number;
  lastX: number;
  lastXpx: number;
  step: number;
  dots: { x: number; y: number; px: number; py: number }[];
  active: (CurveGeometry & { band: { upper: XY[]; lower: XY[] } | null; end: { x: number; y: number; px: number; py: number } }) | null;
  others: CurveGeometry[];
  activeFit: FitResult | null;
}

export const SAMPLES = 96;

const DEFAULT_PAD: Padding = { top: 22, right: 22, bottom: 30, left: 58 };

function niceStep(range: number, target: number): number {
  if (!(range > 0) || !Number.isFinite(range)) return 1;
  const raw = range / Math.max(1, target);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

function linspace(a: number, b: number, n: number): number[] {
  if (n <= 1) return [a];
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(a + ((b - a) * i) / (n - 1));
  return out;
}

const fin = (v: number, fb = 0) => (Number.isFinite(v) ? v : fb);

/** Pure geometry for the trend chart — shared by the SVG renderer and PNG export. */
export function buildChartModel(input: ChartInput): ChartModel {
  const { points, fits, activeModel, showBand, compareAll, width, height } = input;
  const pad: Padding = { ...DEFAULT_PAD, ...input.padding };
  const plot = {
    x: pad.left,
    y: pad.top,
    w: Math.max(10, width - pad.left - pad.right),
    h: Math.max(10, height - pad.top - pad.bottom),
  };
  const firstX = points.length ? points[0].x : 0;
  const lastX = points.length ? points[points.length - 1].x : 1;
  const step = inferStep(points);
  const targetX = Math.max(input.targetX, lastX + step * 0.001);
  const xDomain: [number, number] = [firstX, targetX > firstX ? targetX : firstX + 1];

  const active = fits[activeModel];
  const activeFit = active && active.ok ? active : null;

  const histXs = linspace(firstX, lastX, SAMPLES);
  const projXs = linspace(lastX, xDomain[1], SAMPLES);
  const bandXs = linspace(firstX, xDomain[1], SAMPLES * 2);

  // y domain from data + active fit (+ band)
  const vals: number[] = points.map((p) => p.y);
  let bandRaw: { x: number; low: number; high: number }[] = [];
  if (activeFit) {
    for (const x of histXs) vals.push(activeFit.predict(x));
    for (const x of projXs) vals.push(activeFit.predict(x));
    if (showBand) {
      bandRaw = bandXs.map((x) => ({ x, ...confidenceBand(activeFit, points, x) }));
      for (const b of bandRaw) vals.push(b.low, b.high);
    }
  }
  const finiteVals = vals.filter(Number.isFinite);
  const positive = finiteVals.filter((v) => v > 0);
  const logScale = input.logScale && positive.length > 0 && points.every((p) => p.y > 0);

  let yDomain: [number, number];
  const yTicks: Tick[] = [];
  let sy: (y: number) => number;
  if (logScale) {
    // Ignore band lows below the data floor when choosing the decade range, so a
    // wide band can't squash the chart into a sliver.
    const dataMin = Math.min(...points.map((p) => p.y));
    const lowFloor = dataMin / 1e3;
    const minPos = Math.max(Math.min(...positive), lowFloor);
    const maxPos = Math.max(...positive);
    let lo = Math.floor(Math.log10(minPos));
    let hi = Math.ceil(Math.log10(maxPos));
    if (hi <= lo) hi = lo + 1;
    lo = Math.max(lo, -300);
    hi = Math.min(hi, 300);
    yDomain = [Math.pow(10, lo), Math.pow(10, hi)];
    const decades = hi - lo;
    const every = Math.max(1, Math.ceil(decades / 7));
    const loL = lo;
    const span = hi - lo;
    sy = (y: number) => {
      const l = y > 0 ? Math.log10(y) : loL - 1;
      return fin(plot.y + plot.h - ((Math.max(loL - 1, Math.min(hi + 1, l)) - loL) / span) * plot.h, plot.y + plot.h);
    };
    for (let d = lo; d <= hi; d += every) {
      const v = Math.pow(10, d);
      yTicks.push({ value: v, px: sy(v), label: formatCompact(v) });
    }
  } else {
    let mn = finiteVals.length ? Math.min(...finiteVals) : 0;
    let mx = finiteVals.length ? Math.max(...finiteVals) : 1;
    // Anchor at zero for positive data (unless band lows dip negative).
    if (mn > 0) mn = 0;
    if (mx <= mn) mx = mn + 1;
    const stepY = niceStep(mx - mn, 5);
    const lo = Math.floor(mn / stepY) * stepY;
    const hi = Math.ceil((mx + (mx - mn) * 0.04) / stepY) * stepY;
    yDomain = [lo, hi > lo ? hi : lo + stepY];
    const range = yDomain[1] - yDomain[0];
    sy = (y: number) => {
      const c = Math.max(yDomain[0] - range, Math.min(yDomain[1] + range, y));
      return fin(plot.y + plot.h - ((c - yDomain[0]) / range) * plot.h, plot.y + plot.h);
    };
    for (let v = yDomain[0]; v <= yDomain[1] + stepY * 1e-6; v += stepY) {
      const vv = Math.abs(v) < stepY * 1e-9 ? 0 : v;
      yTicks.push({ value: vv, px: sy(vv), label: formatCompact(vv) });
      if (yTicks.length > 20) break;
    }
  }

  const xRange = xDomain[1] - xDomain[0];
  const sx = (x: number) => fin(plot.x + ((x - xDomain[0]) / xRange) * plot.w, plot.x);
  const invertX = (px: number) => xDomain[0] + ((px - plot.x) / plot.w) * xRange;

  const xTicks: Tick[] = [];
  const xStepRaw = niceStep(xRange, Math.max(3, Math.floor(plot.w / 90)));
  const xStep = step >= 1 && Number.isInteger(step) ? Math.max(1, Math.round(xStepRaw)) : xStepRaw;
  for (let v = Math.ceil(xDomain[0] / xStep) * xStep; v <= xDomain[1] + 1e-9; v += xStep) {
    xTicks.push({ value: v, px: sx(v), label: (input.xFormat ?? formatX)(Number(v.toFixed(6))) });
    if (xTicks.length > 30) break;
  }

  const curve = (fit: FitResult): CurveGeometry => ({
    model: fit.model,
    hist: histXs.map((x) => [sx(x), sy(fit.predict(x))]),
    proj: projXs.map((x) => [sx(x), sy(fit.predict(x))]),
  });

  let activeGeom: ChartModel["active"] = null;
  if (activeFit) {
    const endY = activeFit.predict(targetX);
    activeGeom = {
      ...curve(activeFit),
      band:
        showBand && bandRaw.length
          ? {
              upper: bandRaw.map((b) => [sx(b.x), sy(b.high)] as XY),
              lower: bandRaw.map((b) => [sx(b.x), sy(logScale ? Math.max(b.low, yDomain[0] / 10) : b.low)] as XY),
            }
          : null,
      end: { x: targetX, y: endY, px: sx(targetX), py: sy(endY) },
    };
  }

  const others: CurveGeometry[] = [];
  if (compareAll) {
    for (const [id, f] of Object.entries(fits) as [ModelId, Fit | undefined][]) {
      if (id !== activeModel && f && f.ok) others.push(curve(f));
    }
  }

  return {
    width,
    height,
    plot,
    xDomain,
    yDomain,
    logScale,
    sx,
    sy,
    invertX,
    xTicks,
    yTicks,
    firstX,
    lastX,
    lastXpx: sx(lastX),
    step,
    dots: points.map((p) => ({ x: p.x, y: p.y, px: sx(p.x), py: sy(p.y) })),
    active: activeGeom,
    others,
    activeFit,
  };
}

/** Polyline path string ("M x y L x y …"). Fixed point count so CSS `d` transitions morph smoothly. */
export function pathFrom(pts: readonly XY[]): string {
  if (!pts.length) return "";
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) d += `L${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  return d;
}

export function bandPath(upper: readonly XY[], lower: readonly XY[]): string {
  if (!upper.length) return "";
  return `${pathFrom(upper)}${[...lower]
    .reverse()
    .map((p) => `L${p[0].toFixed(2)} ${p[1].toFixed(2)}`)
    .join("")}Z`;
}

/** Snap an x value to the nearest data step within [firstX, maxX]. */
export function snapX(x: number, firstX: number, maxX: number, step: number): number {
  const s = step > 0 ? step : 1;
  const snapped = firstX + Math.round((x - firstX) / s) * s;
  return Math.max(firstX, Math.min(maxX, snapped));
}
