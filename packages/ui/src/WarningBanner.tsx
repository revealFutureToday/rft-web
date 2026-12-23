import type { ReactNode } from "react";

export interface WarningBannerProps {
  open: boolean;
  children: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/** Amber naive-extrapolation banner. Collapses to 0 height when closed. */
export function WarningBanner({ open, children, actionLabel, onAction, className }: WarningBannerProps) {
  return (
    <div className={`rft-warning-wrap${open ? " is-open" : ""}${className ? ` ${className}` : ""}`} aria-hidden={!open}>
      <div className="rft-warning-inner">
        <div className="rft-warning" role={open ? "alert" : undefined}>
          <span className="rft-warning-icon" aria-hidden="true">
            ⚠
          </span>
          <p className="rft-warning-text">{children}</p>
          {actionLabel && onAction && (
            <button type="button" className="rft-warning-action" onClick={onAction} tabIndex={open ? 0 : -1}>
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
