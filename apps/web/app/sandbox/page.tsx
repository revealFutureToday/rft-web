import type { Metadata } from "next";
import { Sandbox } from "../../components/Sandbox";

export const metadata: Metadata = {
  title: "Trend Extrapolation Sandbox — Fit & Project Data Curves",
  description:
    "Fit linear, exponential, logistic, and power curves to live BTC/ETH, gold, AI compute, solar, or your own CSV data. Project trends and export PNGs.",
  alternates: { canonical: "/sandbox" },
  openGraph: {
    type: "website",
    siteName: "Reveal Future Today",
    url: "/sandbox",
    title: "Trend Extrapolation Sandbox — Fit & Project Data Curves",
    description:
      "Fit linear, exponential, logistic, and power curves to live BTC/ETH, gold, AI compute, solar, or your own CSV data. Project trends and export PNGs.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Trend Extrapolation Sandbox — Fit & Project Data Curves",
    description:
      "Fit linear, exponential, logistic, and power curves to live BTC/ETH, gold, AI compute, solar, or your own CSV data. Project trends and export PNGs.",
  },
};

const WEBAPP_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Trend Extrapolation Sandbox",
  url: "https://www.revealFutureToday.com/sandbox",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "All",
  browserRequirements: "Requires JavaScript",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function SandboxPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBAPP_JSON_LD) }}
      />
      <Sandbox />
    </>
  );
}
