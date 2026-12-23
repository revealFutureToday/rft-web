import type { Metadata } from "next";
import { OptOut } from "../../components/OptOut";
import { SiteFooter } from "../../components/SiteFooter";

/**
 * /optout — owner-only utility, deliberately unlinked: no navbar, footer,
 * palette or sitemap entry (the sitemap stays at its 7 public URLs), and a
 * noindex robots meta keeps it out of search results. The owner opens it
 * once per device/browser and taps one button; from then on that browser's
 * visits stop counting in both Umami and Vercel analytics. See
 * components/OptOut.tsx for the two localStorage flags it toggles.
 */
export const metadata: Metadata = {
  title: "Analytics opt-out · Reveal Future Today",
  description: "Owner utility: stop this device from counting in this site's analytics.",
  robots: { index: false, follow: false },
};

export default function OptOutPage() {
  return (
    <div className="app">
      <main className="guide" id="main-content">
        <p className="guide-kicker">OWNER UTILITY · UNLINKED · NOINDEX</p>
        <h1 className="guide-title">Analytics opt-out</h1>
        <p className="guide-lede">
          One tap per device and browser, and your own visits stop counting in this
          site&apos;s analytics — Umami and Vercel both. Nothing is sent anywhere; the
          switch lives in this browser&apos;s local storage.
        </p>

        <OptOut />

        <p className="guide-note">
          Clearing site data resets the switch. Other devices and browsers need their
          own tap.
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}
