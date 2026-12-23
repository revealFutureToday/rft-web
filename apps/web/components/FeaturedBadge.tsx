"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FEATURED } from "../lib/featured";

const DISMISS_KEY = "rft-featured-dismissed";

/**
 * Dismissible one-line badge at the top of the landing (below the navbar),
 * driven entirely by lib/featured.ts. Renders nothing while disabled.
 */
export function FeaturedBadge() {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (!FEATURED.enabled) return;
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDismissed(window.sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  if (!FEATURED.enabled || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* session storage unavailable — dismissal lasts this render only */
    }
  };

  return (
    <div className="featured-badge" role="note">
      <Link href={FEATURED.href} className="featured-badge-link">
        <span className="featured-badge-tag">FEATURED IN LATEST VIDEO</span>
        <span className="featured-badge-label">{FEATURED.label}</span>
        <span aria-hidden="true"> →</span>
      </Link>
      <button type="button" className="featured-badge-close" aria-label="Dismiss" onClick={dismiss}>
        ✕
      </button>
    </div>
  );
}
