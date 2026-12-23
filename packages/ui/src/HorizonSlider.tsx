"use client";

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";

export interface HorizonChip {
  label: string;
  value: number;
}

export interface HorizonSliderProps {
  min: number;
  max: number;
  step?: number;
  value: number;
  /** Called (coalesced to one call per animation frame) with the new target. */
  onChange: (value: number) => void;
  onScrubStart?: () => void;
  onScrubEnd?: () => void;
  chips?: HorizonChip[];
  formatValue?: (v: number) => string;
  label?: string;
  /** Text shown next to the readout, e.g. "+10Y". */
  offsetLabel?: string;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

export function HorizonSlider({
  min,
  max,
  step = 1,
  value,
  onChange,
  onScrubStart,
  onScrubEnd,
  chips = [],
  formatValue = (v) => String(v),
  label = "Projection horizon",
  offsetLabel,
}: HorizonSliderProps) {
  const [draft, setDraft] = useState<number | null>(null);
  const [inputText, setInputText] = useState<string | null>(null);
  const pending = useRef(value);
  const raf = useRef(0);
  const scrubbing = useRef(false);
  const onChangeRef = useRef(onChange);
  const onEndRef = useRef(onScrubEnd);
  useEffect(() => {
    onChangeRef.current = onChange;
    onEndRef.current = onScrubEnd;
  });

  const shown = clamp(draft ?? value, min, max);
  const pct = max > min ? ((shown - min) / (max - min)) * 100 : 0;

  const flush = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = 0;
    onChangeRef.current(pending.current);
  };

  const schedule = (v: number) => {
    pending.current = v;
    setDraft(v);
    if (!raf.current) {
      raf.current = requestAnimationFrame(() => {
        raf.current = 0;
        onChangeRef.current(pending.current);
        if (!scrubbing.current) setDraft(null);
      });
    }
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const endScrub = () => {
    if (!scrubbing.current) return;
    scrubbing.current = false;
    flush();
    setDraft(null);
    onEndRef.current?.();
  };

  const startScrub = () => {
    if (scrubbing.current) return;
    scrubbing.current = true;
    onScrubStart?.();
    const up = () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      endScrub();
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const onRange = (e: ChangeEvent<HTMLInputElement>) => schedule(Number(e.target.value));

  const commitInput = () => {
    if (inputText === null) return;
    const n = Number(inputText.trim());
    setInputText(null);
    if (Number.isFinite(n)) onChange(clamp(Math.round((n - min) / step) * step + min, min, max));
  };

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      commitInput();
      (e.target as HTMLInputElement).blur();
    } else if (e.key === "Escape") {
      setInputText(null);
      (e.target as HTMLInputElement).blur();
    }
  };

  return (
    <div className="rft-horizon">
      <div className="rft-horizon-head">
        <label className="rft-horizon-target">
          <span className="rft-sr-only">Target</span>
          <input
            className="rft-horizon-input rft-num"
            inputMode="decimal"
            aria-label="Target horizon"
            value={inputText ?? formatValue(shown)}
            onChange={(e) => setInputText(e.target.value)}
            onFocus={(e) => {
              setInputText(formatValue(shown));
              e.target.select();
            }}
            onBlur={commitInput}
            onKeyDown={onInputKey}
          />
        </label>
        {offsetLabel && <span className="rft-horizon-offset rft-num">{offsetLabel}</span>}
      </div>
      <input
        type="range"
        className="rft-range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={shown}
        onChange={onRange}
        onPointerDown={startScrub}
        onKeyUp={() => {
          if (!scrubbing.current) flush();
        }}
        style={{ ["--fill" as string]: `${pct}%` }}
      />
      <div className="rft-range-scale rft-num" aria-hidden="true">
        <span>{formatValue(min)}</span>
        <span>{formatValue(max)}</span>
      </div>
      {chips.length > 0 && (
        <div className="rft-chips" role="group" aria-label="Quick horizons">
          {chips.map((c) => {
            const v = clamp(c.value, min, max);
            return (
              <button
                key={c.label}
                type="button"
                className={`rft-chip rft-num${Math.abs(v - shown) < step * 1e-6 ? " is-active" : ""}`}
                onClick={() => onChange(v)}
                aria-pressed={Math.abs(v - shown) < step * 1e-6}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
