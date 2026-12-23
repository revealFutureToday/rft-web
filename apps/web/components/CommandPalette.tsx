"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { parseHardwareQuery } from "../lib/palette";
import { track } from "../lib/track";

/**
 * Command palette (Stage 4 Phase C) — Cmd/Ctrl+K or the navbar ⌘K pill.
 * Actions: jump to each tool/page, set the landing news filter, deep-link
 * to any Sandbox dataset (static + live markets), and free-text hardware
 * queries ("4090 qwen 32b") with an inline verdict from the real shared
 * maths. No external deps.
 *
 * Open shortcuts: Cmd/Ctrl+K (robust key+code match — note some Mac
 * browsers reserve Cmd/Ctrl+K for their own search/address bar and never
 * deliver it to the page, so two more paths exist), Cmd/Ctrl+Shift+P, "/"
 * while not typing in a field, and the navbar pill button.
 * Focus stays in the input; the list is driven by arrow keys + Enter, which
 * keeps focus handling sane without a trap library.
 *
 * The open dialog is portalled to <body>. The GlobalNav header carries
 * backdrop-filter, which makes it the containing block for fixed-
 * position descendants on WebKit — the backdrop was trapped inside
 * the 52px bar on iPhone Safari (panel over an undimmed page) while
 * Chromium painted it full-viewport. Portal keeps position:fixed
 * honest on every engine (regression found 2026-12-23).
 */

type Item =
  | { kind: "page"; label: string; hint: string; href: string }
  | { kind: "filter"; label: string; hint: string; filter: string }
  | { kind: "dataset"; label: string; hint: string; datasetId: string }
  | {
      kind: "verdict";
      label: string;
      hint: string;
      href: string;
      verdict: "fits" | "tight" | "no";
      verdictText: string;
    };

const PAGE_ITEMS: Item[] = [
  { kind: "page", label: "Trend Sandbox", hint: "Tool", href: "/sandbox" },
  { kind: "page", label: "AI News", hint: "Tool", href: "/news" },
  { kind: "page", label: "Can I Run It?", hint: "Tool", href: "/can-i-run-it" },
  { kind: "page", label: "World Population Clock", hint: "Tool", href: "/population" },
  { kind: "page", label: "Freefall Install Guide", hint: "Guide", href: "/guides/freefall" },
  { kind: "page", label: "Home", hint: "Page", href: "/" },
];

const FILTER_ITEMS: Item[] = ["All", "Labs", "Papers", "HN"].map((f) => ({
  kind: "filter" as const,
  label: `News filter: ${f}`,
  hint: "Landing card",
  filter: f,
}));

const DATASET_ITEMS: Item[] = [
  { kind: "dataset", label: "Dataset: Global Solar Capacity", hint: "Sandbox", datasetId: "solar" },
  { kind: "dataset", label: "Dataset: AI Training Compute", hint: "Sandbox", datasetId: "ai-compute" },
  { kind: "dataset", label: "Dataset: US EV Sales Share", hint: "Sandbox", datasetId: "us-ev" },
  { kind: "dataset", label: "Dataset: Cost of DNA Sequencing", hint: "Sandbox", datasetId: "dna" },
  { kind: "dataset", label: "Dataset: World Population", hint: "Sandbox", datasetId: "population" },
  { kind: "dataset", label: "Dataset: Global CO₂ Emissions", hint: "Sandbox", datasetId: "co2" },
  { kind: "dataset", label: "Dataset: Bitcoin (BTC/USD)", hint: "Sandbox · Live market", datasetId: "btc-usd" },
  { kind: "dataset", label: "Dataset: Ethereum (ETH/USD)", hint: "Sandbox · Live market", datasetId: "eth-usd" },
  { kind: "dataset", label: "Dataset: Gold (PAXG/USD)", hint: "Sandbox · Daily market", datasetId: "xau-usd" },
];

const BASE_ITEMS: Item[] = [...PAGE_ITEMS, ...FILTER_ITEMS, ...DATASET_ITEMS];

const VERDICT_LABEL = { fits: "FITS", tight: "TIGHT", no: "WON'T FIT" } as const;

function fmtGB(x: number): string {
  if (x >= 100) return x.toFixed(0);
  if (x >= 10) return x.toFixed(1);
  return x.toFixed(2);
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const openPalette = () => {
    setQuery("");
    setActive(0);
    setOpen(true);
  };

  useEffect(() => {
    const isK = (e: KeyboardEvent) => e.key?.toLowerCase() === "k" || e.code === "KeyK";
    const isP = (e: KeyboardEvent) => e.key?.toLowerCase() === "p" || e.code === "KeyP";
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && isK(e)) {
        // Where the browser delivers Cmd/Ctrl+K to the page, take it over
        // fully. (On Ankit's Mac the browser grabs it for its own search /
        // address bar first and the key never reaches this listener —
        // that is what the "/" shortcut and the pill below are for.)
        e.preventDefault();
        if (open) setOpen(false);
        else openPalette();
        return;
      }
      if (mod && e.shiftKey && isP(e)) {
        e.preventDefault();
        if (!open) openPalette();
        return;
      }
      if (!mod && !e.altKey && e.key === "/") {
        // "/" opens the palette unless the user is typing somewhere —
        // the YouTube/Google pattern; no Mac browser reserves it.
        if (open) return;
        const t = e.target as HTMLElement | null;
        const typing =
          !!t &&
          (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
        if (typing) return;
        e.preventDefault();
        openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open ]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open ]);

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const out: Item[] = [];
    const hw = q ? parseHardwareQuery(q) : null;
    if (hw) {
      out.push({
        kind: "verdict",
        label: `${hw.gpu.name} + ${hw.model.name}`,
        hint: "Q4_K_M · 8K",
        href: hw.href,
        verdict: hw.verdict,
        verdictText: `${VERDICT_LABEL[hw.verdict]} — ${fmtGB(hw.totalGB)} GB of ${fmtGB(hw.usableGB)} GB · ~${Math.round(hw.tps)} tok/s`,
      });
    }
    for (const item of BASE_ITEMS) {
      if (!q || item.label.toLowerCase().includes(q)) out.push(item);
    }
    return out;
  }, [query]);

  const activeIdx = Math.min(active, Math.max(0, items.length - 1));

  const close = () => setOpen(false);

  const activate = (item: Item) => {
    if (item.kind === "page" || item.kind === "verdict") {
      close();
      router.push(item.href);
      return;
    }
    if (item.kind === "filter") {
      close();
      if (pathname === "/") {
        window.dispatchEvent(new CustomEvent("rft:news-filter", { detail: item.filter }));
      } else {
        try {
          window.sessionStorage.setItem("rft-pending-news-filter", item.filter);
        } catch {
          /* ignore */
        }
        router.push("/");
      }
      return;
    }
    // dataset — always deep-link to the full Sandbox page with that
    // dataset open (Ankit, 2026-12-23: "keep the deep link for Ctrl K").
    // Never switch the homepage preview in place from the palette.
    close();
    track("palette-dataset", { dataset: item.datasetId });
    router.push(`/sandbox?dataset=${item.datasetId}`);
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (items.length ? (a + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (items.length ? (a - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = items[activeIdx];
      if (item) activate(item);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  return (
    <>
      <button
        type="button"
        className="cmdk-pill"
        aria-label="Open command palette (Command K, Control K, or slash)"
        onClick={openPalette}
      >
        <span className="cmdk-pill-hint">
          <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path d="M20 20 L16.5 16.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          Search…
        </span>
        <span className="cmdk-pill-key">⌘K /</span>
      </button>
      <button
        type="button"
        className="cmdk-search-btn"
        aria-label="Open command palette"
        onClick={openPalette}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M20 20 L16.5 16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div
            className="cmdk-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="cmdk" role="dialog" aria-modal="true" aria-label="Command palette">
            <input
              ref={inputRef}
              className="cmdk-input"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKey}
              placeholder="Jump to a tool, filter news, or try “4090 qwen 32b”…"
              aria-label="Command palette search"
              autoComplete="off"
              spellCheck={false}
            />
            <ul className="cmdk-list" role="listbox" aria-label="Actions">
              {items.map((item, i) => (
                <li
                  key={`${item.kind}-${item.label}`}
                  role="option"
                  aria-selected={i === activeIdx}
                  className={`cmdk-item${i === activeIdx ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => activate(item)}
                >
                  <span className="cmdk-item-label">{item.label}</span>
                  {item.kind === "verdict" ? (
                    <span className={`cmdk-verdict cmdk-verdict-${item.verdict}`}>{item.verdictText}</span>
                  ) : (
                    <span className="cmdk-item-hint">{item.hint}</span>
                  )}
                </li>
              ))}
              {items.length === 0 && (
                <li className="cmdk-empty">No matches — try a GPU + model, like “4060 llama 8b”.</li>
              )}
            </ul>
            <div className="cmdk-foot">Open: ⌘K / Ctrl+K / &ldquo;/&rdquo; · ⌘⇧P also opens · ↑↓ navigate · Enter open · Esc close</div>
          </div>
          </div>,
          document.body
        )}
    </>
  );
}
