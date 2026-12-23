"use client";

import { useMemo, useRef } from "react";
import { formatX, parseSeries } from "@rft/trend-math";

interface Props {
  text: string;
  onChange: (text: string) => void;
  /** Name of the active built-in/market dataset, when the chart's series
   *  comes from that dataset rather than from this textarea. */
  datasetName?: string;
  /** Point count of the active dataset series. */
  datasetPoints?: number;
}

export function DataInput({ text, onChange, datasetName, datasetPoints }: Props) {
  const parsed = useMemo(() => parseSeries(text), [text]);
  const backdropRef = useRef<HTMLDivElement>(null);
  const invalid = useMemo(() => new Set(parsed.invalidLines), [parsed.invalidLines]);
  const lines = text.split(/\r\n|\r|\n/);
  const pts = parsed.points;
  const ok = parsed.fittable;
  // A built-in/market dataset is active and the box holds only its generated
  // comment header (# lines): the series comes from the dataset, so the
  // "found 0 points" parse error would be false — the chart is fitting the
  // dataset's points, not this text. The error only applies once the user
  // actually types data rows of their own (which switches to custom).
  const datasetNote =
    datasetName !== undefined &&
    !ok &&
    lines.every((l) => {
      const t = l.trim();
      return t === "" || t.startsWith("#");
    });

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
          aria-invalid={(!ok && !datasetNote) || parsed.invalidLines.length > 0}
          aria-describedby="data-validation"
          placeholder={"year, value\n2019, 120\n2020, 180\n2021, 260"}
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => {
            if (backdropRef.current) backdropRef.current.scrollTop = e.currentTarget.scrollTop;
          }}
        />
      </div>
      <div
        id="data-validation"
        className={`validation rft-num${ok || datasetNote ? " is-ok" : " is-error"}`}
        role="status"
      >
        {datasetNote ? (
          <>
            <span className="v-dot" aria-hidden="true" />
            Series comes from {datasetName}
            {datasetPoints !== undefined && <> · {datasetPoints} points</>} · paste your own rows here to switch to a
            custom series
          </>
        ) : ok ? (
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
