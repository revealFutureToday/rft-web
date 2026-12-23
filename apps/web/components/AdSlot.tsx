import { AD_SLOT } from "../lib/ad-slot";

/**
 * The site's single native ad slot. One DOM instance for every viewport —
 * desktop renders it as a full-width horizontal card, mobile as a slim
 * strip; the difference is CSS only (see .ad-slot in landing.css).
 * Renders nothing while disabled in lib/ad-slot.ts.
 */
export function AdSlot() {
  if (!AD_SLOT.enabled) return null;

  return (
    <section className="ad-slot" id="ad-slot" aria-label="Sponsored">
      <div className="ad-slot-body">
        <span className="ad-slot-tag">
          {AD_SLOT.label} · {AD_SLOT.tag}
        </span>
        <span className="ad-slot-title">{AD_SLOT.title}</span>
        <p className="ad-slot-line">{AD_SLOT.oneLine}</p>
        <p className="ad-slot-line-mobile">{AD_SLOT.mobileLine}</p>
      </div>
      <a className="ad-slot-cta" href={AD_SLOT.href} target="_blank" rel="noopener sponsored">
        {AD_SLOT.ctaText}
      </a>
    </section>
  );
}
