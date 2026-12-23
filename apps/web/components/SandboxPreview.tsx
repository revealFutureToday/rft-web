"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { fitAll, formatCompact, type FitResult, type ModelId } from "@rft/trend-math";
import { getDataset } from "../lib/datasets";

const PRESET_IDS = ["solar", "ai-compute", "us-ev"] as const;

const MODEL_LABEL: Record<ModelId, string> = {
  linear: "LINEAR",
  exponential: "EXPONENTIAL",
  logistic: "S-CURVE",
  power: "POWER LAW",
};

const MODEL_COLOR: Record<ModelId, string> = {
  linear: "#8B9BB4",
  exponential: "#FF2E97",
  logistic: "#00E5FF",
  power: "#FFB800",
};

const W = 640;
const H = 248;
const PAD = { l: 10, r: 10, t: 14, b: 10 };

export function SandboxPreview() {
  const [presetId, setPresetId] = useState<string>("solar");

  const view = useMemo(() => {
    const ds = getDataset(presetId);
    if (!ds) return null;
    const fits = fitAll(ds.points);
    const ok = (Object.values(fits) as { ok: boolean }[]).filter((f) => f.ok) as FitResult[];
    if (ok.length === 0) return null;
    const best = ok.reduce((a, b) => (b.r2 > a.r2 ? b : a));
    const firstX = ds.points[0].x;
    const lastX = ds.points[ds.points.length - 1].x;
    const horizonX = lastX + Math.max(5, Math.round((lastX - firstX) * 0.45));
    const useLog = ds.points[ds.points.length - 1].y / Math.max(ds.points[0].y, 1e-9) > 50 || ds.points[0].y / Math.max(ds.points[ds.points.length - 1].y, 1e-9) > 50;
    const yOf = (y: number) => (useLog ? Math.log10(Math.max(y, 1e-9)) : y);
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of ds.points) {
      minY = Math.min(minY, yOf(p.y));
      maxY = Math.max(maxY, yOf(p.y));
    }
    for (let i = 0; i <= 24; i++) {
      const x = lastX + ((horizonX - lastX) * i) / 24;
      const v = yOf(best.predict(x));
      if (Number.isFinite(v)) {
        minY = Math.min(minY, v);
        maxY = Math.max(maxY, v);
      }
    }
    const padY = (maxY - minY) * 0.08 || 1;
    minY -= padY;
    maxY += padY;
    const sx = (x: number) => PAD.l + ((x - firstX) / (horizonX - firstX)) * (W - PAD.l - PAD.r);
    const sy = (y: number) => H - PAD.b - ((yOf(y) - minY) / (maxY - minY)) * (H - PAD.t - PAD.b);
    let path = "";
    for (let i = 0; i <= 48; i++) {
      const x = firstX + ((horizonX - firstX) * i) / 48;
      const v = best.predict(x);
      if (!Number.isFinite(v)) continue;
      path += `${i === 0 ? "M" : "L"}${sx(x).toFixed(1)},${sy(v).toFixed(1)} `;
    }
    const projected = best.predict(horizonX);
    const lastY = ds.points[ds.points.length - 1].y;
    return { ds, best, path, sx, sy, lastX, horizonX, projected, lastY };
  }, [presetId]);

  if (!view) return null;
  const { ds, best } = view;
  const multiple = view.lastY !== 0 ? view.projected / view.lastY : null;

  return (
    <section className="preview-card" aria-label="Trend Extrapolation Sandbox preview">
      <div className="preview-grid">
        <div className="preview-left">
          <span className="preview-pill">INTERACTIVE ENGINE</span>
          <h2 className="preview-title">Trend Extrapolation Sandbox</h2>
          <p className="preview-copy">
            &ldquo;What if this continues?&rdquo; Fit linear, exponential, S-curve, and power-law models to real
            datasets and project them forward.
          </p>
          <div className="preview-chips" role="tablist" aria-label="Dataset presets">
            {PRESET_IDS.map((id) => {
              const d = getDataset(id);
              if (!d) return null;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={presetId === id}
                  className={`preview-chip${presetId === id ? " is-active" : ""}`}
                  onClick={() => setPresetId(id)}
                >
                  {d.name}
                </button>
              );
            })}
          </div>
          <p className="preview-legend">
            <span style={{ color: MODEL_COLOR.linear }}>— LINEAR</span>{" "}
            <span style={{ color: MODEL_COLOR.exponential }}>— EXPONENTIAL</span>{" "}
            <span style={{ color: MODEL_COLOR.logistic }}>— S-CURVE</span>{" "}
            <span style={{ color: MODEL_COLOR.power }}>— POWER-LAW</span>
          </p>
          <Link href="/sandbox" className="preview-cta">
            Launch Full Sandbox →
          </Link>
        </div>
        <div className="preview-plot">
          <div className="preview-readout">
            {view.horizonX} {MODEL_LABEL[best.model]}: {formatCompact(view.projected)} {ds.unit}
            {multiple !== null && Number.isFinite(multiple) && multiple > 0
              ? ` · ${multiple.toFixed(1)}× vs ${view.lastX}`
              : ""}
            {` · R² ${best.r2.toFixed(3)}`}
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="preview-svg" role="img" aria-label={`${ds.name} fitted trend preview`}>
            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} x1={PAD.l} x2={W - PAD.r} y1={H * f} y2={H * f} stroke="#161E31" strokeWidth="1" />
            ))}
            <line
              x1={view.sx(view.lastX)}
              x2={view.sx(view.lastX)}
              y1={PAD.t}
              y2={H - PAD.b}
              stroke="#2E3B59"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <path d={view.path} fill="none" stroke={MODEL_COLOR[best.model]} strokeWidth="2" className="preview-curve" />
            {ds.points.map((p) => (
              <circle key={p.x} cx={view.sx(p.x)} cy={view.sy(p.y)} r="3" fill="#F1F5F9" />
            ))}
          </svg>
          <p className="preview-source">
            {ds.name} · source: {ds.source} · best fit shown, all four models in the full Sandbox
          </p>
        </div>
      </div>
    </section>
  );
}
