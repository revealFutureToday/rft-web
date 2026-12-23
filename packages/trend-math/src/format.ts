/** Format a number with ~3 significant figures, switching to e-notation when very large/small. */
export function formatSig(v: number, sig = 3): string {
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1e6 || a < 1e-3) {
    const [m, e] = v.toExponential(sig - 1).split("e");
    return `${trimZeros(m)}e${Number(e)}`;
  }
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(a)));
  return trimZeros(v.toFixed(Math.min(digits, 6)));
}

function trimZeros(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

const SUFFIXES: [number, string][] = [
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

/** Abbreviate large values with K/M/B/T; beyond 1000T fall back to e-notation. */
export function formatCompact(v: number): string {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a >= 1e15) return formatSig(v, 3);
  for (const [base, suf] of SUFFIXES) {
    if (a >= base) {
      const scaled = v / base;
      const s = Math.abs(scaled) >= 100 ? scaled.toFixed(0) : Math.abs(scaled) >= 10 ? scaled.toFixed(1) : scaled.toFixed(2);
      return `${trimZeros(s)}${suf}`;
    }
  }
  if (a === 0) return "0";
  if (a < 0.01) return formatSig(v, 3);
  return trimZeros(v.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : 2));
}

/** Full-precision readable number for titles/tooltips. */
export function formatExact(v: number): string {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a >= 1e21 || (a > 0 && a < 1e-6)) return v.toExponential(4);
  return v.toLocaleString("en-US", { maximumFractionDigits: a >= 100 ? 0 : a >= 1 ? 2 : 6 });
}

/** Format an x value (years shown as integers). */
export function formatX(x: number): string {
  if (!Number.isFinite(x)) return "—";
  return Number.isInteger(x) ? String(x) : formatSig(x, 5);
}
