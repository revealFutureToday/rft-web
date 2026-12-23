import { BrandMark } from "./BrandMark";
import { CommandPalette } from "./CommandPalette";

export function Header({ onAbout, onReset }: { onAbout: () => void; onReset: () => void }) {
  return (
    <header className="app-header">
      <div className="brand">
        <BrandMark />
        <span className="wordmark">REVEAL FUTURE TODAY</span>
        <span className="brand-divider" aria-hidden="true" />
        <span className="tagline">the future, shown in numbers</span>
      </div>
      <div className="header-right">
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
        <CommandPalette />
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
