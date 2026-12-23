/**
 * World population model — UN World Population Prospects 2024 (medium variant),
 * anchor interpolation. This is a modelled estimate, not a count: the UN
 * publishes 1-January totals; everything between them is linear interpolation
 * at the year's net growth rate.
 *
 * Verified anchors (UN WPP 2024):
 *   1 Jan 2026 = 8,266,245,291
 *   1 Jan 2027 = 8,335,111,500
 * 2026 flows: births 132,503,469 · deaths 63,637,314 · net +68,866,209.
 */

export const ANCHOR_2026_MS = Date.UTC(2026, 0, 1);
export const ANCHOR_2027_MS = Date.UTC(2027, 0, 1);
export const POP_2026 = 8_266_245_291;
export const POP_2027 = 8_335_111_500;

const SECONDS_2026 = (ANCHOR_2027_MS - ANCHOR_2026_MS) / 1000; // 31,536,000 (2026 is not a leap year)

export const NET_PER_SEC = (POP_2027 - POP_2026) / SECONDS_2026; // ≈ 2.184
export const BIRTHS_2026 = 132_503_469;
export const DEATHS_2026 = 63_637_314;
export const BIRTHS_PER_SEC = BIRTHS_2026 / SECONDS_2026; // ≈ 4.20
export const DEATHS_PER_SEC = DEATHS_2026 / SECONDS_2026; // ≈ 2.02

/** Interpolated population at a timestamp; outside 2026 the 2026 net rate is extrapolated. */
export function populationAt(ms: number): number {
  return POP_2026 + ((ms - ANCHOR_2026_MS) / 1000) * NET_PER_SEC;
}

export interface PopulationSnapshot {
  total: number;
  birthsToday: number;
  deathsToday: number;
  netToday: number;
  birthsYear: number;
  deathsYear: number;
  netYear: number;
}

export function populationSnapshot(nowMs: number): PopulationSnapshot {
  const d = new Date(nowMs);
  const startToday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const startYear = Date.UTC(d.getUTCFullYear(), 0, 1);
  const secsToday = (nowMs - startToday) / 1000;
  const secsYear = (nowMs - startYear) / 1000;
  return {
    total: populationAt(nowMs),
    birthsToday: BIRTHS_PER_SEC * secsToday,
    deathsToday: DEATHS_PER_SEC * secsToday,
    netToday: populationAt(nowMs) - populationAt(startToday),
    birthsYear: BIRTHS_PER_SEC * secsYear,
    deathsYear: DEATHS_PER_SEC * secsYear,
    netYear: populationAt(nowMs) - populationAt(startYear),
  };
}
