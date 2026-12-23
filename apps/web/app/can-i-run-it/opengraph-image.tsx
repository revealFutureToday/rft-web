import { renderOgImage, ogSize, ogContentType } from "../../lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Can I Run It? — local AI hardware and model fit calculator";

export default function Image() {
  return renderOgImage("Can I Run It?", "Reveal Future Today", "#00FF94");
}
