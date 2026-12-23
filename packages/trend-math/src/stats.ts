import type { Point } from "./types";
import { div } from "./safe";

export interface OLS {
  slope: number;
  intercept: number;
  ok: boolean;
}

/** Ordinary least squares y = intercept + slope·x. */
export function ols(xs: readonly number[], ys: readonly number[]): OLS {
  const n = xs.length;
  if (n < 2 || ys.length !== n) return { slope: 0, intercept: 0, ok: false };
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    sxx += dx * dx;
    sxy += dx * (ys[i] - my);
  }
  if (!(sxx > 0) || !Number.isFinite(sxx) || !Number.isFinite(sxy)) {
    return { slope: 0, intercept: 0, ok: false };
  }
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const ok = Number.isFinite(slope) && Number.isFinite(intercept);
  return { slope: ok ? slope : 0, intercept: ok ? intercept : 0, ok };
}

/** Sum of squared errors in original space. Returns Infinity if any prediction is non-finite. */
export function sse(points: readonly Point[], predict: (x: number) => number): number {
  let s = 0;
  for (const p of points) {
    const r = p.y - predict(p.x);
    s += r * r;
  }
  return Number.isFinite(s) ? s : Infinity;
}

export function rSquared(points: readonly Point[], predict: (x: number) => number): number {
  const n = points.length;
  if (n === 0) return 0;
  const mean = points.reduce((a, p) => a + p.y, 0) / n;
  let ssTot = 0;
  for (const p of points) ssTot += (p.y - mean) ** 2;
  const ssRes = sse(points, predict);
  if (!Number.isFinite(ssRes)) return -1;
  if (!(ssTot > 0)) return ssRes === 0 ? 1 : 0;
  const r2 = 1 - div(ssRes, ssTot, Infinity);
  // Keep the value finite and in a sane display range.
  return Number.isFinite(r2) ? Math.max(-1, Math.min(1, r2)) : -1;
}

export function residualSD(points: readonly Point[], predict: (x: number) => number, nParams: number): number {
  const n = points.length;
  const s = sse(points, predict);
  if (!Number.isFinite(s)) return 0;
  const dof = n - nParams > 0 ? n - nParams : n;
  const v = Math.sqrt(div(s, dof, 0));
  return Number.isFinite(v) ? v : 0;
}
