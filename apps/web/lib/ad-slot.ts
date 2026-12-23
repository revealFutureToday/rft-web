/**
 * Native ad slot (homepage, between Live News and World Population).
 *
 * ONE reusable, config-driven sponsored placement — site-designed, no ad
 * network, no third-party scripts or tracking. To swap the advertiser,
 * edit the fields below; set `enabled: false` to remove the slot cleanly.
 * Copy rules: label it SPONSORED, no fake numbers or countdowns, and no
 * maker/builder byline in the visible text.
 */
export interface AdSlotConfig {
  enabled: boolean;
  label: string;
  tag: string;
  title: string;
  oneLine: string;
  mobileLine: string;
  ctaText: string;
  href: string;
}

export const AD_SLOT: AdSlotConfig = {
  enabled: true,
  label: "SPONSORED",
  tag: "PRE-LAUNCH",
  title: "Just Go Study — the alarm that won't stop until you start",
  oneLine:
    "Prove you started by photographing your study material or scanning its code. Checked on-device — your photos never leave your phone.",
  mobileLine: "Prove you started — photo or code scan, checked on-device.",
  ctaText: "Join the early-bird list →",
  href: "https://resobyte.com/just-go-study/",
};
