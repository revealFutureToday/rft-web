import {
  assessExtrapolation,
  extent,
  fitAll,
  formatCompact,
  formatExact,
  formatSig,
  formatX,
  horizonBounds,
  inferStep,
  isYearSeries,
  MODEL_IDS,
  type Fit,
  type FitResult,
  type ModelId,
  type NaiveWarning,
  type Point,
} from "@rft/trend-math";

export interface Kpis {
  projected: { value: number; text: string; exact: string; pct: number | null; pctText: string };
  doubling: { label: string; value: string; sub: string };
  r2: { value: number; text: string };
  equation: string;
}

export interface Derived {
  fits: Record<ModelId, Fit>;
  model: ModelId;
  fit: FitResult | null;
  hasNonPositive: boolean;
  step: number;
  years: boolean;
  unitShort: string;
  unitWord: string;
  bounds: { min: number; max: number };
  targetX: number;
  offset: number;
  firstX: number;
  lastX: number;
  span: number;
  lastY: number;
  kpis: Kpis | null;
  warning: NaiveWarning;
}

export function computeFits(points: readonly Point[]): Record<ModelId, Fit> {
  return fitAll(points);
}

/** Pick the requested model, or the best available fallback if it can't fit this data. */
export function effectiveModel(fits: Record<ModelId, Fit>, model: ModelId): ModelId {
  if (fits[model].ok) return model;
  for (const m of ["logistic", "linear", ...MODEL_IDS] as ModelId[]) if (fits[m].ok) return m;
  return model;
}

export function formatPct(pct: number | null): string {
  if (pct === null || !Number.isFinite(pct)) return "—";
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  const a = Math.abs(pct);
  if (a >= 10000) return `${sign}${formatCompact(a)}%`;
  return `${sign}${a >= 100 ? a.toFixed(0) : a.toFixed(1)}%`;
}

export function computeKpis(fit: FitResult, points: readonly Point[], targetX: number, unitWord: string): Kpis {
  const { lastY } = extent(points);
  const projected = fit.predict(targetX);
  const pct = lastY !== 0 ? ((projected - lastY) / Math.abs(lastY)) * 100 : null;
  const dt = (v: number | null) => (v === null ? "N/A" : `${formatSig(v, 3)} ${unitWord}`);

  let doubling: Kpis["doubling"];
  switch (fit.model) {
    case "linear":
      doubling = {
        label: "Doubling Time",
        value: "N/A",
        sub: `Constant ${fit.params.slope >= 0 ? "+" : "−"}${formatCompact(Math.abs(fit.params.slope))} per ${unitWord.replace(/s$/, "")}`,
      };
      break;
    case "exponential": {
      const rate = fit.params.rate;
      const perStep = (Math.exp(rate) - 1) * 100;
      doubling = {
        label: fit.growthKind === "halving" ? "Halving Time" : "Doubling Time",
        value: dt(fit.doublingTime),
        sub: `${formatPct(perStep)} per ${unitWord.replace(/s$/, "")}`,
      };
      break;
    }
    case "power":
      doubling = {
        label: fit.growthKind === "halving" ? "Halving Time" : "Doubling Time",
        value: dt(fit.doublingTime),
        sub: `at last data point · exponent ${formatSig(fit.params.exponent)}`,
      };
      break;
    case "logistic": {
      const L = fit.asymptote ?? fit.params.L;
      const reached = L !== 0 ? projected / L : 0;
      if (reached >= 0.8) {
        doubling = {
          label: "Asymptote",
          value: `${formatCompact(L)}`,
          sub: `Asymptote: ${formatCompact(L)} · ${Math.round(Math.min(1, reached) * 100)}% reached`,
        };
      } else {
        doubling = {
          label: fit.growthKind === "halving" ? "Halving Time" : "Doubling Time",
          value: dt(fit.doublingTime),
          sub: `Asymptote: ${formatCompact(L)}`,
        };
      }
      break;
    }
  }

  return {
    projected: {
      value: projected,
      text: formatCompact(projected),
      exact: formatExact(projected),
      pct,
      pctText: formatPct(pct),
    },
    doubling,
    // R² can be negative for log-fitted models judged in original space;
    // show the real value (e.g. -0.412), never a "< 0" placeholder.
    r2: { value: fit.r2, text: Number.isFinite(fit.r2) ? fit.r2.toFixed(3) : "—" },
    equation: fit.equation,
  };
}

export function derive(
  points: readonly Point[],
  fits: Record<ModelId, Fit>,
  requestedModel: ModelId,
  horizonOffset: number,
): Derived {
  const model = effectiveModel(fits, requestedModel);
  const f = fits[model];
  const fit = f.ok ? f : null;
  const step = inferStep(points);
  const years = isYearSeries(points);
  const { firstX, lastX, span, lastY } = extent(points);
  const bounds = horizonBounds(points);
  const rawTarget = lastX + horizonOffset;
  const snapped = bounds.min + Math.round((rawTarget - bounds.min) / step) * step;
  const targetX = Math.max(bounds.min, Math.min(bounds.max, snapped));
  const unitWord = years ? "yrs" : "units";
  return {
    fits,
    model,
    fit,
    hasNonPositive: points.some((p) => p.y <= 0),
    step,
    years,
    unitShort: years ? "Y" : "",
    unitWord,
    bounds,
    targetX,
    offset: targetX - lastX,
    firstX,
    lastX,
    span,
    lastY,
    kpis: fit ? computeKpis(fit, points, targetX, unitWord) : null,
    warning: assessExtrapolation(points, f, targetX),
  };
}

export { formatX, formatCompact };
