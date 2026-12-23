"use client";

import { useMemo, useRef } from "react";
import { formatX, parseSeries } from "@rft/trend-math";

interface Props {
  text: string;
  onChange: (text: string) => void;
}

export function DataInput({ text, onChange }: Props) {
  const parsed = useMemo(() => parseSeries(text), [text]);
  const backdropRef = useRef<HTMLDivElement>(null);
  const invalid = useMemo(() => new Set(parsed.invalidLines), [parsed.invalidLines]);
  const lines = text.split(/\r\n|\r|\n/);
  const pts = parsed.points;
  const ok = parsed.fittable;

  return (
    <div className="data-input">
      <div className="ta-wrap">
        <div className="ta-backdrop" ref={backdropRef} aria-hidden="true">
          {lines.map((l, i) => (
            <div key={i} className={invalid.has(i) ? "ta-line is-invalid" : "ta-line"}>
              {l || " "}
            </div>
          ))}
        </div>
        <textarea
          className="ta rft-mono"
          value={text}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Two-column data: x, value"
          aria-invalid={!ok || parsed.invalidLines.length > 0}
          aria-describedby="data-validation"
          placeholder={"year, value\n2019, 120\n2020, 180\n2021, 260"}
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => {
            if (backdropRef.current) backdropRef.current.scrollTop = e.currentTarget.scrollTop;
          }}
        />
      </div>
      <div id="data-validation" className={`validation rft-num${ok ? " is-ok" : " is-error"}`} role="status">
        {ok ? (
          <>
            <span className="v-dot" aria-hidden="true" />
            {pts.length} points · {formatX(pts[0].x)}–{formatX(pts[pts.length - 1].x)}
            {parsed.invalidLines.length > 0 && (
              <span className="v-skip"> · {parsed.invalidLines.length} row(s) skipped</span>
            )}
          </>
        ) : (
          <span>{parsed.errors[parsed.errors.length - 1]}</span>
        )}
      </div>
      {parsed.invalidLines.length > 0 && (
        <ul className="v-errors">
          {parsed.errors
            .filter((e) => e.startsWith("Row"))
            .slice(0, 3)
            .map((e) => (
              <li key={e}>{e}</li>
            ))}
        </ul>
      )}
      {ok && parsed.hasNonPositive && (
        <div className="v-note">Values ≤ 0 detected: Exponential and Power Law need every value above zero.</div>
      )}
      <p className="data-hint">CSV, TSV or space-separated · headers, $ € £, thousands commas and % are stripped</p>
    </div>
  );
}
