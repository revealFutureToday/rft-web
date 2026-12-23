"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Methodology popover (Stage 2 Phase A): a small "?" button that opens a
 * compact panel with the exact formula and primary source behind a number.
 * Closes on outside click and on Escape; fully keyboard accessible.
 */
export function MethodPopover({
  label,
  title,
  children,
}: {
  /** Accessible name for the button, e.g. "How the population estimate is made". */
  label: string;
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open ]);

  return (
    <span className="method" ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className="method-btn"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
      >
        ?
      </button>
      {open && (
        <span className="method-pop" role="dialog" aria-label={title}>
          <span className="method-pop-title">{title}</span>
          <span className="method-pop-body">{children}</span>
        </span>
      )}
    </span>
  );
}
