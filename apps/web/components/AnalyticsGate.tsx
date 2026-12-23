"use client";

import { Analytics } from "@vercel/analytics/next";

/**
 * Vercel Web Analytics, gated for the site owner.
 *
 * `beforeSend` runs in the browser before any pageview or custom event is
 * sent. The /optout page sets localStorage "rft-owner" = "1" on the owner's
 * devices; while that flag is present every event is dropped (returning
 * null), so the owner's own visits never count. Everyone else passes
 * through untouched. Umami is covered separately by its built-in
 * "umami.disabled" localStorage key (also set by /optout).
 *
 * This wrapper exists because beforeSend is a function prop: it must be
 * passed from a client component, not from the server-component layout.
 */
export function AnalyticsGate() {
  return (
    <Analytics
      beforeSend={(event) => {
        try {
          if (window.localStorage.getItem("rft-owner") === "1") {
            return null;
          }
        } catch {
          /* storage unavailable (hardened privacy mode) — count the event */
        }
        return event;
      }}
    />
  );
}
