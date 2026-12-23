import type { Band, Fit, FitResult, ModelId, NoFit, Point } from "./types";
import { div, finite, isFiniteNumber, safeExp } from "./safe";
import { ols, rSquared, residualSD, sse } from "./stats";
import { formatSig, formatX } from "./format";

const LN2 = Math.LN2;

function noFit(model: ModelId, reason: string): NoFit {
  return { ok: false, model, reason };
}

/** Validate generic preconditions shared by every model. */
function precheck(model: ModelId, points: readonly Point[]): NoFit | Point[] {
  const clean = points.filter((p) => isFiniteNumber(p.x) && isFiniteNumber(p.y));
  if (clean.length < 3) return noFit(model, "Needs at least 3 valid points");
  const xs = clean.map((p) => p.x);
  if (Math.max(...xs) - Math.min(...xs) <= 0) return noFit(model, "Needs at least two distinct x values");
  return [...clean].sort((a, b) => a.x - b.x);
}

/** Residual SD of ln(y) − ln(ŷ) for strictly positive data. */
function logSD(pts: readonly Point[], predict: (x: number) => number): number {
  let s = 0;
  for (const p of pts) {
    const f = predict(p.x);
    if (!(f > 0) || !(p.y > 0)) return 0;
    s += (Math.log(p.y) - Math.log(f)) ** 2;
  }
  const dof = pts.length > 2 ? pts.length - 2 : pts.length;
  const v = Math.sqrt(div(s, dof, 0));
  return Number.isFinite(v) ? v : 0;
}

function signed(v: number): string {
  return v < 0 ? `− ${formatSig(-v)}` : `+ ${formatSig(v)}`;
}

function tLabel(origin: number): string {
  if (origin === 0) return "t = x";
  return origin < 0 ? `t = x + ${formatX(-origin)}` : `t = x − ${formatX(origin)}`;
}

function finalize(
  model: ModelId,
  pts: Point[],
  rawPredict: (x: number) => number,
  nParams: number,
  rest: Omit<FitResult, "ok" | "model" | "predict" | "r2" | "residualSD">,
): FitResult | NoFit {
  const predict = (x: number) => finite(rawPredict(x), 0);
  for (const p of pts) {
    if (!Number.isFinite(rawPredict(p.x))) return noFit(model, "Fit is numerically unstable for this data");
  }
  for (const v of Object.values(rest.params)) {
    if (!Number.isFinite(v)) return noFit(model, "Fit is numerically unstable for this data");
  }
  return {
    ok: true,
    model,
    predict,
    r2: rSquared(pts, predict),
    residualSD: residualSD(pts, predict, nParams),
    ...rest,
  };
}

/** Linear: y = a + b·t, t = x − x₀ (ordinary least squares). */
export function fitLinear(points: readonly Point[]): Fit {
  const pts = precheck("linear", points);
  if (!Array.isArray(pts)) return pts;
  const origin = pts[0].x;
  const r = ols(
    pts.map((p) => p.x - origin),
    pts.map((p) => p.y),
  );
  if (!r.ok) return noFit("linear", "Linear regression failed");
  const { slope, intercept } = r;
  return finalize("linear", pts, (x) => intercept + slope * (x - origin), 2, {
    params: { slope, intercept },
    equation: `y = ${formatSig(slope)}t ${signed(intercept)}, ${tLabel(origin)}`,
    doublingTime: null,
    growthKind: null,
    origin,
  });
}

/** Exponential: y = a·e^(b·t), least squares on ln(y). Requires every y > 0. */
export function fitExponential(points: readonly Point[]): Fit {
  const pts = precheck("exponential", points);
  if (!Array.isArray(pts)) return pts;
  if (pts.some((p) => p.y <= 0)) return noFit("exponential", "Requires all values > 0");
  const origin = pts[0].x;
  const r = ols(
    pts.map((p) => p.x - origin),
    pts.map((p) => Math.log(p.y)),
  );
  if (!r.ok) return noFit("exponential", "Exponential regression failed");
  const rate = r.slope;
  const a = Math.exp(r.intercept);
  if (!Number.isFinite(a) || a <= 0) return noFit("exponential", "Exponential regression failed");
  const abs = Math.abs(rate);
  const doubling = abs > 1e-12 ? div(LN2, abs, NaN) : NaN;
  const expPredict = (x: number) => a * safeExp(rate * (x - origin));
  return finalize("exponential", pts, expPredict, 2, {
    logResidualSD: logSD(pts, expPredict),
    params: { a, rate },
    equation: `y = ${formatSig(a)}·e^(${formatSig(rate)}t), ${tLabel(origin)}`,
    doublingTime: Number.isFinite(doubling) ? doubling : null,
    growthKind: Number.isFinite(doubling) ? (rate > 0 ? "doubling" : "halving") : null,
    origin,
  });
}

/**
 * Power law: y = a·t^b with t = x − x₀ + 1 (elapsed x-units, so t ≥ 1 on the data).
 * Least squares on ln(y) vs ln(t). Requires every y > 0.
 */
export function fitPowerLaw(points: readonly Point[]): Fit {
  const pts = precheck("power", points);
  if (!Array.isArray(pts)) return pts;
  if (pts.some((p) => p.y <= 0)) return noFit("power", "Requires all values > 0");
  const origin = pts[0].x - 1;
  const r = ols(
    pts.map((p) => Math.log(p.x - origin)),
    pts.map((p) => Math.log(p.y)),
  );
  if (!r.ok) return noFit("power", "Power-law regression failed");
  const b = r.slope;
  const lnA = r.intercept;
  const a = Math.exp(lnA);
  if (!Number.isFinite(a) || a <= 0) return noFit("power", "Power-law regression failed");
  const tLast = pts[pts.length - 1].x - origin;
  const abs = Math.abs(b);
  let doubling: number | null = null;
  if (abs > 1e-9) {
    const factor = Math.pow(2, 1 / abs);
    const d = tLast * factor - tLast;
    if (Number.isFinite(d) && d > 0) doubling = d;
  }
  const predict = (x: number) => {
    const t = x - origin;
    if (!(t > 0)) return 0;
    return safeExp(lnA + b * Math.log(t));
  };
  return finalize("power", pts, predict, 2, {
    logResidualSD: logSD(pts, predict),
    params: { a, exponent: b },
    equation: `y = ${formatSig(a)}·t^${formatSig(b)}, ${tLabel(origin)}`,
    doublingTime: doubling,
    growthKind: doubling === null ? null : b > 0 ? "doubling" : "halving",
    origin,
  });
}

interface LogitFit {
  L: number;
  k: number;
  c: number;
  err: number;
}

function logisticPredict(L: number, k: number, c: number, t: number): number {
  return L / (1 + safeExp(-(k * t + c)));
}

/** Linearised logistic fit for a fixed carrying capacity L. */
function logitAt(L: number, pts: readonly Point[], origin: number): LogitFit | null {
  const ts: number[] = [];
  const zs: number[] = [];
  for (const p of pts) {
    if (p.y > 0 && p.y < L) {
      const z = Math.log(p.y / (L - p.y));
      if (Number.isFinite(z)) {
        ts.push(p.x - origin);
        zs.push(z);
      }
    }
  }
  if (ts.length < 2) return null;
  const r = ols(ts, zs);
  if (!r.ok) return null;
  const err = sse(pts, (x) => logisticPredict(L, r.slope, r.intercept, x - origin));
  if (!Number.isFinite(err)) return null;
  return { L, k: r.slope, c: r.intercept, err };
}

/**
 * Logistic (S-curve): y = L / (1 + e^(−(k·t + c))).
 * Carrying capacity L found by a log-spaced grid search from just above max(y)
 * to 1000× max(y), each candidate scored by SSE in original space, then refined
 * with a golden-section search on ln L around the best grid cell.
 */
export function fitLogistic(points: readonly Point[]): Fit {
  const pts = precheck("logistic", points);
  if (!Array.isArray(pts)) return pts;
  const positive = pts.filter((p) => p.y > 0);
  if (positive.length < 3) return noFit("logistic", "Needs at least 3 positive values");
  const maxY = Math.max(...positive.map((p) => p.y));
  if (!(maxY > 0) || !Number.isFinite(maxY)) return noFit("logistic", "Logistic fit failed");
  const origin = pts[0].x;

  const lnLo = Math.log(maxY * 1.0005);
  const lnHi = Math.log(maxY * 1000);
  const N = 160;
  const grid: (LogitFit | null)[] = [];
  let bestIdx = -1;
  for (let i = 0; i < N; i++) {
    const L = Math.exp(lnLo + ((lnHi - lnLo) * i) / (N - 1));
    const f = logitAt(L, pts, origin);
    grid.push(f);
    if (f && (bestIdx < 0 || f.err < (grid[bestIdx] as LogitFit).err)) bestIdx = i;
  }
  if (bestIdx < 0) return noFit("logistic", "Logistic fit failed");
  let best = grid[bestIdx] as LogitFit;

  // Golden-section refinement on ln L within the neighbouring grid cells.
  const step = (lnHi - lnLo) / (N - 1);
  let a = Math.max(lnLo, lnLo + step * (bestIdx - 1));
  let b = Math.min(lnHi, lnLo + step * (bestIdx + 1));
  const g = (Math.sqrt(5) - 1) / 2;
  const score = (lnL: number) => {
    const f = logitAt(Math.exp(lnL), pts, origin);
    if (f && f.err < best.err) best = f;
    return f ? f.err : Infinity;
  };
  let c1 = b - g * (b - a);
  let c2 = a + g * (b - a);
  let f1 = score(c1);
  let f2 = score(c2);
  for (let i = 0; i < 80 && b - a > 1e-12; i++) {
    if (f1 <= f2) {
      b = c2;
      c2 = c1;
      f2 = f1;
      c1 = b - g * (b - a);
      f1 = score(c1);
    } else {
      a = c1;
      c1 = c2;
      f1 = f2;
      c2 = a + g * (b - a);
      f2 = score(c2);
    }
  }

  const { L, k, c } = best;
  if (![L, k, c].every(Number.isFinite) || L <= 0) return noFit("logistic", "Logistic fit failed");
  const midpoint = Math.abs(k) > 1e-12 ? -c / k : 0;
  const lastX = pts[pts.length - 1].x;
  const yLast = logisticPredict(L, k, c, lastX - origin);
  // Local (instantaneous) doubling time at the last point: r = k·(1 − y/L).
  const localRate = k * (1 - yLast / L);
  const dt = Math.abs(localRate) > 1e-12 ? LN2 / Math.abs(localRate) : NaN;
  return finalize("logistic", pts, (x) => logisticPredict(L, k, c, x - origin), 3, {
    params: { L, k, c, midpoint: Number.isFinite(midpoint) ? midpoint : 0 },
    equation: `y = ${formatSig(L)} / (1 + e^(−${formatSig(k)}(t ${signed(-midpoint)}))), ${tLabel(origin)}`.replace(
      "−-",
      "",
    ),
    doublingTime: Number.isFinite(dt) ? dt : null,
    growthKind: Number.isFinite(dt) ? (localRate > 0 ? "doubling" : "halving") : null,
    asymptote: L,
    origin,
  });
}

export const FITTERS: Record<ModelId, (points: readonly Point[]) => Fit> = {
  linear: fitLinear,
  exponential: fitExponential,
  logistic: fitLogistic,
  power: fitPowerLaw,
};

/** Fit all four models at once (used for the live R² pills). */
export function fitAll(points: readonly Point[]): Record<ModelId, Fit> {
  return {
    linear: fitLinear(points),
    exponential: fitExponential(points),
    logistic: fitLogistic(points),
    power: fitPowerLaw(points),
  };
}

/**
 * Residual-based 95% band, returned in original value space.
 * Additive models (linear, logistic):
 *   half-width = 1.96 · residualSD · √(1 + max(0, x − lastX) / span).
 * Log-linear models (exponential, power law) were fitted on ln(y), so their
 * residuals are multiplicative: ŷ · e^(±1.96 · sd(ln residuals) · √(1 + Δx / span)).
 */
export function confidenceBand(fit: FitResult, points: readonly Point[], x: number): Band {
  const center = fit.predict(x);
  if (points.length === 0) return { low: center, high: center };
  let first = Infinity;
  let last = -Infinity;
  for (const p of points) {
    if (p.x < first) first = p.x;
    if (p.x > last) last = p.x;
  }
  const span = last - first > 0 ? last - first : 1;
  const dist = Math.max(0, x - last);
  const widen = Math.sqrt(1 + dist / span);
  if (fit.logResidualSD !== undefined && center > 0) {
    const h = Math.min(600, 1.96 * fit.logResidualSD * widen);
    return { low: finite(center * Math.exp(-h)), high: finite(center * Math.exp(h)) };
  }
  const half = finite(1.96 * fit.residualSD * widen, 0);
  return { low: finite(center - half), high: finite(center + half) };
}
