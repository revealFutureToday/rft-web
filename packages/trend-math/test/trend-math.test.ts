import { describe, expect, it } from "vitest";
import {
  assessExtrapolation,
  confidenceBand,
  fitAll,
  fitExponential,
  fitLinear,
  fitLogistic,
  fitPowerLaw,
  formatCompact,
  horizonBounds,
  parseSeries,
  type Fit,
  type FitResult,
  type Point,
} from "../src";

function ok(fit: Fit): FitResult {
  if (!fit.ok) throw new Error(`expected a fit, got no-fit: ${fit.reason}`);
  return fit;
}

function allFinite(fit: FitResult, xs: number[]) {
  for (const x of xs) {
    expect(Number.isFinite(fit.predict(x))).toBe(true);
  }
  expect(Number.isFinite(fit.r2)).toBe(true);
  expect(Number.isFinite(fit.residualSD)).toBe(true);
  for (const v of Object.values(fit.params)) expect(Number.isFinite(v)).toBe(true);
}

describe("exponential fit", () => {
  it("recovers rate and doubling time of y = 3·e^(0.25x)", () => {
    const pts: Point[] = Array.from({ length: 12 }, (_, x) => ({ x, y: 3 * Math.exp(0.25 * x) }));
    const fit = ok(fitExponential(pts));
    expect(fit.params.rate).toBeCloseTo(0.25, 9);
    expect(fit.params.a).toBeCloseTo(3, 9);
    expect(fit.doublingTime).toBeCloseTo(Math.LN2 / 0.25, 6);
    expect(fit.growthKind).toBe("doubling");
    expect(fit.r2).toBeCloseTo(1, 9);
    expect(fit.predict(20)).toBeCloseTo(3 * Math.exp(5), 6);
  });

  it("recovers an exact doubling series 1,2,4,8,16,32", () => {
    const pts = [1, 2, 4, 8, 16, 32].map((y, i) => ({ x: 2000 + i, y }));
    const fit = ok(fitExponential(pts));
    expect(fit.doublingTime).toBeCloseTo(1, 9);
    expect(fit.params.rate).toBeCloseTo(Math.LN2, 9);
  });

  it("reports a halving time for decaying series", () => {
    const pts = [64, 32, 16, 8, 4].map((y, i) => ({ x: i * 2, y }));
    const fit = ok(fitExponential(pts));
    expect(fit.growthKind).toBe("halving");
    expect(fit.doublingTime).toBeCloseTo(2, 9);
  });

  it("never overflows far in the future", () => {
    const pts = [1e17, 1e18, 2e19, 1e21, 3e23, 2e24, 4e25].map((y, i) => ({ x: 2012 + 2 * i, y }));
    const fit = ok(fitExponential(pts));
    allFinite(fit, [2024, 2100, 3000, 1e6, -1e6]);
  });
});

describe("logistic fit", () => {
  const L = 100;
  const k = 0.4;
  const pts: Point[] = Array.from({ length: 21 }, (_, x) => ({ x, y: L / (1 + Math.exp(-k * (x - 10))) }));

  it("finds the carrying capacity and saturates", () => {
    const fit = ok(fitLogistic(pts));
    expect(fit.asymptote).toBeDefined();
    expect(Math.abs((fit.asymptote as number) - L) / L).toBeLessThan(0.01);
    expect(fit.params.k).toBeCloseTo(k, 2);
    expect(fit.r2).toBeGreaterThan(0.9999);
    const far = fit.predict(500);
    expect(far).toBeLessThanOrEqual(L * 1.001);
    expect(far).toBeGreaterThan(L * 0.99);
    // monotone approach to L
    let prev = -Infinity;
    for (let x = 0; x <= 200; x += 5) {
      const v = fit.predict(x);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v).toBeLessThanOrEqual((fit.asymptote as number) + 1e-9);
      prev = v;
    }
  });

  it("stays finite on noisy and degenerate input", () => {
    const flat = ok(fitLogistic([{ x: 1, y: 5 }, { x: 2, y: 5 }, { x: 3, y: 5 }]));
    allFinite(flat, [0, 10, 1e9]);
    const noisy = ok(fitLogistic([3, 1, 4, 1, 5, 9, 2, 6].map((y, i) => ({ x: 2000 + i, y }))));
    allFinite(noisy, [2000, 2050, 1e7]);
    const neg = fitLogistic([{ x: 1, y: -1 }, { x: 2, y: -2 }, { x: 3, y: -3 }]);
    expect(neg.ok).toBe(false);
  });
});

describe("parser", () => {
  it("strips headers, currency, thousands commas, % and handles tabs", () => {
    const text = [
      "Year,Revenue",
      '2019,"$1,234.50"',
      "2020\t45%",
      "2021\t€2,000",
      "2018 £10",
      "",
      "2022, 3,500",
    ].join("\n");
    const r = parseSeries(text);
    expect(r.errors).toEqual([]);
    expect(r.invalidLines).toEqual([]);
    expect(r.points).toEqual([
      { x: 2018, y: 10 },
      { x: 2019, y: 1234.5 },
      { x: 2020, y: 45 },
      { x: 2021, y: 2000 },
      { x: 2022, y: 3500 },
    ]);
    expect(r.fittable).toBe(true);
    expect(r.hasNonPositive).toBe(false);
  });

  it("parses plain CSV with unquoted thousands in the value column", () => {
    const r = parseSeries("x,y\n2010,1,234.50\n2011,40\n2012,100");
    expect(r.points.map((p) => p.y)).toEqual([1234.5, 40, 100]);
  });

  it("reports invalid rows and too-few points", () => {
    const r = parseSeries("year value\n2010 5\nfoo bar\n2012 7");
    expect(r.points).toHaveLength(2);
    expect(r.invalidLines).toEqual([2]);
    expect(r.fittable).toBe(false);
    expect(r.errors.some((e) => e.includes("at least 3"))).toBe(true);
  });
});

describe("non-positive values", () => {
  const pts = [
    { x: 1, y: 2 },
    { x: 2, y: 0 },
    { x: 3, y: -1 },
    { x: 4, y: 5 },
  ];
  it("flags hasNonPositive", () => {
    expect(parseSeries("1,2\n2,0\n3,-1\n4,5").hasNonPositive).toBe(true);
  });
  it("exponential and power law refuse gracefully", () => {
    const e = fitExponential(pts);
    const p = fitPowerLaw(pts);
    expect(e.ok).toBe(false);
    expect(p.ok).toBe(false);
    if (!e.ok) expect(e.reason).toMatch(/> 0/);
    const all = fitAll(pts);
    expect(all.linear.ok).toBe(true);
    expect(all.exponential.ok).toBe(false);
    expect(all.power.ok).toBe(false);
  });
});

describe("confidence band", () => {
  it("widens with distance beyond the last x", () => {
    const pts = [3, 5, 4, 8, 9, 12, 11, 15].map((y, i) => ({ x: 2010 + i, y }));
    const fit = ok(fitLinear(pts));
    const lastX = 2017;
    const near = confidenceBand(fit, pts, lastX + 2);
    const far = confidenceBand(fit, pts, lastX + 20);
    expect(far.high - far.low).toBeGreaterThan(near.high - near.low);
    expect(near.low).toBeLessThan(fit.predict(lastX + 2));
    expect(near.high).toBeGreaterThan(fit.predict(lastX + 2));
  });
});

describe("linear fit", () => {
  it("gives R² = 1 on a perfect line", () => {
    const pts = Array.from({ length: 10 }, (_, i) => ({ x: 1990 + i, y: 2.5 * i - 7 }));
    const fit = ok(fitLinear(pts));
    expect(Math.abs(fit.r2 - 1)).toBeLessThan(1e-9);
    expect(fit.params.slope).toBeCloseTo(2.5, 9);
    expect(fit.doublingTime).toBeNull();
  });
});

describe("power law & helpers", () => {
  it("recovers an exponent", () => {
    const pts = Array.from({ length: 10 }, (_, i) => ({ x: 2000 + i, y: 4 * Math.pow(i + 1, 1.5) }));
    const fit = ok(fitPowerLaw(pts));
    expect(fit.params.exponent).toBeCloseTo(1.5, 9);
    expect(fit.doublingTime).toBeGreaterThan(0);
  });

  it("horizon bounds and warning logic", () => {
    const pts = [1, 2, 4, 8].map((y, i) => ({ x: 2020 + i, y }));
    expect(horizonBounds(pts)).toEqual({ min: 2024, max: 2073 });
    const fit = fitExponential(pts);
    expect(assessExtrapolation(pts, fit, 2025).show).toBe(false);
    const w = assessExtrapolation(pts, fit, 2033);
    expect(w.show).toBe(true);
    expect(w.multiple).toBeCloseTo(1024, 3);
    expect(assessExtrapolation(pts, fitLinear(pts), 2033).show).toBe(false);
  });

  it("formats compact numbers", () => {
    expect(formatCompact(1859)).toBe("1.86K");
    expect(formatCompact(2.5e9)).toBe("2.50B".replace(/0B$/, "B"));
    expect(formatCompact(12)).toBe("12");
  });
});

describe("log-linear band", () => {
  it("is multiplicative, positive and widens for growth series", () => {
    const pts = [40, 71, 102, 139, 177, 227, 296, 390, 480, 586].map((y, i) => ({ x: 2010 + i, y }));
    const fit = ok(fitExponential(pts));
    const near = confidenceBand(fit, pts, 2021);
    const far = confidenceBand(fit, pts, 2039);
    expect(near.low).toBeGreaterThan(0);
    expect(far.high - far.low).toBeGreaterThan(near.high - near.low);
    expect(far.high / fit.predict(2039)).toBeGreaterThan(near.high / fit.predict(2021));
  });
});
