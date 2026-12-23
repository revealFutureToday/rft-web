"use client";

import { useEffect, useRef, useState } from "react";
import { KpiCard, SegmentBar } from "@rft/ui";
import { formatX } from "@rft/trend-math";
import type { Kpis } from "../lib/derive";

interface Props {
  kpis: Kpis | null;
  targetX: number;
  unit?: string;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

export { copyText };

/** Show "y = …" on the first line and the "t = x − x₀" definition muted below. */
function EquationText({ equation }: { equation: string }) {
  const i = equation.lastIndexOf(", t = ");
  if (i < 0) return <span className="equation">{equation}</span>;
  return (
    <span className="equation">
      {equation.slice(0, i)}
      <span className="equation-t">{equation.slice(i + 2)}</span>
    </span>
  );
}

export function KpiStrip({ kpis, targetX, unit }: Props) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!kpis) {
    return (
      <div className="kpis">
        <KpiCard label="Projected Value" value="—">
          No fit available for this data
        </KpiCard>
        <KpiCard label="Doubling Time" value="—" />
        <KpiCard label="Fit Quality (R²)" value="—" />
        <KpiCard label="Fitted Equation" value="—" />
      </div>
    );
  }

  const up = (kpis.projected.pct ?? 0) >= 0;
  return (
    <div className="kpis">
      <KpiCard
        label={
          <>
            Projected Value <span className="kpi-at rft-num">@ {formatX(targetX)}</span>
          </>
        }
        value={
          <>
            {kpis.projected.text}
            {unit && <span className="kpi-unit">{unit}</span>}
          </>
        }
        valueTitle={`${kpis.projected.exact}${unit ? ` ${unit}` : ""}`}
      >
        <span className={`pct-badge rft-num${up ? " is-up" : " is-down"}`}>
          {up ? "▲" : "▼"} {kpis.projected.pctText}
        </span>
        <span>vs last actual</span>
      </KpiCard>
      <KpiCard label={kpis.doubling.label} value={kpis.doubling.value}>
        <span className="kpi-sub-text">{kpis.doubling.sub}</span>
      </KpiCard>
      <KpiCard label="Fit Quality (R²)" value={kpis.r2.text}>
        <SegmentBar value={kpis.r2.value} label="R squared" />
      </KpiCard>
      <KpiCard
        className="kpi-equation"
        label="Fitted Equation"
        value={<EquationText equation={kpis.equation} />}
        valueTitle={kpis.equation}
      >
        <button
          type="button"
          className={`copy-btn${copied ? " is-copied" : ""}`}
          onClick={async () => {
            if (await copyText(kpis.equation)) {
              setCopied(true);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setCopied(false), 1800);
            }
          }}
        >
          {copied ? "✓ Copied" : "⧉ Copy equation"}
        </button>
      </KpiCard>
    </div>
  );
}
