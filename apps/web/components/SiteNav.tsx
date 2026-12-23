"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CommandPalette } from "./CommandPalette";

const TOOLS = [
  { href: "/sandbox", name: "Sandbox", desc: "Fit trends, project futures", pill: "ENGINE" },
  { href: "/news", name: "AI News", desc: "AI headlines, refreshed ~15 min", pill: "15M FEED" },
  { href: "/can-i-run-it", name: "Can I Run It?", desc: "Will a model fit your GPU?", pill: "VRAM" },
] as const;

function TrendIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" className="sitenav-trend">
      <path d="M1 20 L8 13 L13 16 L23 4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 4 H23 V10" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [clock, setClock] = useState("");

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      const hh = String(d.getUTCHours()).padStart(2, "0");
      const mm = String(d.getUTCMinutes()).padStart(2, "0");
      const ss = String(d.getUTCSeconds()).padStart(2, "0");
      setClock(`${hh}:${mm}:${ss} UTC`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="sitenav-wrap">
      <nav className="sitenav" aria-label="Utilities">
        <div className="sitenav-inner">
          <Link href="/" className="sitenav-brand">
            <span className="sitenav-brand-dot" aria-hidden="true" />
            <span className="sitenav-wordmark">Reveal Future Today</span>
          </Link>
          <div className="sitenav-items">
            <Link href="/sandbox" className="sitenav-item sitenav-item-pinned">
              <TrendIcon />
              Sandbox
            </Link>
            <Link href="/news" className="sitenav-item">
              <span className="sitenav-dot sitenav-dot-cyan" aria-hidden="true" />
              AI News
            </Link>
            <Link href="/can-i-run-it" className="sitenav-item">
              Can I Run It?
            </Link>
          </div>
          <span className="sitenav-clock" aria-hidden="true">
            {clock}
          </span>
          <CommandPalette />
          <button
            type="button"
            className="sitenav-menu-btn"
            aria-expanded={open}
            aria-label="Toggle utility menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </nav>
      {open && (
        <div className="sitenav-drawer">
          {TOOLS.map((t) => (
            <Link key={t.href} href={t.href} className="sitenav-drawer-row" onClick={() => setOpen(false)}>
              <span className="sitenav-drawer-text">
                <span className="sitenav-drawer-name">{t.name}</span>
                <span className="sitenav-drawer-desc">{t.desc}</span>
              </span>
              <span className="sitenav-drawer-pill">{t.pill}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
