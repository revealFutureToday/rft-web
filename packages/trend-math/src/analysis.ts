import type { Fit, Point } from "./types";
import { div } from "./safe";

/** Typical spacing between x values (1 for integer data such as years). */
export function inferStep(points: readonly Point[]): number {
  if (points.length < 2) return 1;
  if (points.every((p) => Number.isInteger(p.x))) return 1;
  const diffs: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const d = points[i].x - points[i - 1].x;
    if (d > 0) diffs.push(d);
  }
  if (!diffs.length) return 1;
  diffs.sort((a, b) => a - b);
  return diffs[Math.floor(diffs.length / 2)];
}

/** True when x values look like calendar years. */
export function isYearSeries(points: readonly Point[]): boolean {
  return points.length > 0 && points.every((p) => Number.isInteger(p.x) && p.x >= 1000 && p.x <= 3000);
}

export interface SeriesExtent {
  firstX: number;
  lastX: number;
  span: number;
  lastY: number;
}

export function extent(points: readonly Point[]): SeriesExtent {
  if (!points.length) return { firstX: 0, lastX: 0, span: 0, lastY: 0 };
  const firstX = points[0].x;
  const last = points[points.length - 1];
  return { firstX, lastX: last.x, span: last.x - firstX, lastY: last.y };
}

/** Slider bounds per DESIGN §8: lastX+1 … max(lastX+50, lastX+3·span). */
export function horizonBounds(points: readonly Point[]): { min: number; max: number } {
  const { lastX, span } = extent(points);
  const step = inferStep(points);
  return { min: lastX + step, max: lastX + Math.max(50 * step, 3 * span) };
}

export interface NaiveWarning {
  show: boolean;
  span: number;
  horizon: number;
  multiple: number;
}

/**
 * DESIGN §9: shown only for the exponential model when either
 * (n ≤ 5 or span ≤ 5) and horizon > 2× span, or projected > 100× last value.
 */
export function assessExtrapolation(points: readonly Point[], fit: Fit, targetX: number): NaiveWarning {
  const { lastX, span, lastY } = extent(points);
  const horizon = targetX - lastX;
  if (!fit.ok || fit.model !== "exponential" || points.length === 0) {
    return { show: false, span, horizon, multiple: 1 };
  }
  const projected = fit.predict(targetX);
  const multiple = lastY > 0 ? div(projected, lastY, 1) : 1;
  const shortSeries = points.length <= 5 || span <= 5;
  const cond1 = shortSeries && horizon > 2 * span;
  const cond2 = lastY > 0 && projected > 100 * lastY;
  return { show: cond1 || cond2, span, horizon, multiple };
}
