import { confidenceBand, type FitResult, type Point } from "@rft/trend-math";

function cell(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "";
  return Math.abs(v) >= 1e15 || (v !== 0 && Math.abs(v) < 1e-6) ? v.toExponential(6) : String(Number(v.toPrecision(10)));
}

/** CSV with columns year, actual_value, fitted_or_projected, ci_95_low, ci_95_high (DESIGN §11). */
export function buildCsv(points: readonly Point[], fit: FitResult, targetX: number, step: number): string {
  const xs = new Set<number>();
  const first = points[0]?.x ?? 0;
  const s = step > 0 ? step : 1;
  for (let i = 0, x = first; x <= targetX + s * 1e-9 && i < 100000; i++, x = first + i * s) {
    xs.add(Number(x.toPrecision(12)));
  }
  for (const p of points) xs.add(p.x);
  const actual = new Map(points.map((p) => [p.x, p.y]));
  const rows = ["year,actual_value,fitted_or_projected,ci_95_low,ci_95_high"];
  for (const x of [...xs].sort((a, b) => a - b)) {
    if (x > targetX + 1e-9) continue;
    const band = confidenceBand(fit, points, x);
    rows.push([cell(x), cell(actual.get(x) ?? null), cell(fit.predict(x)), cell(band.low), cell(band.high)].join(","));
  }
  return rows.join("\n") + "\n";
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugify(s: string): string {
  return (
    s
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .toLowerCase()
      .replace(/[\s_]+/g, "-")
      .slice(0, 48) || "series"
  );
}
