/**
 * Native sponsored placements (Warm Ember "partner dispatch" system).
 *
 * Config-driven, site-designed, no ad network, no third-party scripts or
 * tracking. Two homepage placements (above-fold rail strip + one in-feed
 * card), in-feed cards on /news, and one in-feed card on /freefall — ALL of
 * them read from this one config. To swap the advertiser, edit the fields
 * below; set `enabled: false` to remove every placement cleanly.
 * Copy rules: label it SPONSORED, no fake numbers or countdowns, and no
 * maker/builder byline in the visible text (the destination domain shown
 * next to the in-feed CTA is a link label, not a byline).
 */
export interface AdSlotConfig {
  enabled: boolean;
  label: string;
  logoSrc: string;
  logoAlt: string;
  href: string;
  /** Destination shown in mono next to the in-feed CTA, e.g. "apps.apple.com". */
  domain: string;
  strip: {
    title: string;
    line: string;
    mobileLine: string;
    ctaText: string;
    mobileCtaText: string;
  };
  feed: {
    headline: string;
    line: string;
    ctaText: string;
  };
}

export const AD_SLOT: AdSlotConfig = {
  enabled: true,
  label: "SPONSORED",
  // Official Just Go Study app icon (the "Ember" mark), taken from the
  // favicon SVG declared in the head of resobyte.com/just-go-study/ and
  // self-hosted under apps/web/public/sponsors/.
  logoSrc: "/sponsors/just-go-study-logo.svg",
  logoAlt: "Just Go Study",
  href: "https://apps.apple.com/us/app/just-go-study-exam-alarm/id6835598800?pt=129807003&ct=rft&mt=8",
  domain: "apps.apple.com",
  strip: {
    title: "Just Go Study",
    line: "The alarm that won't stop until you start.",
    mobileLine: "The alarm that won't stop until you start.",
    ctaText: "Download the app",
    mobileCtaText: "Download ↗",
  },
  feed: {
    headline: "Now on the App Store: an alarm that only stops when you start your study block.",
    line: "Prove you started with a photo or code scan — checked on-device, photos never leave your phone.",
    ctaText: "Download the app",
  },
};
