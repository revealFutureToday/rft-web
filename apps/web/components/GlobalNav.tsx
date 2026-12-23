"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CommandPalette } from "./CommandPalette";

/**
 * GlobalNav — the single site-wide navbar (2026-12-23, Gemini Rank 1 spec
 * with owner overrides). Rendered ONCE from the root layout; replaces the
 * old per-page SiteNav, the Sandbox app-header brand block, and the guide
 * pages' header variant.
 *
 * Owner decisions baked in:
 * - Links are exactly Sandbox · AI News · Can I Run It? — Population stays
 *   OUT of the navbar (footer only), Guides/Freefall are not listed.
 * - The command palette is mounted here, once, at root level — its pill
 *   keeps the "⌘K /" label (Chrome on Mac eats Cmd/Ctrl+K, so "/" is a
 *   first-class shortcut and stays visible in the label).
 * - On /sandbox the bar renders in "app" variant: solid #0D111C, static
 *   (a shrink-0 sibling above the page's dvh column, never sticky), so the
 *   Sandbox's own 40px toolbar can stick beneath it.
 */
const LINKS = [
  { href: "/sandbox", label: "Sandbox" },
  { href: "/news", label: "AI News" },
  { href: "/can-i-run-it", label: "Can I Run It?" },
] as const;

export function GlobalNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isApp = pathname === "/sandbox";

  // Drawer closes automatically on route change (render-time state
  // adjustment, the pattern React recommends over an effect for this).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  const onBrandClick = (e: React.MouseEvent) => {
    // Already home: smooth-scroll to the top instead of a no-op navigation.
    if (pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const isActive = (href: string) => pathname === href;

  return (
    <div className={`globalnav-wrap${isApp ? " globalnav-wrap-app" : ""}`}>
      <header className="globalnav">
        <a href="#main-content" className="globalnav-skip">
          Skip to content
        </a>
        <div className="globalnav-inner">
          <Link href="/" className="globalnav-brand" onClick={onBrandClick}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.svg" alt="" width={22} height={22} className="globalnav-brand-mark" aria-hidden="true" />
            <span className="globalnav-wordmark">Reveal Future Today</span>
          </Link>
          <nav className="globalnav-links" aria-label="Primary">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`globalnav-link${isActive(l.href) ? " is-active" : ""}`}
                aria-current={isActive(l.href) ? "page" : undefined}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="globalnav-right">
            <CommandPalette />
            <button
              type="button"
              className="globalnav-menu-btn"
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
        </div>
      </header>
      {open && (
        <>
          <button
            type="button"
            className="globalnav-backdrop"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <div className="globalnav-drawer">
            <Link
              href="/"
              className={`globalnav-drawer-row${pathname === "/" ? " is-active" : ""}`}
              aria-current={pathname === "/" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              Home / All Tools
            </Link>
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`globalnav-drawer-row${isActive(l.href) ? " is-active" : ""}`}
                aria-current={isActive(l.href) ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
