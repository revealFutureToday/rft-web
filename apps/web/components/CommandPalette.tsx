"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { parseHardwareQuery } from "../lib/palette";

/**
 * Command palette (Stage 4 Phase C) — Cmd/Ctrl+K or the navbar ⌘K pill.
 * Actions: jump to each tool/page, set the landing news filter, switch the
 * Sandbox preview dataset, and free-text hardware queries ("4090 qwen 32b")
 * with an inline verdict from the real shared maths. No external deps.
 * Focus stays in the input; the list is driven by arrow keys + Enter, which
 * keeps focus handling sane without a trap library.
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
  { kind: "page", label: "Freefall Install Guide", hint: "Guide", href: "/freefall" },
  { kind: "page", label: "Home", hint: "Page", href: "/" },
];

const FILTER_ITEMS: Item[] = ["All", "Labs", "Papers", "HN"].map((f) => ({
  kind: "filter" as const,
  label: `News filter: ${f}`,
  hint: "Landing card",
  filter: f,
}));

const DATASET_ITEMS: Item[] = [
  { kind: "dataset", label: "Preview dataset: Global Solar Capacity", hint: "Sandbox preview", datasetId: "solar" },
  { kind: "dataset", label: "Preview dataset: AI Training Compute", hint: "Sandbox preview", datasetId: "ai-compute" },
  { kind: "dataset", label: "Preview dataset: US EV Sales Share", hint: "Sandbox preview", datasetId: "us-ev" },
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
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) setOpen(false);
        else openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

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
    // dataset
    close();
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("rft:sandbox-dataset", { detail: item.datasetId }));
    } else {
      router.push(`/sandbox?dataset=${item.datasetId}`);
    }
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
        aria-label="Open command palette (Control or Command K)"
        onClick={openPalette}
      >
        ⌘K
      </button>
      {open && (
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
            <div className="cmdk-foot">↑↓ navigate · Enter open · Esc close</div>
          </div>
        </div>
      )}
    </>
  );
}
