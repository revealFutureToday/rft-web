"use client";

import { useEffect } from "react";

/**
 * Old Sandbox share links point at /#<base64url JSON {"v":1,...}>.
 * If the landing page receives such a hash, forward to /sandbox keeping it.
 * Short anchor hashes (e.g. #population-card) are left alone.
 */
export function ShareRedirect() {
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash.length < 30) return;
    try {
      const b64 = hash.replace(/-/g, "+").replace(/_/g, "/");
      const json = atob(b64);
      if (json.includes('"v":1')) {
        window.location.replace(`/sandbox#${hash}`);
      }
    } catch {
      // Not a share hash — stay on the landing page.
    }
  }, []);
  return null;
}
