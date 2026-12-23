"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BIRTHS_PER_SEC,
  DEATHS_PER_SEC,
  NET_PER_SEC,
  populationSnapshot,
} from "../lib/population";

const fmt = new Intl.NumberFormat("en-US");

function useNow(): number {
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

function Matrix({ now }: { now: number }) {
  const s = populationSnapshot(now);
  const totalToday = s.birthsToday + s.deathsToday;
  const birthPct = totalToday > 0 ? (s.birthsToday / totalToday) * 100 : 50;
  return (
    <div className="pop-matrix-wrap">
      <div className="pop-matrix">
        <span className="pop-matrix-head" />
        <span className="pop-matrix-head pop-col-births">BIRTHS</span>
        <span className="pop-matrix-head pop-col-deaths">DEATHS</span>
        <span className="pop-matrix-head pop-col-net">NET GROWTH</span>
        <span className="pop-matrix-rowlabel">TODAY</span>
        <span className="pop-matrix-num pop-num-today">{fmt.format(Math.floor(s.birthsToday))}</span>
        <span className="pop-matrix-num pop-num-today">{fmt.format(Math.floor(s.deathsToday))}</span>
        <span className="pop-matrix-num pop-num-today">+{fmt.format(Math.floor(s.netToday))}</span>
        <span className="pop-matrix-rowlabel">THIS YEAR</span>
        <span className="pop-matrix-num pop-num-year">{fmt.format(Math.floor(s.birthsYear))}</span>
        <span className="pop-matrix-num pop-num-year">{fmt.format(Math.floor(s.deathsYear))}</span>
        <span className="pop-matrix-num pop-num-year">+{fmt.format(Math.floor(s.netYear))}</span>
      </div>
      <div className="pop-ratiobar" aria-hidden="true">
        <span className="pop-ratiobar-births" style={{ width: `${birthPct}%` }} />
        <span className="pop-ratiobar-deaths" style={{ width: `${100 - birthPct}%` }} />
      </div>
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
  const s = populationSnapshot(now);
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
        {DEATHS_PER_SEC.toFixed(2)} deaths · UN WPP 2024 model
      </p>
      <Matrix now={now} />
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
        {DEATHS_PER_SEC.toFixed(2)} deaths per second · UN WPP 2024 model
      </p>
      <Matrix now={now} />
    </div>
  );
}
