/**
 * Sandbox Tier-2 app toolbar (40px) — sits directly beneath the GlobalNav
 * (Tier 1) in the Sandbox's two-tier chrome. Holds only the Sandbox's own
 * app controls. The brand block and the command palette that used to live
 * here moved to the GlobalNav (root layout, mounted once) in the
 * 2026-12-23 navbar unification; About/Reset stay because they act on
 * Sandbox state via props.
 */
export function Header({ onAbout, onReset }: { onAbout: () => void; onReset: () => void }) {
  return (
    <header className="app-header">
      <div className="header-left">
        <span className="pill-sandbox">
          <span className="pill-long">TREND EXTRAPOLATION SANDBOX</span>
          <span className="pill-short">SANDBOX</span>
        </span>
        <span className="local-math" tabIndex={0} aria-describedby="local-math-tip">
          <span className="pulse-dot" aria-hidden="true" />
          <span className="local-math-label">LOCAL MATH</span>
          <span role="tooltip" id="local-math-tip" className="local-math-tip">
            All regression math executes client-side in your browser. No data leaves this page.
          </span>
        </span>
      </div>
      <div className="header-right">
        <button type="button" className="hdr-btn" onClick={onAbout}>
          <span aria-hidden="true">ⓘ</span>
          <span className="hdr-btn-label">About models</span>
        </button>
        <button type="button" className="hdr-btn" onClick={onReset} title="Restore the default dataset, curve and horizon">
          <span aria-hidden="true">↺</span>
          <span className="hdr-btn-label">Reset</span>
        </button>
      </div>
    </header>
  );
}
