"use client";

import { useSyncExternalStore } from "react";

/**
 * /optout client island: reads and writes the two localStorage flags that
 * keep the owner's own browsing out of this site's analytics —
 *   umami.disabled = "1"  Umami's built-in kill switch; its script checks
 *                         the key on load and never collects while it is set.
 *   rft-owner = "1"       Gates Vercel Web Analytics (beforeSend in
 *                         AnalyticsGate) and the custom-event helper
 *                         (lib/track.ts).
 * The two buttons always set/remove BOTH keys together, so the status line
 * only has to read them back.
 *
 * localStorage is an external store, so the status is read through
 * useSyncExternalStore: the server snapshot is "unknown" (the server cannot
 * know), the client snapshot reads the real flags, and the buttons notify
 * subscribers after writing. The cross-tab "storage" event is hooked too,
 * so flipping the switch in one tab updates any other open tab.
 */

type Status = "counted" | "not-counted" | "unknown";

function readStatus(): Status {
  try {
    const off =
      window.localStorage.getItem("umami.disabled") === "1" ||
      window.localStorage.getItem("rft-owner") === "1";
    return off ? "not-counted" : "counted";
  } catch {
    return "unknown";
  }
}

const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function notify(): void {
  listeners.forEach((cb) => cb());
}

function getServerSnapshot(): Status {
  return "unknown";
}

export function OptOut() {
  const status = useSyncExternalStore(subscribe, readStatus, getServerSnapshot);

  const stopCounting = () => {
    try {
      window.localStorage.setItem("umami.disabled", "1");
      window.localStorage.setItem("rft-owner", "1");
    } catch {
      /* storage unavailable — nothing to set; the status line stays truthful */
    }
    notify();
  };

  const countAgain = () => {
    try {
      window.localStorage.removeItem("umami.disabled");
      window.localStorage.removeItem("rft-owner");
    } catch {
      /* as above */
    }
    notify();
  };

  const label =
    status === "not-counted" ? "NOT COUNTED" : status === "counted" ? "COUNTED" : "…";

  return (
    <>
      <p className="guide-meta" role="status">
        This browser is currently: {label}
      </p>
      <div className="guide-downloads">
        <button type="button" className="guide-btn guide-btn-primary" onClick={stopCounting}>
          Stop counting this device
        </button>
        <button type="button" className="guide-btn" onClick={countAgain}>
          Count this device again
        </button>
      </div>
    </>
  );
}
