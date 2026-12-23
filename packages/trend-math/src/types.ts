export interface Point {
  x: number;
  y: number;
}

export type ModelId = "linear" | "exponential" | "logistic" | "power";

export const MODEL_IDS: readonly ModelId[] = ["linear", "exponential", "logistic", "power"] as const;

export type GrowthKind = "doubling" | "halving";

export interface FitResult {
  ok: true;
  model: ModelId;
  /** Model parameters (see each fit's docs for meaning). */
  params: Record<string, number>;
  /** Predicted value at x. Always finite. */
  predict: (x: number) => number;
  /** Coefficient of determination against the historical points (original space). */
  r2: number;
  /** Residual standard deviation in original value space. */
  residualSD: number;
  /**
   * Residual SD of ln(y) for the log-linear models (exponential, power law).
   * When present the 95% band is multiplicative (log-space residuals).
   */
  logResidualSD?: number;
  /** Human-readable equation. */
  equation: string;
  /** Doubling (or halving) time in x-units, or null when not meaningful. */
  doublingTime: number | null;
  /** Whether doublingTime is a doubling or a halving time. */
  growthKind: GrowthKind | null;
  /** Logistic carrying capacity. */
  asymptote?: number;
  /** Reference x used in the equation (t = x − origin). */
  origin: number;
}

export interface NoFit {
  ok: false;
  model: ModelId;
  reason: string;
}

export type Fit = FitResult | NoFit;

export interface ParseResult {
  points: Point[];
  errors: string[];
  hasNonPositive: boolean;
  /** 0-based line indices of rows that could not be parsed (headers excluded). */
  invalidLines: number[];
  /** True when at least 3 valid points were parsed. */
  fittable: boolean;
}

export interface Band {
  low: number;
  high: number;
}
