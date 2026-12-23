import { renderOgImage, ogSize, ogContentType } from "../../lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Trend Extrapolation Sandbox — Reveal Future Today";

export default function Image() {
  return renderOgImage("Trend Extrapolation Sandbox", "Reveal Future Today", "#00E5FF");
}
