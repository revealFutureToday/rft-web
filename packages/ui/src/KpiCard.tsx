import type { ReactNode } from "react";

export interface KpiCardProps {
  label: ReactNode;
  value: ReactNode;
  /** Exact value shown on hover. */
  valueTitle?: string;
  /** Secondary line under the hero value (badges, bars, buttons). */
  children?: ReactNode;
  className?: string;
}

export function KpiCard({ label, value, valueTitle, children, className }: KpiCardProps) {
  return (
    <section className={`rft-kpi rft-panel${className ? ` ${className}` : ""}`}>
      <h3 className="rft-section-label rft-kpi-label">{label}</h3>
      <div className="rft-kpi-value rft-num" title={valueTitle}>
        {value}
      </div>
      {children && <div className="rft-kpi-sub">{children}</div>}
    </section>
  );
}

/** 10-segment horizontal neon bar (used for R²). */
export function SegmentBar({ value, segments = 10, label }: { value: number; segments?: number; label?: string }) {
  const v = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  const filled = Math.round(v * segments);
  return (
    <div className="rft-segbar" role="meter" aria-valuemin={0} aria-valuemax={1} aria-valuenow={Number(v.toFixed(3))} aria-label={label}>
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className={i < filled ? "is-on" : undefined} />
      ))}
    </div>
  );
}
