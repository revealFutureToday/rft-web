"use client";

interface Props {
  onPng: () => void;
  onCopyLink: () => void;
  onCsv: () => void;
  copied: boolean;
  busy: boolean;
  disabled: boolean;
  className?: string;
}

export function ExportBar({ onPng, onCopyLink, onCsv, copied, busy, disabled, className }: Props) {
  return (
    <div className={`export-bar${className ? ` ${className}` : ""}`} role="group" aria-label="Export and share">
      <button type="button" className="exp-btn" onClick={onPng} disabled={disabled || busy}>
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5h16v14H4z M4 15l5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        {busy ? "Rendering…" : "Export PNG"}
      </button>
      <button type="button" className={`exp-btn${copied ? " is-copied" : ""}`} onClick={onCopyLink} aria-live="polite">
        {copied ? (
          <>
            <span aria-hidden="true">✓</span> Copied
          </>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            Copy Link
          </>
        )}
      </button>
      <button type="button" className="exp-btn" onClick={onCsv} disabled={disabled}>
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v11 M7 10l5 5 5-5 M5 20h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Download CSV
      </button>
    </div>
  );
}
