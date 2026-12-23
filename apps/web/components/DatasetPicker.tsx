"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CATEGORIES, DATASETS, type Dataset } from "../lib/datasets";
import { MARKET_DATASETS, getMarketMeta } from "../lib/markets";

interface Props {
  value: string | null;
  customCount: number;
  onSelect: (id: string) => void;
}

export function DatasetPicker({ value, customCount, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const current = DATASETS.find((d) => d.id === value);
  const currentMarket = getMarketMeta(value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DATASETS;
    return DATASETS.filter((d) => `${d.name} ${d.unit} ${d.categoryLabel} ${d.source}`.toLowerCase().includes(q));
  }, [query]);

  const marketFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MARKET_DATASETS;
    return MARKET_DATASETS.filter((m) => `${m.name} ${m.symbol} ${m.unit} ${m.source}`.toLowerCase().includes(q));
  }, [query]);

  const groups = useMemo(
    () =>
      CATEGORIES.map((c) => ({ category: c, items: filtered.filter((d) => d.category === c) })).filter(
        (g) => g.items.length > 0,
      ),
    [filtered],
  );
  const flat: Dataset[] = groups.flatMap((g) => g.items);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    searchRef.current?.focus();
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open]);

  const choose = (d: Dataset) => {
    onSelect(d.id);
    setOpen(false);
    setQuery("");
  };

  const toggle = () => {
    if (!open) {
      setQuery("");
      setActiveIdx(Math.max(0, DATASETS.findIndex((d) => d.id === value)));
    }
    setOpen((o) => !o);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const d = flat[activeIdx];
      if (d) choose(d);
    }
  };

  return (
    <div className="ds-picker" ref={rootRef} onKeyDown={onKey}>
      <button
        type="button"
        className={`ds-trigger${open ? " is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggle}
      >
        <span className="ds-trigger-name">{current ? current.name : currentMarket ? currentMarket.name : "Custom paste"}</span>
        <span className="ds-badge rft-num">
          {current ? `${current.points.length} pts` : currentMarket ? (currentMarket.kind === "live" ? "LIVE" : "DAILY") : `${customCount} pts`}
        </span>
        <span className="ds-caret" aria-hidden="true">
          ▾
        </span>
      </button>
      {current && (
        <div className="ds-meta">
          {current.unit} · {current.categoryLabel} · source: <span className="rft-mono">{current.source}</span>
        </div>
      )}
      {!current && currentMarket && (
        <div className="ds-meta">
          {currentMarket.unit} · Markets · source: <span className="rft-mono">{currentMarket.source}</span>
        </div>
      )}
      {!current && !currentMarket && <div className="ds-meta">Your pasted data · stays in this browser</div>}
      {open && (
        <div className="ds-pop">
          <input
            ref={searchRef}
            className="ds-search"
            placeholder="Search datasets…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            aria-controls={listId}
            aria-activedescendant={flat[activeIdx] ? `${listId}-${flat[activeIdx].id}` : undefined}
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
          />
          <div className="ds-list" role="listbox" id={listId} aria-label="Datasets">
            {groups.length === 0 && marketFiltered.length === 0 && <div className="ds-empty">No datasets match “{query}”.</div>}
            {marketFiltered.length > 0 && (
              <div role="group" aria-label="Markets">
                <div className="ds-group rft-section-label">Markets</div>
                {marketFiltered.map((m) => (
                  <div
                    key={m.id}
                    role="option"
                    aria-selected={m.id === value}
                    className={`ds-option${m.id === value ? " is-current" : ""}`}
                    onClick={() => {
                      onSelect(m.id);
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <span className="ds-option-name">
                      {m.kind === "live" ? (
                        <span className="ds-live-dot" aria-hidden="true" />
                      ) : (
                        <span className="ds-daily-ring" aria-hidden="true">
                          ◷
                        </span>
                      )}{" "}
                      {m.name}
                      <small>
                        {m.unit} · {m.source}
                      </small>
                    </span>
                    <span className={`ds-badge rft-num ${m.kind === "live" ? "ds-badge-live" : "ds-badge-daily"}`}>
                      {m.kind === "live" ? "LIVE" : "DAILY"}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {groups.map((g) => (
              <div key={g.category} role="group" aria-label={g.category}>
                <div className="ds-group rft-section-label">{g.category}</div>
                {g.items.map((d) => {
                  const idx = flat.indexOf(d);
                  return (
                    <div
                      key={d.id}
                      id={`${listId}-${d.id}`}
                      role="option"
                      aria-selected={d.id === value}
                      className={`ds-option${idx === activeIdx ? " is-active" : ""}${d.id === value ? " is-current" : ""}`}
                      onPointerEnter={() => setActiveIdx(idx)}
                      onClick={() => choose(d)}
                    >
                      <span className="ds-option-name">
                        {d.name}
                        <small>
                          {d.unit} · {d.source}
                        </small>
                      </span>
                      <span className="ds-badge rft-num">{d.points.length}</span>
                    </div>
                  );
                })}
              </div>
            ))}
            {value === null && (
              <div className="ds-group-custom">
                <div className="ds-group rft-section-label">Custom</div>
                <div className="ds-option is-current" role="option" aria-selected="true">
                  <span className="ds-option-name">Custom paste</span>
                  <span className="ds-badge rft-num">{customCount}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
