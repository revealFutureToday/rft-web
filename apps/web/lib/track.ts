/**
 * Umami custom-event helper.
 *
 * The Umami script itself is rendered ONLY when NEXT_PUBLIC_UMAMI_WEBSITE_ID
 * is set at build time (see app/layout.tsx). Until the owner creates the
 * Umami website and that variable is set in the Vercel project, window.umami
 * never exists and every call here is a silent no-op — no dead script, no
 * console noise. Fire-and-forget by design: tracking must never break or
 * delay a user interaction, so all failures are swallowed.
 */

declare global {
  interface Window {
    umami?: {
      track: (event: string, data?: Record<string, string>) => void;
    };
  }
}

export function track(event: string, data?: Record<string, string>): void {
  try {
    // Owner opt-out (/optout sets localStorage "rft-owner" = "1"): custom
    // events stop too, so the owner's own clicks never reach Umami even in
    // edge cases where its pageview kill switch ("umami.disabled") does not
    // apply. Normal visitors never carry the flag and are unaffected.
    if (window.localStorage.getItem("rft-owner") === "1") {
      return;
    }
    window.umami?.track(event, data);
  } catch {
    /* analytics must never break the UI */
  }
}
