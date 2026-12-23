import { ImageResponse } from "next/og";

/** Shared renderer for the per-route Open Graph / Twitter card images
 *  (SEO foundation pack, 2026-12-23). 1200×630, site background #07090F,
 *  tool name large in off-white, "Reveal Future Today" small beneath, one
 *  thin accent rule. Default ImageResponse font only — no external font
 *  loading, no binary assets. */
export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

export function renderOgImage(title: string, subtitle: string, accent: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#07090F",
        }}
      >
        <div style={{ width: 96, height: 6, backgroundColor: accent, marginBottom: 44 }} />
        <div style={{ fontSize: 74, fontWeight: 700, color: "#F1F5F9", lineHeight: 1.12 }}>
          {title}
        </div>
        <div style={{ fontSize: 30, color: "#8B9BB4", marginTop: 30 }}>{subtitle}</div>
      </div>
    ),
    { ...ogSize },
  );
}
