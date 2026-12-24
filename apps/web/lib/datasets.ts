import type { Point } from "@rft/trend-math";

export type Category = "Energy" | "Compute" | "Economics" | "Climate" | "Space" | "Demographics";

export const CATEGORIES: Category[] = ["Energy", "Compute", "Economics", "Climate", "Space", "Demographics"];

export interface Dataset {
  id: string;
  name: string;
  unit: string;
  category: Category;
  /** Category label as written in DESIGN.md (may be compound). */
  categoryLabel: string;
  source: string;
  points: Point[];
}

const p = (pairs: [number, number][]): Point[] => pairs.map(([x, y]) => ({ x, y }));

export const DATASETS: Dataset[] = [
  {
    id: "solar",
    name: "Global Solar Capacity",
    unit: "GW",
    category: "Energy",
    categoryLabel: "Energy",
    source: "IRENA",
    points: p([
      [2000, 1.2], [2001, 1.3], [2002, 1.6], [2003, 2.3], [2004, 3.4], [2005, 4.9], [2006, 6.5], [2007, 9.0],
      [2008, 15.2], [2009, 23.5],
      [2010, 40], [2011, 71], [2012, 102], [2013, 139], [2014, 177], [2015, 227], [2016, 296], [2017, 390],
      [2018, 480], [2019, 586], [2020, 714], [2021, 855], [2022, 1053], [2023, 1412], [2024, 1859],
    ]),
  },
  {
    id: "dna",
    name: "Cost of DNA Sequencing",
    unit: "$ per genome",
    category: "Compute",
    categoryLabel: "Compute/Biotech",
    source: "NHGRI",
    points: p([
      [2001, 95260000], [2003, 50000000], [2005, 13300000], [2007, 9000000], [2009, 100000], [2011, 10000],
      [2013, 5000], [2015, 1500], [2017, 1100], [2019, 900], [2021, 700], [2023, 350], [2025, 200],
    ]),
  },
  {
    id: "ai-compute",
    name: "AI Training Compute",
    unit: "FLOP, largest runs",
    category: "Compute",
    categoryLabel: "Compute",
    source: "Epoch AI",
    points: p([
      [2012, 1e17], [2014, 1e18], [2016, 2e19], [2018, 1e21], [2020, 3e23], [2022, 2e24], [2024, 4e25],
    ]),
  },
  {
    id: "population",
    name: "World Population",
    unit: "billions",
    category: "Demographics",
    categoryLabel: "Demographics",
    source: "UN",
    points: p([
      [1950, 2.49], [1960, 3.03], [1970, 3.7], [1980, 4.45], [1990, 5.33], [2000, 6.14], [2010, 6.99], [2020, 7.84], [2024, 8.16],
    ]),
  },
  {
    id: "us-ev",
    name: "US EV Sales Share",
    unit: "% of new cars",
    category: "Energy",
    categoryLabel: "Energy/Transport",
    source: "Cox Automotive / Argonne (approx.)",
    points: p([
      [2011, 0.1], [2012, 0.4], [2013, 0.6], [2014, 0.7],
      [2015, 0.6], [2016, 0.9], [2017, 1.2], [2018, 2.1], [2019, 2.0], [2020, 2.2], [2021, 4.6], [2022, 7.3],
      [2023, 9.1], [2024, 10.0],
    ]),
  },
  {
    id: "co2",
    name: "Global CO₂ Emissions",
    unit: "Gt",
    category: "Climate",
    categoryLabel: "Climate",
    source: "Global Carbon Project",
    points: p([
      [1960, 9.4], [1970, 14.7], [1980, 19.2],
      [1990, 22.7], [2000, 25.5], [2010, 33.5], [2015, 35.5], [2019, 36.7], [2020, 34.8], [2021, 36.4], [2022, 36.8],
      [2023, 37.4], [2024, 37.8],
    ]),
  },
];

export const DEFAULT_DATASET_ID = "solar";

export function getDataset(id: string | null | undefined): Dataset | undefined {
  return DATASETS.find((d) => d.id === id);
}

function fmtValue(y: number): string {
  if (Math.abs(y) >= 1e9) return y.toExponential().replace("e+", "e");
  return String(y);
}

/** Text shown in the paste/edit textarea for a series. */
export function pointsToText(points: readonly Point[]): string {
  return points.map((pt) => `${pt.x}, ${fmtValue(pt.y)}`).join("\n");
}
