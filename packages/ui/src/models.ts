import type { ModelId } from "@rft/trend-math";

export interface ModelMeta {
  id: ModelId;
  label: string;
  short: string;
  hex: string;
  rgb: string;
  cssVar: string;
  blurb: string;
}

export const MODEL_META: Record<ModelId, ModelMeta> = {
  linear: {
    id: "linear",
    label: "Linear",
    short: "LIN",
    hex: "#00E5FF",
    rgb: "0, 229, 255",
    cssVar: "var(--curve-linear)",
    blurb: "Adds the same amount every period. A straight line through the data.",
  },
  exponential: {
    id: "exponential",
    label: "Exponential",
    short: "EXP",
    hex: "#FF2E97",
    rgb: "255, 46, 151",
    cssVar: "var(--curve-exponential)",
    blurb: "Multiplies by the same factor every period, so it keeps doubling on a fixed clock.",
  },
  logistic: {
    id: "logistic",
    label: "S-Curve",
    short: "LOG",
    hex: "#00FF94",
    rgb: "0, 255, 148",
    cssVar: "var(--curve-logistic)",
    blurb: "Starts exponential, then slows and flattens toward a ceiling (the carrying capacity).",
  },
  power: {
    id: "power",
    label: "Power Law",
    short: "POW",
    hex: "#FFB800",
    rgb: "255, 184, 0",
    cssVar: "var(--curve-power)",
    blurb: "Grows with elapsed time raised to a fixed power: accelerating, but slower than exponential.",
  },
};

/** Display order in the 2×2 curve grid. */
export const MODEL_ORDER: ModelId[] = ["linear", "exponential", "logistic", "power"];
