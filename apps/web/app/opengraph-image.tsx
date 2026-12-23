import { renderOgImage, ogSize, ogContentType } from "../lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Reveal Future Today — the future, shown in numbers";

export default function Image() {
  return renderOgImage("Reveal Future Today", "the future, shown in numbers", "#00E5FF");
}
