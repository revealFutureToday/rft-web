import type { Metadata } from "next";
import { Sandbox } from "../../components/Sandbox";

export const metadata: Metadata = {
  title: "Trend Extrapolation Sandbox · Reveal Future Today",
  description:
    "What if this continues? Fit linear, exponential, S-curve and power-law trends to real data and project them forward — all math runs locally in your browser.",
};

export default function SandboxPage() {
  return <Sandbox />;
}
