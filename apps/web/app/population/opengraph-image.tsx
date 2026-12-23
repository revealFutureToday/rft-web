import { renderOgImage, ogSize, ogContentType } from "../../lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "World Population Counter — Reveal Future Today";

export default function Image() {
  return renderOgImage("World Population Counter", "Reveal Future Today", "#FFB800");
}
