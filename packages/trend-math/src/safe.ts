/** Largest magnitude any public function will ever return. */
export const MAX_ABS = 1e300;

/** Coerce any number into a finite value (NaN → fallback, ±Infinity → ±MAX_ABS). */
export function finite(v: number, fallback = 0): number {
  if (Number.isNaN(v)) return fallback;
  if (v > MAX_ABS) return MAX_ABS;
  if (v < -MAX_ABS) return -MAX_ABS;
  return v;
}

/** exp() with the exponent clamped so the result never overflows. */
export function safeExp(v: number): number {
  if (Number.isNaN(v)) return 0;
  return Math.exp(Math.max(-745, Math.min(690, v)));
}

export function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** Safe division: returns fallback when the result is not finite. */
export function div(a: number, b: number, fallback = 0): number {
  if (b === 0) return fallback;
  const r = a / b;
  return Number.isFinite(r) ? r : fallback;
}
