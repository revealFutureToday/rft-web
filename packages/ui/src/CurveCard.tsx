"use client";

import type { ModelId } from "@rft/trend-math";
import { MODEL_META } from "./models";

const ICONS: Record<ModelId, string> = {
  linear: "M2 14 L30 2",
  exponential: "M2 14 C16 14 24 11 30 2",
  logistic: "M2 14 C11 14 13 2 22 2 L30 2",
  power: "M2 14 Q12 13 30 4",
};

export function CurveIcon({ model, size = 1 }: { model: ModelId; size?: number }) {
  return (
    <svg width={32 * size} height={16 * size} viewBox="0 0 32 16" aria-hidden="true" className="rft-curve-icon">
      <path d={ICONS[model]} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface CurveCardProps {
  model: ModelId;
  r2: number | null;
  selected: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onSelect: (model: ModelId) => void;
  tabIndex?: number;
}

export function CurveCard({ model, r2, selected, disabled = false, disabledReason, onSelect, tabIndex }: CurveCardProps) {
  const meta = MODEL_META[model];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled}
      tabIndex={tabIndex}
      className={`rft-curve-card${selected ? " is-selected" : ""}${disabled ? " is-disabled" : ""}`}
      style={{ ["--card-neon" as string]: meta.cssVar, ["--card-neon-rgb" as string]: meta.rgb }}
      title={disabled ? disabledReason : `${meta.label} — ${meta.blurb}`}
      onClick={() => {
        if (!disabled) onSelect(model);
      }}
      data-model={model}
    >
      <CurveIcon model={model} />
      <span className="rft-curve-name">{meta.label}</span>
      <span className="rft-r2-pill rft-num" aria-label={r2 === null ? "R squared not available" : `R squared ${r2.toFixed(3)}`}>
        R² {r2 === null || !Number.isFinite(r2) ? "—" : r2.toFixed(3)}
      </span>
    </button>
  );
}
