"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MethodPopover } from "./MethodPopover";

const POP_METHOD = {
  label: "How the population estimate is made",
  title: "The UN WPP 2024 model",
};
import {
  BIRTHS_PER_SEC,
  DEATHS_PER_SEC,
  NET_PER_SEC,
  populationAt,
  populationSnapshot,
} from "../lib/population";

const fmt = new Intl.NumberFormat("en-US");

export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const interval = reduced ? 1000 : 100;
    let id: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (id === null) id = setInterval(() => setNow(Date.now()), interval);
    };
    const stop = () => {
      if (id !== null) {
        clearInterval(id);
        id = null;
      }
    };
    const onVis = () => {
      if (document.hidden) stop();
      else {
        setNow(Date.now());
        start();
      }
    };
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return now;
}

function Matrix({ now, interactive = false }: { now: number; interactive?: boolean }) {
  const [period, setPeriod] = useState<"today" | "year">("today");
  const s = populationSnapshot(now);
  const births = period === "year" ? s.birthsYear : s.birthsToday;
  const deaths = period === "year" ? s.deathsYear : s.deathsToday;
  const total = births + deaths;
  const birthPct = total > 0 ? (births / total) * 100 : 50;
  const rowCls = (row: "today" | "year") =>
    interactive && period === row ? " pop-cell-active" : "";
  return (
    <div className="pop-matrix-wrap">
      <div className="pop-matrix">
        <span className="pop-matrix-head" />
        <span className="pop-matrix-head pop-col-births">BIRTHS</span>
        <span className="pop-matrix-head pop-col-deaths">DEATHS</span>
        <span className="pop-matrix-head pop-col-net">NET GROWTH</span>
        <span className={`pop-matrix-rowlabel${rowCls("today")}`}>TODAY</span>
        <span className={`pop-matrix-num pop-num-today${rowCls("today")}`}>{fmt.format(Math.floor(s.birthsToday))}</span>
        <span className={`pop-matrix-num pop-num-today${rowCls("today")}`}>{fmt.format(Math.floor(s.deathsToday))}</span>
        <span className={`pop-matrix-num pop-num-today${rowCls("today")}`}>+{fmt.format(Math.floor(s.netToday))}</span>
        <span className={`pop-matrix-rowlabel${rowCls("year")}`}>THIS YEAR</span>
        <span className={`pop-matrix-num pop-num-year${rowCls("year")}`}>{fmt.format(Math.floor(s.birthsYear))}</span>
        <span className={`pop-matrix-num pop-num-year${rowCls("year")}`}>{fmt.format(Math.floor(s.deathsYear))}</span>
        <span className={`pop-matrix-num pop-num-year${rowCls("year")}`}>+{fmt.format(Math.floor(s.netYear))}</span>
      </div>
      <div className="pop-ratiobar" aria-hidden="true">
        <span className="pop-ratiobar-births" style={{ width: `${birthPct}%` }} />
        <span className="pop-ratiobar-deaths" style={{ width: `${100 - birthPct}%` }} />
      </div>
      {interactive ? (
        <div className="pop-ratio-controls">
          <span className="pop-ratio-pcts">
            <span className="pop-pct-births">{birthPct.toFixed(1)}% births</span>
            {" · "}
            <span className="pop-pct-deaths">{(100 - birthPct).toFixed(1)}% deaths</span>
          </span>
          <span className="pop-ratio-toggle" role="group" aria-label="Ratio period">
            <button
              type="button"
              className={period === "today" ? "is-active" : ""}
              aria-pressed={period === "today"}
              onClick={() => setPeriod("today")}
            >
              Today
            </button>
            <button
              type="button"
              className={period === "year" ? "is-active" : ""}
              aria-pressed={period === "year"}
              onClick={() => setPeriod("year")}
            >
              This Year
            </button>
          </span>
        </div>
      ) : null}
      <p className="pop-ratiobar-caption">Today&rsquo;s births vs deaths, live ratio</p>
    </div>
  );
}

/** Hero strip variant. */
export function PopulationStrip() {
  const now = useNow();
  const s = populationSnapshot(now);
  return (
    <Link href="/population" className="pulse-strip">
      <span className="pulse-meta">
        <span>WORLD POPULATION</span>
        <span className="pulse-meta-right">UN WPP 2024</span>
      </span>
      <span className="pulse-value-row">
        <span className="pulse-pop-value">{fmt.format(Math.floor(s.total))}</span>
        <span className="pulse-rate-badge">+{NET_PER_SEC.toFixed(2)}/s</span>
        <span className="pulse-arrow" aria-hidden="true">
          →
        </span>
      </span>
    </Link>
  );
}

/** Landing card variant. */
export function PopulationCard() {
  const now = useNow();
  const [mountAt] = useState(() => Date.now());
  const s = populationSnapshot(now);
  const sessionNet = Math.max(0, Math.floor(populationAt(now) - populationAt(mountAt)));
  return (
    <section className="tele-card" id="population-card" aria-label="World Population Clock">
      <div className="tele-card-head">
        <h2 className="tele-card-title">
          World Population Clock <span className="live-pill">LIVE</span>
        </h2>
        <Link href="/population" className="tele-card-link">
          Full Breakdown →
        </Link>
      </div>
      <p className="pop-big">{fmt.format(Math.floor(s.total))}</p>
      <p className="pop-sub">
        +{NET_PER_SEC.toFixed(2)} people / second · {BIRTHS_PER_SEC.toFixed(2)} births −{" "}
        {DEATHS_PER_SEC.toFixed(2)} deaths · UN WPP 2024 model{" "}
        <MethodPopover label={POP_METHOD.label} title={POP_METHOD.title}>
          <p>
            The UN publishes one projected world total per year (World Population Prospects 2024,
            medium variant). This clock interpolates linearly between the 1 Jan 2026 anchor
            (8,266,245,291) and 1 Jan 2027 (8,335,111,500).
          </p>
          <p>
            Births (4.20/s) and deaths (2.02/s) are the UN&apos;s projected 2026 flows spread evenly —
            a modelled estimate, not a live count. Source: UN DESA Population Division, WPP 2024.
          </p>
        </MethodPopover>
      </p>
      <Matrix now={now} interactive />
      <p className="pop-session">
        <span className="pop-session-label">SESSION</span>
        <span>
          Since page load: <strong>+{fmt.format(sessionNet)} net</strong>
        </span>
      </p>
    </section>
  );
}

/** Full /population page variant. */
export function PopulationFull() {
  const now = useNow();
  const s = populationSnapshot(now);
  return (
    <div className="pop-full">
      <p className="pop-full-value">{fmt.format(Math.floor(s.total))}</p>
      <p className="pop-sub">
        +{NET_PER_SEC.toFixed(2)} people / second · {BIRTHS_PER_SEC.toFixed(2)} births −{" "}
        {DEATHS_PER_SEC.toFixed(2)} deaths per second · UN WPP 2024 model{" "}
        <MethodPopover label={POP_METHOD.label} title={POP_METHOD.title}>
          <p>
            The UN publishes one projected world total per year (World Population Prospects 2024,
            medium variant). This clock interpolates linearly between the 1 Jan 2026 anchor
            (8,266,245,291) and 1 Jan 2027 (8,335,111,500).
          </p>
          <p>
            Births (4.20/s) and deaths (2.02/s) are the UN&apos;s projected 2026 flows spread evenly —
            a modelled estimate, not a live count. Source: UN DESA Population Division, WPP 2024.
          </p>
        </MethodPopover>
      </p>
      <Matrix now={now} />
    </div>
  );
}
