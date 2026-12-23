import { renderOgImage, ogSize, ogContentType } from "../../lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Live AI News — Reveal Future Today";

export default function Image() {
  return renderOgImage("Live AI News", "Reveal Future Today", "#FF2E97");
}
