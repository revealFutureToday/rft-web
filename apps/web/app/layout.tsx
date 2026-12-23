import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { AnalyticsGate } from "../components/AnalyticsGate";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { GlobalNav } from "../components/GlobalNav";
import "@rft/ui/tokens.css";
import "@rft/ui/components.css";
import "./globals.css";
import "./landing.css";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["700"], variable: "--font-space-grotesk", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

// SEO foundation pack (2026-12-23): the site serves on www (the apex
// 308-redirects to www), so metadataBase and every canonical/OG URL use
// the www host. Per-route metadata overrides title/description/canonical;
// the openGraph/twitter blocks here are the site-wide defaults.
export const metadata: Metadata = {
  metadataBase: new URL("https://www.revealFutureToday.com"),
  title: "Reveal Future Today — the future, shown in numbers",
  description:
    "Live global counters, a 15-minute AI news feed, and a curve-fitting trend sandbox. The future, shown in numbers.",
  alternates: { canonical: "/" },
  // Explicit icons block: once metadata.icons exists it replaces the
  // file-convention set wholesale, so the SVG (app/icon.svg) and the
  // apple touch icon (app/apple-icon.png) are listed here too.
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "Reveal Future Today",
    url: "/",
    title: "Reveal Future Today — the future, shown in numbers",
    description:
      "Live global counters, a 15-minute AI news feed, and a curve-fitting trend sandbox. The future, shown in numbers.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Reveal Future Today — the future, shown in numbers",
    description:
      "Live global counters, a 15-minute AI news feed, and a curve-fitting trend sandbox. The future, shown in numbers.",
  },
};

export const viewport: Viewport = {
  themeColor: "#07090F",
  width: "device-width",
  initialScale: 1,
};

// Umami Cloud is env-gated: the script renders only when the owner has
// created the Umami website and set NEXT_PUBLIC_UMAMI_WEBSITE_ID in the
// Vercel project. Unset = no script in the page at all (verified live).
const UMAMI_WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${inter.variable} ${mono.variable}`}>
      <body>
        <GlobalNav />
        {children}
        <AnalyticsGate />
        {UMAMI_WEBSITE_ID ? (
          <Script
            src="https://cloud.umami.is/script.js"
            data-website-id={UMAMI_WEBSITE_ID}
            strategy="afterInteractive"
          />
        ) : null}
      </body>
    </html>
  );
}
